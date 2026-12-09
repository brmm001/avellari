import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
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
import {
  createSession,
  getCurrentSession,
  issueSecureAccessToken,
  setSessionCookie,
  verifySecureAccessToken,
} from "@/lib/auth";
import { blindIndex } from "@/lib/crypto";
import { dispatchNotification } from "@/lib/integrations";
import { checkRateLimit, getRequestMetadata } from "@/lib/audit";
import { onlyDigits, STATUS_LABELS, type SolicitationStatus } from "@/lib/validators";

const requestLinkSchema = z.object({
  protocol: z.string().min(6).max(30),
  identifier: z.string().min(5).max(160), // E-mail or CPF to verify ownership
});

/**
 * POST /api/tracking — Requests an authenticated, time-limited tracking link.
 * Never exposes financial data directly on unauthenticated lookup!
 */
export async function POST(request: Request) {
  const meta = await getRequestMetadata();
  const rl = await checkRateLimit({
    key: `track-req:${meta.ipAddress}`,
    limit: 12,
    windowSeconds: 300,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Muitas tentativas. Aguarde alguns minutos." },
      { status: 429 }
    );
  }

  const body = await request.json();
  const parsed = requestLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe o número do protocolo e o e-mail ou CPF cadastrado." },
      { status: 400 }
    );
  }

  const protocol = parsed.data.protocol.trim().toUpperCase();
  const identifier = parsed.data.identifier.trim();

  const solRows = await db
    .select()
    .from(solicitations)
    .where(eq(solicitations.protocol, protocol))
    .limit(1);
  const sol = solRows[0];

  if (sol) {
    const docRows = await db
      .select()
      .from(doctors)
      .where(eq(doctors.id, sol.doctorId))
      .limit(1);
    const doc = docRows[0];
    const userRows = doc
      ? await db.select().from(users).where(eq(users.id, doc.userId)).limit(1)
      : [];
    const user = userRows[0];

    const matchesEmail =
      user && user.email.toLowerCase() === identifier.toLowerCase();
    const matchesCpf =
      doc &&
      onlyDigits(identifier).length === 11 &&
      doc.cpfHash === blindIndex(onlyDigits(identifier));

    if (user && doc && (matchesEmail || matchesCpf)) {
      const issued = await issueSecureAccessToken({
        userId: user.id,
        solicitationId: sol.id,
        purpose: "TRACK_SOLICITATION",
        ttlHours: 24,
      });
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const link = `${appUrl}/acompanhar?token=${issued.rawToken}`;

      await dispatchNotification({
        channel: "EMAIL",
        recipient: user.email,
        templateKey: "TRACKING_LINK",
        subject: `Avellari — Link seguro para acompanhar ${sol.protocol}`,
        body: `Use seu link seguro (válido por 24h) para acompanhar o protocolo ${sol.protocol}: ${link}`,
        userId: user.id,
        solicitationId: sol.id,
      });

      // In development only, also establish session if email & CPF matched, or guide user cleanly
      return NextResponse.json({
        message:
          "Se os dados corresponderem a uma solicitação ativa, enviamos um link seguro de acesso temporário para seu e-mail/WhatsApp cadastrado.",
        devHint:
          process.env.APP_ENV === "development" && !process.env.EMAIL_PROVIDER_API_KEY
            ? {
                note: "Ambiente local sem provedor SMTP/WhatsApp configurado — link seguro gerado para validação:",
                trackingPath: `/acompanhar?token=${issued.rawToken}`,
              }
            : undefined,
      });
    }
  }

  // Generic response prevents protocol enumeration
  return NextResponse.json({
    message:
      "Se os dados corresponderem a uma solicitação ativa, enviamos um link seguro de acesso temporário para seu e-mail/WhatsApp cadastrado.",
  });
}

