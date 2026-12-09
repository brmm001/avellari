import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  doctors,
  financialPartners,
  offers,
  receivables,
  solicitationNotes,
  solicitations,
  users,
} from "@/db/schema";
import { issueSecureAccessToken, requireAdminSession } from "@/lib/auth";
import { calculateServerSimulation } from "@/lib/pricing-service";
import { buildCessionContractText } from "@/lib/contracts";
import { dispatchNotification } from "@/lib/integrations";
import {
  addDaysISO,
  diffDaysFromToday,
  formatBRL,
} from "@/lib/validators";
import { generateProtocol } from "@/lib/crypto";
import { writeAuditLog } from "@/lib/audit";

const createOfferSchema = z.object({
  financialPartnerId: z.string().uuid(),
  expectedDisbursementDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  validityHours: z.number().int().min(1).max(168).default(48),
  overrideMonthlyRateBps: z.number().int().min(50).max(800).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminSession({
    allowedRoles: ["ADMIN", "CREDIT_ANALYST"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = createOfferSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Parâmetros inválidos para gerar oferta definitiva." },
      { status: 400 }
    );
  }

  const [solRows, partnerRows, recRows] = await Promise.all([
    db.select().from(solicitations).where(eq(solicitations.id, id)).limit(1),
    db
      .select()
      .from(financialPartners)
      .where(eq(financialPartners.id, parsed.data.financialPartnerId))
      .limit(1),
    db.select().from(receivables).where(eq(receivables.solicitationId, id)),
  ]);

  const sol = solRows[0];
  const partner = partnerRows[0];
  if (!sol || !partner) {
    return NextResponse.json(
      { error: "Solicitação ou parceiro financeiro não encontrado." },
      { status: 404 }
    );
  }

  if (sol.status !== "APPROVED" && sol.status !== "OFFER_AVAILABLE") {
    return NextResponse.json(
      {
        error:
          "A solicitação precisa estar Aprovada antes de disponibilizar uma oferta definitiva.",
      },
      { status: 409 }
    );
  }

  const docRows = await db
    .select({ doctor: doctors, fullName: users.fullName, email: users.email, userId: users.id })
    .from(doctors)
    .innerJoin(users, eq(doctors.userId, users.id))
    .where(eq(doctors.id, sol.doctorId))
    .limit(1);
  const docInfo = docRows[0];
  if (!docInfo) {
    return NextResponse.json({ error: "Médico não encontrado." }, { status: 404 });
  }

  const nominalCents =
    recRows.length > 0
      ? recRows.reduce((s, r) => s + r.nominalCents, 0)
      : sol.requestedAmountCents;

  const termDays = Math.max(5, diffDaysFromToday(sol.expectedPaymentDate));
  const pricing = await calculateServerSimulation({
    nominalCents,
    termDays,
    payerCompanyId: sol.payerCompanyId,
    financialPartnerId: partner.id,
    couponCode: sol.couponCode,
  });

  const expectedDisbursementDate =
    parsed.data.expectedDisbursementDate || addDaysISO(1);
  const expiresAt = new Date(
    Date.now() + parsed.data.validityHours * 3_600_000
  );

  // Supersede previous active offers for this solicitation
  await db
    .update(offers)
    .set({ status: "SUPERSEDED" })
    .where(and(eq(offers.solicitationId, sol.id), eq(offers.status, "ACTIVE")));

  const existingOffers = await db
    .select({ id: offers.id })
    .from(offers)
    .where(eq(offers.solicitationId, sol.id));

  const templateVersion = "v1.0-cessao-medica";
  const previewContractNum = generateProtocol("PREV");
  const { contractText, responsibilitiesSummary } = buildCessionContractText({
    contractNumber: previewContractNum,
    protocol: sol.protocol,
    templateVersion,
    doctorName: docInfo.fullName,
    doctorCpfMasked: docInfo.doctor.cpfMasked,
    doctorCrm: `CRM/${docInfo.doctor.crmUf} ${docInfo.doctor.crmNumber}`,
    personType: sol.personType as "PF" | "PJ",
    pjCnpj: sol.pjCnpj,
    partnerLegalName: partner.legalName,
    partnerCnpj: partner.cnpj,
    payerName: sol.payerNameInput,
    payerCnpj: sol.payerCnpjInput,
    nominalCents: pricing.nominalCents,
    discountCents: pricing.discountCents,
    iofCents: pricing.iofCents,
    otherFeesCents: pricing.operationalFeeCents,
    netCents: pricing.netCents,
    monthlyRateBps: pricing.monthlyRateBps,
    expectedDisbursementDate,
    receivablesSummary:
      recRows.length > 0
        ? recRows.map((r) => ({
            description: r.description,
            invoiceNumber: r.invoiceNumber,
            dueDate: r.dueDate,
            nominalCents: r.nominalCents,
          }))
        : [
            {
              description: `Honorários médicos — ${sol.payerNameInput}`,
              dueDate: sol.expectedPaymentDate,
              nominalCents: pricing.nominalCents,
            },
          ],
  });

  const [createdOffer] = await db
    .insert(offers)
    .values({
      solicitationId: sol.id,
      financialPartnerId: partner.id,
      pricingRuleVersionId: pricing.pricingRuleVersionId,
      versionNumber: existingOffers.length + 1,
      nominalCents: pricing.nominalCents,
      discountCents: pricing.discountCents,
      iofCents: pricing.iofCents,
      otherFeesCents: pricing.operationalFeeCents,
      avellariCommissionCents: pricing.avellariCommissionCents,
      fundingCostCents: pricing.fundingCostCents,
      netCents: pricing.netCents,
      monthlyRateBps: pricing.monthlyRateBps,
      expectedDisbursementDate,
      contractTermsVersion: templateVersion,
      contractTextSnapshot: contractText,
      responsibilitiesSummary,
      status: "ACTIVE",
      expiresAt,
      createdBy: auth.session.user.id,
    })
    .returning();

  await db
    .update(solicitations)
    .set({
      status: "OFFER_AVAILABLE",
      financialPartnerId: partner.id,
      updatedAt: new Date(),
    })
    .where(eq(solicitations.id, sol.id));

  await db.insert(solicitationNotes).values({
    solicitationId: sol.id,
    authorUserId: auth.session.user.id,
    noteType: "STATUS_CHANGE",
    body: `Oferta definitiva v${createdOffer.versionNumber} emitida via ${partner.name}: líquido ${formatBRL(createdOffer.netCents)}.`,
  });

  // Issue secure tracking/offer link & notify doctor
  const issued = await issueSecureAccessToken({
    userId: docInfo.userId,
    solicitationId: sol.id,
    purpose: "OFFER_ACCEPTANCE",
    ttlHours: parsed.data.validityHours,
  });
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const offerLink = `${appUrl}/acompanhar?token=${issued.rawToken}`;

  await dispatchNotification({
    channel: "WHATSAPP",
    recipient: docInfo.doctor.whatsapp,
    templateKey: "OFFER_READY_WHATSAPP",
    body: `Olá, Dr(a). ${docInfo.fullName}! Sua oferta definitiva para o protocolo ${sol.protocol} está disponível (líquido ${formatBRL(createdOffer.netCents)}). Revise e assine pelo seu link seguro: ${offerLink}`,
    userId: docInfo.userId,
    solicitationId: sol.id,
  });

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "OFFER",
    entityId: createdOffer.id,
    action: "OFFER_PUBLISHED",
    after: {
      solicitationId: sol.id,
      partnerId: partner.id,
      pricingRuleVersionId: pricing.pricingRuleVersionId,
      nominalCents: createdOffer.nominalCents,
      netCents: createdOffer.netCents,
    },
  });

  return NextResponse.json({
    offer: createdOffer,
    secureOfferPath: `/acompanhar?token=${issued.rawToken}`,
  });
}
