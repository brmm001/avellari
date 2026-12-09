import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  consentLogs,
  contracts,
  crmLeads,
  disbursements,
  doctors,
  financialPartners,
  offers,
  receivables,
  settlements,
  solicitations,
  users,
} from "@/db/schema";
import { requireDoctorSession } from "@/lib/auth";
import {
  blindIndex,
  encryptSensitive,
  generateProtocol,
  sha256Hex,
} from "@/lib/crypto";
import {
  dispatchNotification,
  registerReceivableExternally,
  requestPartnerDisbursement,
} from "@/lib/integrations";
import { getRequestMetadata, writeAuditLog } from "@/lib/audit";
import { onlyDigits } from "@/lib/validators";

const acceptSchema = z.object({
  bankName: z.string().min(2, "Informe o banco.").max(100),
  branch: z.string().min(2, "Informe a agência.").max(20),
  accountNumber: z.string().min(3, "Informe a conta.").max(30),
  accountType: z.enum(["CHECKING", "SAVINGS", "PAYMENT"]).default("CHECKING"),
  pixKey: z.string().max(120).optional().nullable(),
  holderDocument: z.string().min(11, "Informe o CPF ou CNPJ titular da conta."),
  holderName: z.string().min(3, "Informe o nome do titular da conta.").max(160),
  acceptedContractTerms: z.literal(true, {
    errorMap: () => ({
      message: "É obrigatório aceitar integralmente o instrumento de cessão.",
    }),
  }),
  confirmOwnershipMatch: z.literal(true, {
    errorMap: () => ({
      message:
        "Confirme que a conta bancária pertence exclusivamente à sua titularidade.",
    }),
  }),
  signaturePhrase: z.string().min(3, "Informe seu nome para assinatura eletrônica."),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireDoctorSession();
    if (!auth.ok) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { id: offerId } = await context.params;
    const body = await request.json();
    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Dados de contratação inválidos." },
        { status: 400 }
      );
    }

    const offerRows = await db
      .select()
      .from(offers)
      .where(eq(offers.id, offerId))
      .limit(1);
    const offer = offerRows[0];
    if (!offer) {
      return NextResponse.json({ error: "Oferta não encontrada." }, { status: 404 });
    }

    const [solRows, docRows, partnerRows, userRows] = await Promise.all([
      db
        .select()
        .from(solicitations)
        .where(
          and(
            eq(solicitations.id, offer.solicitationId),
            eq(solicitations.doctorId, auth.doctorId)
          )
        )
        .limit(1),
      db.select().from(doctors).where(eq(doctors.id, auth.doctorId)).limit(1),
      db
        .select()
        .from(financialPartners)
        .where(eq(financialPartners.id, offer.financialPartnerId))
        .limit(1),
      db.select().from(users).where(eq(users.id, auth.session.user.id)).limit(1),
    ]);

    const sol = solRows[0];
    const doctor = docRows[0];
    const partner = partnerRows[0];
    const user = userRows[0];

    if (!sol || !doctor || !partner) {
      return NextResponse.json(
        { error: "Operação não autorizada ou inexistente." },
        { status: 403 }
      );
    }

    if (offer.status !== "ACTIVE") {
      return NextResponse.json(
        { error: `Esta oferta não está mais disponível (status: ${offer.status}).` },
        { status: 409 }
      );
    }
    if (offer.expiresAt < new Date()) {
      await db
        .update(offers)
        .set({ status: "EXPIRED" })
        .where(eq(offers.id, offer.id));
      return NextResponse.json(
        { error: "Esta oferta expirou. Solicite uma nova atualização à equipe." },
        { status: 410 }
      );
    }
    if (
      sol.status !== "OFFER_AVAILABLE" &&
      sol.status !== "AWAITING_SIGNATURE"
    ) {
      return NextResponse.json(
        {
          error:
            "A contratação só pode ser formalizada após aprovação e disponibilização da oferta definitiva.",
        },
        { status: 409 }
      );
    }

    // Strict Bank Ownership Verification Rule (PF -> matches CPF; PJ -> matches PJ CNPJ)
    const holderDigits = onlyDigits(parsed.data.holderDocument);
    let ownershipMatched = false;
    if (sol.personType === "PF") {
      ownershipMatched =
        holderDigits.length === 11 && blindIndex(holderDigits) === doctor.cpfHash;
    } else {
      const expectedCnpj = onlyDigits(sol.pjCnpj || doctor.pjCnpj || "");
      ownershipMatched =
        holderDigits.length === 14 && holderDigits === expectedCnpj;
    }

    if (!ownershipMatched) {
      return NextResponse.json(
        {
          error:
            sol.personType === "PF"
              ? "Titularidade divergente: para operações Pessoa Física, o CPF da conta deve coincidir com o CPF do médico."
              : "Titularidade divergente: para operações Pessoa Jurídica, o CNPJ da conta deve coincidir com o CNPJ informado na operação.",
          code: "BANK_OWNERSHIP_MISMATCH",
        },
        { status: 422 }
      );
    }

    const meta = await getRequestMetadata();
    const bankPayload = {
      bankName: parsed.data.bankName.trim(),
      branch: parsed.data.branch.trim(),
      accountNumber: parsed.data.accountNumber.trim(),
      accountType: parsed.data.accountType,
      pixKey: parsed.data.pixKey?.trim() || null,
      holderName: parsed.data.holderName.trim(),
      holderDocumentLast4: holderDigits.slice(-4),
    };
    const bankEncrypted = encryptSensitive(JSON.stringify(bankPayload));
    const bankMasked = `${bankPayload.bankName} · Ag ${bankPayload.branch} · Conta ****${bankPayload.accountNumber.slice(-4)}${bankPayload.pixKey ? " (Pix informado)" : ""}`;

    // Update doctor's saved encrypted bank details
    await db
      .update(doctors)
      .set({
        bankDetailsEncrypted: bankEncrypted,
        bankSummaryMasked: bankMasked,
        bankOwnershipStatus: "PENDING_VERIFICATION",
        updatedAt: new Date(),
      })
      .where(eq(doctors.id, doctor.id));

    const signedAt = new Date();
    const contractNumber = generateProtocol("CTR");
    const documentSha256 = sha256Hex(offer.contractTextSnapshot);
    const signatureEvidence = JSON.stringify({
      contractNumber,
      offerId: offer.id,
      documentSha256,
      signerUserId: auth.session.user.id,
      signerPhrase: parsed.data.signaturePhrase.trim(),
      signedAt: signedAt.toISOString(),
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
    const signatureHash = sha256Hex(signatureEvidence);

    const solReceivables = await db
      .select()
      .from(receivables)
      .where(eq(receivables.solicitationId, sol.id));

    const createdResult = await db.transaction(async (tx) => {
      await tx
        .update(offers)
        .set({ status: "ACCEPTED", acceptedAt: signedAt })
        .where(eq(offers.id, offer.id));

      const [contract] = await tx
        .insert(contracts)
        .values({
          contractNumber,
          solicitationId: sol.id,
          offerId: offer.id,
          doctorId: doctor.id,
          financialPartnerId: offer.financialPartnerId,
          templateVersion: offer.contractTermsVersion,
          documentBody: offer.contractTextSnapshot,
          documentSha256,
          status: "SIGNED",
          bankSnapshotEncrypted: bankEncrypted,
          bankSnapshotMasked: bankMasked,
          signedAt,
          signerIp: meta.ipAddress,
          signerUserAgent: meta.userAgent,
          signatureHash,
          payerNotifiedAt: signedAt,
          payerNotificationChannel: sol.payerCompanyId
            ? "PORTAL_EMPRESA_E_NOTIFICACAO"
            : "NOTIFICACAO_FORMAL_FILA",
        })
        .returning();

      await tx
        .update(receivables)
        .set({ status: "CEDED", updatedAt: signedAt })
        .where(eq(receivables.solicitationId, sol.id));

      const [disbursement] = await tx
        .insert(disbursements)
        .values({
          contractId: contract.id,
          solicitationId: sol.id,
          financialPartnerId: offer.financialPartnerId,
          amountCents: offer.netCents,
          status: "PENDING_APPROVAL",
          sourceType: "MANUAL_BANK_RECEIPT",
        })
        .returning();

      // Create settlement schedule entries for each ceded receivable
      for (const rec of solReceivables) {
        await tx.insert(settlements).values({
          contractId: contract.id,
          receivableId: rec.id,
          payerCompanyId: rec.companyId ?? sol.payerCompanyId,
          expectedCents: rec.nominalCents,
          receivedCents: 0,
          expectedDate: rec.dueDate,
          status: "PENDING",
        });
      }

      await tx
        .update(solicitations)
        .set({ status: "AWAITING_PAYMENT", updatedAt: signedAt })
        .where(eq(solicitations.id, sol.id));

      await tx
        .update(crmLeads)
        .set({ stage: "CONVERTED", updatedAt: signedAt })
        .where(eq(crmLeads.solicitationId, sol.id));

      await tx.insert(consentLogs).values({
        userId: auth.session.user.id,
        solicitationId: sol.id,
        consentType: "CONTRACT_ACCEPTANCE",
        version: offer.contractTermsVersion,
        granted: true,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      return { contract, disbursement };
    });

    // Queue external receivables registry & partner disbursement job honestly (never fakes payout!)
    await Promise.all([
      requestPartnerDisbursement({
        disbursementId: createdResult.disbursement.id,
        contractNumber: createdResult.contract.contractNumber,
        amountCents: offer.netCents,
        partnerName: partner.name,
      }),
      ...solReceivables.map((rec) =>
        registerReceivableExternally({
          receivableId: rec.id,
          dedupKey: rec.dedupKey,
          nominalCents: rec.nominalCents,
          dueDate: rec.dueDate,
        })
      ),
      user?.email
        ? dispatchNotification({
            channel: "EMAIL",
            recipient: user.email,
            templateKey: "CONTRACT_SIGNED",
            subject: `Avellari — Contrato ${contractNumber} assinado com sucesso`,
            body: `Seu contrato de cessão ${contractNumber} (protocolo ${sol.protocol}) foi assinado eletronicamente. A operação aguarda confirmação de desembolso pelo parceiro financeiro ${partner.name}.`,
            userId: user.id,
            solicitationId: sol.id,
          })
        : Promise.resolve(),
    ]);

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "CONTRACT",
      entityId: createdResult.contract.id,
      action: "OFFER_ACCEPTED_AND_SIGNED",
      after: {
        contractNumber,
        offerId: offer.id,
        netCents: offer.netCents,
        documentSha256,
        signatureHash,
      },
    });

    return NextResponse.json({
      ok: true,
      contract: {
        id: createdResult.contract.id,
        contractNumber: createdResult.contract.contractNumber,
        status: createdResult.contract.status,
        signedAt: createdResult.contract.signedAt,
        documentSha256: createdResult.contract.documentSha256,
        signatureHash: createdResult.contract.signatureHash,
        bankSnapshotMasked: createdResult.contract.bankSnapshotMasked,
      },
      disbursementId: createdResult.disbursement.id,
      solicitationStatus: "AWAITING_PAYMENT",
      message:
        "Contrato assinado eletronicamente com sucesso. A operação seguiu para confirmação de pagamento pelo parceiro financeiro.",
    });
  } catch (err) {
    console.error("Accept offer error:", err);
    return NextResponse.json(
      { error: "Erro ao formalizar aceite e assinatura eletrônica." },
      { status: 500 }
    );
  }
}
