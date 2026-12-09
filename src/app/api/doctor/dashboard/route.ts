import { NextResponse } from "next/server";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  contracts,
  doctors,
  documents,
  financialPartners,
  offers,
  receivables,
  solicitations,
  users,
} from "@/db/schema";
import { requireDoctorSession } from "@/lib/auth";
import { STATUS_LABELS, type SolicitationStatus } from "@/lib/validators";

export async function GET() {
  const auth = await requireDoctorSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const [doctorRows, userRows, solRows, recRows, docRows, contractRows] =
    await Promise.all([
      db.select().from(doctors).where(eq(doctors.id, auth.doctorId)).limit(1),
      db
        .select()
        .from(users)
        .where(eq(users.id, auth.session.user.id))
        .limit(1),
      db
        .select()
        .from(solicitations)
        .where(eq(solicitations.doctorId, auth.doctorId))
        .orderBy(desc(solicitations.createdAt)),
      db
        .select()
        .from(receivables)
        .where(eq(receivables.doctorId, auth.doctorId))
        .orderBy(desc(receivables.createdAt)),
      db
        .select({
          id: documents.id,
          solicitationId: documents.solicitationId,
          docType: documents.docType,
          originalFilename: documents.originalFilename,
          sizeBytes: documents.sizeBytes,
          validationStatus: documents.validationStatus,
          validationNotes: documents.validationNotes,
          createdAt: documents.createdAt,
        })
        .from(documents)
        .where(eq(documents.doctorId, auth.doctorId))
        .orderBy(desc(documents.createdAt)),
      db
        .select()
        .from(contracts)
        .where(eq(contracts.doctorId, auth.doctorId))
        .orderBy(desc(contracts.createdAt)),
    ]);

  const solIds = solRows.map((s) => s.id);
  const activeOffers =
    solIds.length > 0
      ? await db
          .select({
            offer: offers,
            partnerName: financialPartners.name,
            partnerLegalName: financialPartners.legalName,
            partnerCnpj: financialPartners.cnpj,
          })
          .from(offers)
          .innerJoin(
            financialPartners,
            eq(offers.financialPartnerId, financialPartners.id)
          )
          .where(
            and(
              inArray(offers.solicitationId, solIds),
              eq(offers.status, "ACTIVE")
            )
          )
      : [];

  const offerBySol = new Map(activeOffers.map((o) => [o.offer.solicitationId, o]));

  const paidOrSettledSols = solRows.filter(
    (s) => s.status === "PAID" || s.status === "SETTLED"
  );
  const totalAnticipatedCents = paidOrSettledSols.reduce(
    (sum, s) => sum + s.estimatedNetCents,
    0
  );

  const inProgressSols = solRows.filter(
    (s) =>
      ![
        "DRAFT",
        "PAID",
        "SETTLED",
        "REJECTED",
        "CANCELLED",
      ].includes(s.status)
  );

  // Company-validated receivables available for 1-click anticipation!
  const availableValidatedReceivables = recRows.filter(
    (r) => r.status === "AVAILABLE" && r.payerConfirmed
  );

  const pendingDocsSols = solRows.filter((s) => s.status === "DOCS_PENDING");

  const doctor = doctorRows[0];
  const user = userRows[0];

  return NextResponse.json({
    profile: {
      fullName: user?.fullName || "",
      email: user?.email || "",
      accountStatus: user?.accountStatus || "PROGRESSIVE",
      hasPassword: Boolean(user?.passwordHash),
      cpfMasked: doctor?.cpfMasked || "",
      crmNumber: doctor?.crmNumber || "",
      crmUf: doctor?.crmUf || "",
      whatsapp: doctor?.whatsapp || "",
      personType: doctor?.personType || "PF",
      pjCnpj: doctor?.pjCnpj || null,
      pjLegalName: doctor?.pjLegalName || null,
      kycStatus: doctor?.kycStatus || "PENDING",
      bankSummaryMasked: doctor?.bankSummaryMasked || null,
      bankOwnershipStatus: doctor?.bankOwnershipStatus || "UNVERIFIED",
      marketingOptIn: doctor?.marketingOptIn ?? false,
    },
    metrics: {
      totalAnticipatedCents,
      inProgressCount: inProgressSols.length,
      availableValidatedCount: availableValidatedReceivables.length,
      availableValidatedTotalCents: availableValidatedReceivables.reduce(
        (s, r) => s + r.nominalCents,
        0
      ),
      pendingDocsCount: pendingDocsSols.length,
    },
    availableReceivables: availableValidatedReceivables,
    solicitations: solRows.map((s) => {
      const offer = offerBySol.get(s.id);
      return {
        ...s,
        statusLabel: STATUS_LABELS[s.status as SolicitationStatus] || s.status,
        activeOffer: offer
          ? {
              id: offer.offer.id,
              partnerName: offer.partnerName,
              partnerLegalName: offer.partnerLegalName,
              partnerCnpj: offer.partnerCnpj,
              nominalCents: offer.offer.nominalCents,
              discountCents: offer.offer.discountCents,
              iofCents: offer.offer.iofCents,
              otherFeesCents: offer.offer.otherFeesCents,
              netCents: offer.offer.netCents,
              monthlyRateBps: offer.offer.monthlyRateBps,
              expectedDisbursementDate: offer.offer.expectedDisbursementDate,
              expiresAt: offer.offer.expiresAt,
              responsibilitiesSummary: offer.offer.responsibilitiesSummary,
              contractTextSnapshot: offer.offer.contractTextSnapshot,
            }
          : null,
      };
    }),
    documents: docRows,
    contracts: contractRows.map((c) => ({
      id: c.id,
      contractNumber: c.contractNumber,
      solicitationId: c.solicitationId,
      status: c.status,
      signedAt: c.signedAt,
      documentSha256: c.documentSha256,
      bankSnapshotMasked: c.bankSnapshotMasked,
    })),
  });
}
