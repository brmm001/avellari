import { NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  companies,
  consentLogs,
  coupons,
  crmLeads,
  doctors,
  documents,
  receivables,
  referralLinks,
  solicitations,
  users,
} from "@/db/schema";
import {
  getCurrentSession,
  issueSecureAccessToken,
  requireDoctorSession,
} from "@/lib/auth";
import {
  computeReceivableDedupKey,
  generateProtocol,
} from "@/lib/crypto";
import { calculateServerSimulation } from "@/lib/pricing-service";
import { evaluateSolicitationRisk } from "@/lib/risk-engine";
import { dispatchNotification } from "@/lib/integrations";
import {
  diffDaysFromToday,
  formatBRL,
  isValidCNPJ,
  onlyDigits,
} from "@/lib/validators";
import { getRequestMetadata, writeAuditLog } from "@/lib/audit";

const receivableItemSchema = z.object({
  description: z.string().min(2).max(200),
  invoiceNumber: z.string().max(60).optional().nullable(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nominalCents: z.number().int().positive(),
});

const submitSchema = z.object({
  solicitationId: z.string().uuid().optional().nullable(),
  personType: z.enum(["PF", "PJ"]),
  pjCnpj: z.string().optional().nullable(),
  pjLegalName: z.string().max(180).optional().nullable(),
  servicesAlreadyPerformed: z.literal(true, {
    errorMap: () => ({
      message:
        "É obrigatório confirmar que os serviços médicos já foram realizados.",
    }),
  }),
  acceptedTermsPrivacy: z.literal(true, {
    errorMap: () => ({
      message: "Aceite os Termos de Uso e Política de Privacidade para prosseguir.",
    }),
  }),
  indicativeQuote: z.object({
    nominalCents: z.number().int().positive(),
    netCents: z.number().int().positive(),
    monthlyRateBps: z.number().int().positive(),
    pricingRuleVersionId: z.string().uuid(),
  }).optional(),
  marketingOptIn: z.boolean().optional().default(false),
  sendWithoutDocsNow: z.boolean().optional().default(false),
  documentIds: z.array(z.string().uuid()).optional().default([]),
  receivables: z.array(receivableItemSchema).optional().default([]),
  // For recurring doctors anticipating company-pre-validated receivables directly
  existingReceivableIds: z.array(z.string().uuid()).optional().default([]),
  payerCompanyId: z.string().uuid().optional().nullable(),
  payerNameInput: z.string().max(180).optional().nullable(),
  payerCnpjInput: z.string().max(20).optional().nullable(),
  couponCode: z.string().max(40).optional().nullable(),
});

export async function POST(request: Request) {
  try {
    const docAuth = await requireDoctorSession();
    if (!docAuth.ok) {
      return NextResponse.json(
        { error: docAuth.error },
        { status: docAuth.status }
      );
    }

    const body = await request.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dados inválidos para envio da solicitação.",
        },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const meta = await getRequestMetadata();

    let pjCnpjClean: string | null = null;
    if (data.personType === "PJ") {
      pjCnpjClean = onlyDigits(data.pjCnpj || "");
      if (!isValidCNPJ(pjCnpjClean)) {
        return NextResponse.json(
          { error: "Informe um CNPJ válido para recebimento como Pessoa Jurídica." },
          { status: 400 }
        );
      }
    }

    const doctorRows = await db
      .select()
      .from(doctors)
      .where(eq(doctors.id, docAuth.doctorId))
      .limit(1);
    const doctor = doctorRows[0];
    if (!doctor) {
      return NextResponse.json(
        { error: "Cadastro do médico não localizado." },
        { status: 404 }
      );
    }

    // Update doctor PF/PJ & marketing preferences
    await db
      .update(doctors)
      .set({
        personType: data.personType,
        pjCnpj: pjCnpjClean ?? doctor.pjCnpj,
        pjLegalName: data.pjLegalName?.trim() || doctor.pjLegalName,
        marketingOptIn: data.marketingOptIn,
        updatedAt: new Date(),
      })
      .where(eq(doctors.id, doctor.id));

    // Resolve existing draft or create new solicitation (for doctor portal quick anticipation)
    let sol = data.solicitationId
      ? (
          await db
            .select()
            .from(solicitations)
            .where(
              and(
                eq(solicitations.id, data.solicitationId),
                eq(solicitations.doctorId, doctor.id)
              )
            )
            .limit(1)
        )[0]
      : undefined;

    if (sol && sol.status !== "DRAFT") {
      return NextResponse.json(
        { error: "Esta solicitação já foi enviada anteriormente." },
        { status: 409 }
      );
    }

    // Handle pre-validated company receivables selected by recurring doctor
    const existingPreValidated =
      data.existingReceivableIds.length > 0
        ? await db
            .select()
            .from(receivables)
            .where(
              and(
                inArray(receivables.id, data.existingReceivableIds),
                eq(receivables.doctorId, doctor.id),
                eq(receivables.status, "AVAILABLE")
              )
            )
        : [];

    if (
      data.existingReceivableIds.length > 0 &&
      existingPreValidated.length !== data.existingReceivableIds.length
    ) {
      return NextResponse.json(
        {
          error:
            "Um ou mais recebíveis selecionados não estão mais disponíveis para antecipação.",
        },
        { status: 409 }
      );
    }

    if (existingPreValidated.length === 0 && data.receivables.length === 0 && !sol) {
      return NextResponse.json(
        { error: "Informe ao menos um recebível ou plantão para antecipar." },
        { status: 400 }
      );
    }

    // Compute totals and weighted/max due date
    const allItemsForTotal =
      existingPreValidated.length > 0
        ? existingPreValidated.map((r) => ({
            nominalCents: r.nominalCents,
            dueDate: r.dueDate,
          }))
        : data.receivables.length > 0
          ? data.receivables.map((r) => ({
              nominalCents: r.nominalCents,
              dueDate: r.dueDate,
            }))
          : [
              {
                nominalCents: sol!.requestedAmountCents,
                dueDate: sol!.expectedPaymentDate,
              },
            ];

    const totalNominalCents = allItemsForTotal.reduce(
      (sum, item) => sum + item.nominalCents,
      0
    );
    // Weighted average term days across multiple receivables
    const weightedTermDays = Math.max(
      5,
      Math.round(
        allItemsForTotal.reduce((sum, item) => {
          const days = Math.max(5, diffDaysFromToday(item.dueDate));
          return sum + days * item.nominalCents;
        }, 0) / totalNominalCents
      )
    );
    const latestDueDate = allItemsForTotal
      .map((i) => i.dueDate)
      .sort()
      .slice(-1)[0];

    const resolvedPayerCompanyId =
      existingPreValidated[0]?.companyId ??
      sol?.payerCompanyId ??
      data.payerCompanyId ??
      null;
    let resolvedPayerName =
      existingPreValidated[0]?.payerName ??
      sol?.payerNameInput ??
      data.payerNameInput?.trim() ??
      "Pagador informado";
    let resolvedPayerCnpj =
      existingPreValidated[0]?.payerCnpj ??
      sol?.payerCnpjInput ??
      (data.payerCnpjInput ? onlyDigits(data.payerCnpjInput) : null);

    if (resolvedPayerCompanyId && (!resolvedPayerName || !resolvedPayerCnpj)) {
      const c = (
        await db
          .select()
          .from(companies)
          .where(eq(companies.id, resolvedPayerCompanyId))
          .limit(1)
      )[0];
      if (c) {
        resolvedPayerName = c.tradeName;
        resolvedPayerCnpj = c.cnpj;
      }
    }

    const pricing = await calculateServerSimulation({
      nominalCents: totalNominalCents,
      termDays: weightedTermDays,
      payerCompanyId: resolvedPayerCompanyId,
      couponCode: sol?.couponCode ?? data.couponCode ?? null,
    });

    // Determine initial workflow status after submission
    const attachedDocs =
      data.documentIds.length > 0
        ? await db
            .select()
            .from(documents)
            .where(inArray(documents.id, data.documentIds))
        : sol
          ? await db
              .select()
              .from(documents)
              .where(eq(documents.solicitationId, sol.id))
          : [];

    const allPreConfirmed =
      existingPreValidated.length > 0 &&
      existingPreValidated.every((r) => r.payerConfirmed);
    const hasDocs = attachedDocs.length > 0;
    const nextStatus = allPreConfirmed
      ? "FINANCIAL_ANALYSIS"
      : hasDocs && !data.sendWithoutDocsNow
        ? "NEW"
        : "DOCS_PENDING";

    // Create solicitation if not from draft
    if (!sol) {
      const protocol = generateProtocol("AVL");
      [sol] = await db
        .insert(solicitations)
        .values({
          protocol,
          doctorId: doctor.id,
          payerCompanyId: resolvedPayerCompanyId,
          payerNameInput: resolvedPayerName,
          payerCnpjInput: resolvedPayerCnpj,
          personType: data.personType,
          pjCnpj: pjCnpjClean,
          servicesAlreadyPerformed: true,
          status: nextStatus,
          requestedAmountCents: pricing.nominalCents,
          estimatedDiscountCents: pricing.discountCents,
          estimatedCostsCents: pricing.totalCostCents,
          estimatedNetCents: pricing.netCents,
          expectedPaymentDate: latestDueDate,
          pricingRuleVersionId: pricing.pricingRuleVersionId,
          couponCode: pricing.appliedCouponCode,
          submittedAt: new Date(),
        })
        .returning();
    }

    // Insert new receivables with strict anti-duplication enforcement!
    if (existingPreValidated.length > 0) {
      await db
        .update(receivables)
        .set({
          solicitationId: sol.id,
          status: allPreConfirmed ? "PAYER_CONFIRMED" : "SUBMITTED",
          updatedAt: new Date(),
        })
        .where(
          inArray(
            receivables.id,
            existingPreValidated.map((r) => r.id)
          )
        );
    } else {
      const itemsToInsert =
        data.receivables.length > 0
          ? data.receivables
          : [
              {
                description: `Honorários médicos — ${resolvedPayerName}`,
                invoiceNumber: null,
                dueDate: latestDueDate,
                nominalCents: totalNominalCents,
              },
            ];

      const payerIdForKey = resolvedPayerCnpj || resolvedPayerName;
      const prepared = itemsToInsert.map((item) => ({
        solicitationId: sol!.id,
        companyId: resolvedPayerCompanyId,
        doctorId: doctor.id,
        payerName: resolvedPayerName,
        payerCnpj: resolvedPayerCnpj,
        description: item.description.trim(),
        invoiceNumber: item.invoiceNumber?.trim() || null,
        dueDate: item.dueDate,
        nominalCents: item.nominalCents,
        dedupKey: computeReceivableDedupKey({
          doctorCpfHash: doctor.cpfHash,
          payerIdentifier: payerIdForKey,
          invoiceNumber: item.invoiceNumber,
          dueDate: item.dueDate,
          nominalCents: item.nominalCents,
        }),
        status: "SUBMITTED",
      }));

      // Explicit check before insert (and DB partial unique index backs this atomically)
      const dedupKeys = prepared.map((p) => p.dedupKey);
      const uniqueInputKeys = new Set(dedupKeys);
      if (uniqueInputKeys.size !== dedupKeys.length) {
        return NextResponse.json(
          {
            error:
              "Existem recebíveis duplicados na própria lista informada. Revise os valores, notas e datas.",
          },
          { status: 409 }
        );
      }

      const existingDupes = await db
        .select({ id: receivables.id, description: receivables.description })
        .from(receivables)
        .where(
          and(
            inArray(receivables.dedupKey, dedupKeys),
            sql`${receivables.status} NOT IN ('REJECTED', 'CANCELLED')`
          )
        );

      if (existingDupes.length > 0) {
        return NextResponse.json(
          {
            error:
              "Este recebível já possui uma solicitação ativa ou antecipação registrada na Avellari. Não é permitido antecipar o mesmo recebível duas vezes.",
            code: "DUPLICATE_RECEIVABLE",
          },
          { status: 409 }
        );
      }

      try {
        await db.insert(receivables).values(prepared);
      } catch (pgErr: unknown) {
        const code = (pgErr as { code?: string })?.code;
        if (code === "23505") {
          return NextResponse.json(
            {
              error:
                "Recebível duplicado detectado pela trava de integridade financeira.",
              code: "DUPLICATE_RECEIVABLE",
            },
            { status: 409 }
          );
        }
        throw pgErr;
      }
    }

    // Link uploaded documents to this solicitation
    if (data.documentIds.length > 0) {
      await db
        .update(documents)
        .set({
          solicitationId: sol.id,
          doctorId: doctor.id,
        })
        .where(inArray(documents.id, data.documentIds));
    }

    // Update solicitation to final submitted state
    const [submittedSol] = await db
      .update(solicitations)
      .set({
        personType: data.personType,
        pjCnpj: pjCnpjClean,
        servicesAlreadyPerformed: true,
        status: nextStatus,
        requestedAmountCents: pricing.nominalCents,
        estimatedDiscountCents: pricing.discountCents,
        estimatedCostsCents: pricing.totalCostCents,
        estimatedNetCents: pricing.netCents,
        expectedPaymentDate: latestDueDate,
        pricingRuleVersionId: pricing.pricingRuleVersionId,
        abandonedAt: null,
        submittedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(solicitations.id, sol.id))
      .returning();

    // Update coupon & referral conversion counters if present
    if (pricing.appliedCouponCode) {
      await db
        .update(coupons)
        .set({ usedCount: sql`${coupons.usedCount} + 1` })
        .where(eq(coupons.code, pricing.appliedCouponCode))
        .catch(() => undefined);
    }
    if (submittedSol.referralCode) {
      await db
        .update(referralLinks)
        .set({ conversionsCount: sql`${referralLinks.conversionsCount} + 1` })
        .where(eq(referralLinks.code, submittedSol.referralCode))
        .catch(() => undefined);
    }

    // Record LGPD consents (Terms/Privacy mandatory; Marketing strictly separate!)
    await db.insert(consentLogs).values([
      {
        userId: docAuth.session.user.id,
        solicitationId: submittedSol.id,
        consentType: "TERMS_PRIVACY",
        version: "1.0",
        granted: true,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
      {
        userId: docAuth.session.user.id,
        solicitationId: submittedSol.id,
        consentType: "MARKETING_OPT_IN",
        version: "1.0",
        granted: data.marketingOptIn,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      },
    ]);

    // Update CRM lead stage
    await db
      .update(crmLeads)
      .set({
        stage: nextStatus === "DOCS_PENDING" ? "DOCS_PENDING" : "OFFER_PENDING",
        updatedAt: new Date(),
      })
      .where(eq(crmLeads.solicitationId, submittedSol.id));

    // Run automated risk & antifraud evaluation
    const riskSummary = await evaluateSolicitationRisk(submittedSol.id);

    // Issue secure expiring tracking token (never expose data on bare protocol!)
    const trackToken = await issueSecureAccessToken({
      userId: docAuth.session.user.id,
      solicitationId: submittedSol.id,
      purpose: "TRACK_SOLICITATION",
      ttlHours: 168,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const secureTrackUrl = `${appUrl}/acompanhar?token=${trackToken.rawToken}`;

    // Dispatch honest confirmation notifications via WhatsApp & Email adapters
    const userRows = await db
      .select()
      .from(users)
      .where(eq(users.id, docAuth.session.user.id))
      .limit(1);
    const u = userRows[0];

    const confirmMessage = `Olá, Dr(a). ${u?.fullName || ""}! Recebemos sua solicitação de antecipação na Avellari (Protocolo ${submittedSol.protocol}, valor solicitado ${formatBRL(submittedSol.requestedAmountCents)}). Acompanhe pelo seu link seguro: ${secureTrackUrl}`;

    const [waNotif, emailNotif] = await Promise.all([
      dispatchNotification({
        channel: "WHATSAPP",
        recipient: doctor.whatsapp,
        templateKey: "SOLICITATION_RECEIVED",
        body: confirmMessage,
        userId: docAuth.session.user.id,
        solicitationId: submittedSol.id,
      }),
      u?.email
        ? dispatchNotification({
            channel: "EMAIL",
            recipient: u.email,
            templateKey: "SOLICITATION_RECEIVED",
            subject: `Avellari — Solicitação ${submittedSol.protocol} recebida`,
            body: confirmMessage,
            userId: docAuth.session.user.id,
            solicitationId: submittedSol.id,
          })
        : Promise.resolve({ status: "SKIPPED", providerNote: "" }),
    ]);

    await writeAuditLog({
      actorUserId: docAuth.session.user.id,
      actorRole: docAuth.session.user.role,
      entityType: "SOLICITATION",
      entityId: submittedSol.id,
      action: "SOLICITATION_SUBMITTED",
      after: {
        protocol: submittedSol.protocol,
        status: submittedSol.status,
        requestedAmountCents: submittedSol.requestedAmountCents,
        estimatedNetCents: submittedSol.estimatedNetCents,
        riskLevel: riskSummary.riskLevel,
        indicativePriceAccepted: Boolean(data.indicativeQuote &&
          data.indicativeQuote.nominalCents === pricing.nominalCents &&
          data.indicativeQuote.netCents === pricing.netCents &&
          data.indicativeQuote.monthlyRateBps === pricing.monthlyRateBps &&
          data.indicativeQuote.pricingRuleVersionId === pricing.pricingRuleVersionId),
        indicativePriceRateBps: pricing.monthlyRateBps,
        indicativePriceVersionId: pricing.pricingRuleVersionId,
      },
    });

    return NextResponse.json({
      solicitationId: submittedSol.id,
      protocol: submittedSol.protocol,
      status: submittedSol.status,
      requestedAmountCents: submittedSol.requestedAmountCents,
      estimatedNetCents: submittedSol.estimatedNetCents,
      estimatedCostsCents: submittedSol.estimatedCostsCents,
      expectedPaymentDate: submittedSol.expectedPaymentDate,
      payerName: submittedSol.payerNameInput,
      documentsCount: attachedDocs.length,
      docsPending: nextStatus === "DOCS_PENDING",
      trackingToken: trackToken.rawToken,
      trackingPath: `/acompanhar?token=${trackToken.rawToken}`,
      notifications: {
        whatsapp: waNotif.status,
        email: emailNotif.status,
      },
      nextSteps: [
        nextStatus === "DOCS_PENDING"
          ? "Envie os comprovantes pendentes (nota fiscal, escala ou demonstrativo) para agilizar a validação."
          : "Nossa equipe conferirá os documentos enviados e validará os recebíveis junto ao pagador.",
        "Após aprovação do parceiro financeiro, enviaremos a oferta definitiva com condições finais.",
        "Com a oferta aceita e assinada eletronicamente, o pagamento será direcionado à sua conta titular.",
      ],
    });
  } catch (err) {
    console.error("Submit solicitation error:", err);
    const rawMsg = err instanceof Error ? err.message : "";
    const isInfraError =
      /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|connect|password authentication|no pg_hba|SESSION_HMAC_SECRET|APP_ENCRYPTION_KEY/i.test(
        rawMsg
      );
    return NextResponse.json(
      {
        error: isInfraError
          ? "Serviço temporariamente indisponível para concluir sua solicitação. Tente novamente em instantes."
          : rawMsg || "Erro ao concluir sua solicitação.",
      },
      { status: isInfraError ? 503 : 500 }
    );
  }
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}