/**
 * GET /api/tracking?token=... (or authenticated session + ?protocol=...)
 * Returns solicitation financial details ONLY after verifying secure token or authenticated ownership.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("token");
  const protocolParam = searchParams.get("protocol");

  let targetSolicitationId: string | null = null;
  let ownerUserId: string | null = null;

  if (rawToken) {
    const tokenRow = await verifySecureAccessToken(rawToken);
    if (!tokenRow || !tokenRow.solicitationId) {
      return NextResponse.json(
        { error: "Link de acompanhamento inválido ou expirado." },
        { status: 401 }
      );
    }
    targetSolicitationId = tokenRow.solicitationId;
    ownerUserId = tokenRow.userId;

    // Issue authenticated session cookie so the doctor can upload pending docs or accept an offer seamlessly
    const meta = await getRequestMetadata();
    const sess = await createSession({
      userId: tokenRow.userId,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      mfaVerified: true,
    });
    await setSessionCookie(sess.token, sess.expiresAt);
  } else {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        {
          error:
            "Por segurança, informações financeiras exigem link autenticado ou login.",
        },
        { status: 401 }
      );
    }
    ownerUserId = session.user.id;
    const docRows = await db
      .select({ id: doctors.id })
      .from(doctors)
      .where(eq(doctors.userId, session.user.id))
      .limit(1);
    if (!docRows[0]) {
      return NextResponse.json({ error: "Perfil médico não encontrado." }, { status: 403 });
    }
    const solQuery = protocolParam
      ? and(
          eq(solicitations.protocol, protocolParam.trim().toUpperCase()),
          eq(solicitations.doctorId, docRows[0].id)
        )
      : eq(solicitations.doctorId, docRows[0].id);

    const found = await db
      .select({ id: solicitations.id })
      .from(solicitations)
      .where(solQuery)
      .orderBy(desc(solicitations.createdAt))
      .limit(1);
    targetSolicitationId = found[0]?.id ?? null;
  }

  if (!targetSolicitationId) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const solRows = await db
    .select()
    .from(solicitations)
    .where(eq(solicitations.id, targetSolicitationId))
    .limit(1);
  const sol = solRows[0];
  if (!sol) {
    return NextResponse.json({ error: "Solicitação não encontrada." }, { status: 404 });
  }

  const [recs, docs, offerRows, contractRows, doctorRows] = await Promise.all([
    db
      .select()
      .from(receivables)
      .where(eq(receivables.solicitationId, sol.id)),
    db
      .select({
        id: documents.id,
        docType: documents.docType,
        originalFilename: documents.originalFilename,
        sizeBytes: documents.sizeBytes,
        validationStatus: documents.validationStatus,
        validationNotes: documents.validationNotes,
        createdAt: documents.createdAt,
      })
      .from(documents)
      .where(eq(documents.solicitationId, sol.id)),
    db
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
      .where(eq(offers.solicitationId, sol.id))
      .orderBy(desc(offers.createdAt)),
    db
      .select({
        id: contracts.id,
        contractNumber: contracts.contractNumber,
        status: contracts.status,
        signedAt: contracts.signedAt,
        documentSha256: contracts.documentSha256,
        bankSnapshotMasked: contracts.bankSnapshotMasked,
      })
      .from(contracts)
      .where(eq(contracts.solicitationId, sol.id)),
    db
      .select({
        bankSummaryMasked: doctors.bankSummaryMasked,
        bankOwnershipStatus: doctors.bankOwnershipStatus,
        personType: doctors.personType,
        pjCnpj: doctors.pjCnpj,
      })
      .from(doctors)
      .where(eq(doctors.id, sol.doctorId))
      .limit(1),
  ]);

  const activeOffer = offerRows.find((o) => o.offer.status === "ACTIVE") || offerRows[0] || null;

  return NextResponse.json({
    ownerUserId,
    solicitation: {
      id: sol.id,
      protocol: sol.protocol,
      status: sol.status,
      statusLabel: STATUS_LABELS[sol.status as SolicitationStatus] || sol.status,
      payerName: sol.payerNameInput,
      personType: sol.personType,
      requestedAmountCents: sol.requestedAmountCents,
      estimatedDiscountCents: sol.estimatedDiscountCents,
      estimatedCostsCents: sol.estimatedCostsCents,
      estimatedNetCents: sol.estimatedNetCents,
      expectedPaymentDate: sol.expectedPaymentDate,
      submittedAt: sol.submittedAt,
      updatedAt: sol.updatedAt,
    },
    doctorBank: doctorRows[0] ?? null,
    receivables: recs,
    documents: docs,
    activeOffer: activeOffer
      ? {
          id: activeOffer.offer.id,
          status: activeOffer.offer.status,
          partnerName: activeOffer.partnerName,
          partnerLegalName: activeOffer.partnerLegalName,
          partnerCnpj: activeOffer.partnerCnpj,
          nominalCents: activeOffer.offer.nominalCents,
          discountCents: activeOffer.offer.discountCents,
          iofCents: activeOffer.offer.iofCents,
          otherFeesCents: activeOffer.offer.otherFeesCents,
          netCents: activeOffer.offer.netCents,
          monthlyRateBps: activeOffer.offer.monthlyRateBps,
          expectedDisbursementDate: activeOffer.offer.expectedDisbursementDate,
          expiresAt: activeOffer.offer.expiresAt,
          responsibilitiesSummary: activeOffer.offer.responsibilitiesSummary,
          contractTextSnapshot: activeOffer.offer.contractTextSnapshot,
        }
      : null,
    contracts: contractRows,
  });
}
