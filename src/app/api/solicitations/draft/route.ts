import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  companies,
  consentLogs,
  crmLeads,
  doctors,
  simulations,
  solicitations,
  users,
} from "@/db/schema";
import {
  blindIndex,
  encryptSensitive,
  generateProtocol,
} from "@/lib/crypto";
import {
  isValidCNPJ,
  isValidCPF,
  maskCPF,
  onlyDigits,
  UF_LIST,
} from "@/lib/validators";
import {
  createSession,
  issueSecureAccessToken,
  setSessionCookie,
} from "@/lib/auth";
import { calculateServerSimulation } from "@/lib/pricing-service";
import { checkRateLimit, getRequestMetadata, writeAuditLog } from "@/lib/audit";

const draftSchema = z.object({
  // Honeypot anti-bot field (must stay empty)
  website: z.string().max(0).optional(),
  simulationId: z.string().uuid().optional().nullable(),
  amountCents: z.number().int().positive(),
  expectedPaymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  termDays: z.number().int().positive(),
  fullName: z.string().min(3, "Informe seu nome completo.").max(160),
  cpf: z.string().min(11),
  whatsapp: z.string().min(10, "Informe um WhatsApp válido.").max(25),
  email: z.string().email("Informe um e-mail válido."),
  crmNumber: z.string().min(3, "Informe o número do CRM.").max(20),
  crmUf: z.enum(UF_LIST),
  payerCompanyId: z.string().uuid().optional().nullable(),
  payerNameInput: z.string().min(2, "Informe o hospital ou empresa pagadora.").max(180),
  payerCnpjInput: z.string().optional().nullable(),
  couponCode: z.string().max(40).optional().nullable(),
  utmSource: z.string().max(100).optional().nullable(),
  utmMedium: z.string().max(100).optional().nullable(),
  utmCampaign: z.string().max(100).optional().nullable(),
  referralCode: z.string().max(50).optional().nullable(),
  existingDraftId: z.string().uuid().optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const meta = await getRequestMetadata();
    const rl = await checkRateLimit({
      key: `draft:${meta.ipAddress}`,
      limit: 30,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas em sequência. Tente novamente em instantes." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = draftSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Verifique os campos preenchidos." },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const cpfDigits = onlyDigits(data.cpf);
    if (!isValidCPF(cpfDigits)) {
      return NextResponse.json({ error: "CPF inválido." }, { status: 400 });
    }

    let payerCnpjClean: string | null = null;
    if (data.payerCnpjInput && onlyDigits(data.payerCnpjInput).length > 0) {
      payerCnpjClean = onlyDigits(data.payerCnpjInput);
      if (!isValidCNPJ(payerCnpjClean)) {
        return NextResponse.json(
          { error: "CNPJ do pagador inválido. Se não tiver certeza, deixe em branco." },
          { status: 400 }
        );
      }
    }

    // Resolve payer company if selected or matched by CNPJ
    let payerCompanyId = data.payerCompanyId ?? null;
    let resolvedPayerName = data.payerNameInput.trim();
    if (payerCompanyId) {
      const cRows = await db
        .select()
        .from(companies)
        .where(eq(companies.id, payerCompanyId))
        .limit(1);
      if (cRows[0]) {
        resolvedPayerName = cRows[0].tradeName;
        payerCnpjClean = cRows[0].cnpj;
      } else {
        payerCompanyId = null;
      }
    } else if (payerCnpjClean) {
      const cRows = await db
        .select()
        .from(companies)
        .where(eq(companies.cnpj, payerCnpjClean))
        .limit(1);
      if (cRows[0]) {
        payerCompanyId = cRows[0].id;
        resolvedPayerName = cRows[0].tradeName;
      }
    }

    // Recompute exact backend pricing (incorporating payer overrides if payer is registered)
    const pricing = await calculateServerSimulation({
      nominalCents: data.amountCents,
      termDays: data.termDays,
      payerCompanyId,
      couponCode: data.couponCode ?? null,
    });

    const emailNormalized = data.email.trim().toLowerCase();
    const whatsappDigits = onlyDigits(data.whatsapp);
    const cpfHash = blindIndex(cpfDigits);

    // Progressive user & doctor upsert
    let doctorRow = (
      await db
        .select()
        .from(doctors)
        .where(eq(doctors.cpfHash, cpfHash))
        .limit(1)
    )[0];

    let userRow = doctorRow
      ? (
          await db
            .select()
            .from(users)
            .where(eq(users.id, doctorRow.userId))
            .limit(1)
        )[0]
      : (
          await db
            .select()
            .from(users)
            .where(eq(users.email, emailNormalized))
            .limit(1)
        )[0];

    if (!userRow) {
      [userRow] = await db
        .insert(users)
        .values({
          email: emailNormalized,
          fullName: data.fullName.trim(),
          phone: whatsappDigits,
          role: "DOCTOR",
          accountStatus: "PROGRESSIVE",
          isActive: true,
        })
        .returning();
    } else {
      // Update basic contact info if progressive doctor user
      if (userRow.role === "DOCTOR") {
        await db
          .update(users)
          .set({
            fullName: data.fullName.trim(),
            phone: whatsappDigits,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userRow.id));
      }
    }

    if (!doctorRow) {
      [doctorRow] = await db
        .insert(doctors)
        .values({
          userId: userRow.id,
          cpfEncrypted: encryptSensitive(cpfDigits),
          cpfHash,
          cpfMasked: maskCPF(cpfDigits),
          crmNumber: data.crmNumber.trim().toUpperCase(),
          crmUf: data.crmUf,
          whatsapp: whatsappDigits,
        })
        .returning();
    } else {
      await db
        .update(doctors)
        .set({
          crmNumber: data.crmNumber.trim().toUpperCase(),
          crmUf: data.crmUf,
          whatsapp: whatsappDigits,
          updatedAt: new Date(),
        })
        .where(eq(doctors.id, doctorRow.id));
    }

    // Create or update DRAFT solicitation
    let solicitationRow;
    if (data.existingDraftId) {
      const existing = await db
        .select()
        .from(solicitations)
        .where(eq(solicitations.id, data.existingDraftId))
        .limit(1);
      if (
        existing[0] &&
        existing[0].doctorId === doctorRow.id &&
        existing[0].status === "DRAFT"
      ) {
        [solicitationRow] = await db
          .update(solicitations)
          .set({
            payerCompanyId,
            payerNameInput: resolvedPayerName,
            payerCnpjInput: payerCnpjClean,
            requestedAmountCents: pricing.nominalCents,
            estimatedDiscountCents: pricing.discountCents,
            estimatedCostsCents: pricing.totalCostCents,
            estimatedNetCents: pricing.netCents,
            expectedPaymentDate: data.expectedPaymentDate,
            pricingRuleVersionId: pricing.pricingRuleVersionId,
            couponCode: pricing.appliedCouponCode,
            updatedAt: new Date(),
          })
          .where(eq(solicitations.id, existing[0].id))
          .returning();
      }
    }

    if (!solicitationRow) {
      const protocol = generateProtocol("AVL");
      [solicitationRow] = await db
        .insert(solicitations)
        .values({
          protocol,
          simulationId: data.simulationId ?? null,
          doctorId: doctorRow.id,
          payerCompanyId,
          payerNameInput: resolvedPayerName,
          payerCnpjInput: payerCnpjClean,
          status: "DRAFT",
          requestedAmountCents: pricing.nominalCents,
          estimatedDiscountCents: pricing.discountCents,
          estimatedCostsCents: pricing.totalCostCents,
          estimatedNetCents: pricing.netCents,
          expectedPaymentDate: data.expectedPaymentDate,
          pricingRuleVersionId: pricing.pricingRuleVersionId,
          couponCode: pricing.appliedCouponCode,
          utmSource: data.utmSource ?? null,
          utmMedium: data.utmMedium ?? null,
          utmCampaign: data.utmCampaign ?? null,
          referralCode: data.referralCode ?? null,
          abandonedAt: new Date(),
        })
        .returning();

      if (data.simulationId) {
        await db
          .update(simulations)
          .set({ convertedToSolicitationId: solicitationRow.id })
          .where(eq(simulations.id, data.simulationId))
          .catch(() => undefined);
      }

      // Register CRM lead for abandoned-solicitation recovery tracking
      await db.insert(crmLeads).values({
        fullName: data.fullName.trim(),
        email: emailNormalized,
        whatsapp: whatsappDigits,
        crmUf: data.crmUf,
        sourceChannel: data.utmSource ? "CAMPAIGN" : "DIRECT",
        utmSource: data.utmSource ?? null,
        utmMedium: data.utmMedium ?? null,
        utmCampaign: data.utmCampaign ?? null,
        referralCode: data.referralCode ?? null,
        stage: "DRAFT_ABANDONED",
        solicitationId: solicitationRow.id,
      });
    }

    // Record progressive draft notice consent
    await db.insert(consentLogs).values({
      userId: userRow.id,
      solicitationId: solicitationRow.id,
      consentType: "PROGRESSIVE_ACCOUNT",
      version: "1.0",
      granted: true,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    // Establish authenticated doctor session & secure resume token
    const session = await createSession({
      userId: userRow.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      mfaVerified: true,
    });
    await setSessionCookie(session.token, session.expiresAt);

    const resumeToken = await issueSecureAccessToken({
      userId: userRow.id,
      solicitationId: solicitationRow.id,
      purpose: "RESUME_DRAFT",
      ttlHours: 72,
    });

    await writeAuditLog({
      actorUserId: userRow.id,
      actorRole: userRow.role,
      entityType: "SOLICITATION",
      entityId: solicitationRow.id,
      action: "DRAFT_SAVED",
      after: {
        protocol: solicitationRow.protocol,
        payerRegistered: Boolean(payerCompanyId),
        requestedAmountCents: pricing.nominalCents,
      },
    });

    return NextResponse.json({
      solicitationId: solicitationRow.id,
      protocol: solicitationRow.protocol,
      doctorId: doctorRow.id,
      payerRegistered: Boolean(payerCompanyId),
      payerName: resolvedPayerName,
      resumeToken: resumeToken.rawToken,
      pricing: {
        nominalCents: pricing.nominalCents,
        discountCents: pricing.discountCents,
        iofCents: pricing.iofCents,
        otherCostsCents: pricing.iofCents + pricing.operationalFeeCents,
        totalCostCents: pricing.totalCostCents,
        netCents: pricing.netCents,
        monthlyRateBps: pricing.monthlyRateBps,
        pricingRuleVersionId: pricing.pricingRuleVersionId,
      },
    });
  } catch (err) {
    console.error("Draft error:", err);
    const rawMsg = err instanceof Error ? err.message : "";
    const isInfraError =
      /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|connect|password authentication|no pg_hba|SESSION_HMAC_SECRET|APP_ENCRYPTION_KEY/i.test(
        rawMsg
      );
    return NextResponse.json(
      {
        error: isInfraError
          ? "Serviço temporariamente indisponível para salvar sua solicitação. Tente novamente em instantes."
          : rawMsg || "Não foi possível salvar os dados iniciais.",
      },
      { status: isInfraError ? 503 : 500 }
    );
  }
}
