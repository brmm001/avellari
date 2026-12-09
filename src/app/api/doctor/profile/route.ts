import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  consentLogs,
  contracts,
  doctors,
  documents,
  lgpdRequests,
  receivables,
  solicitations,
  users,
} from "@/db/schema";
import { requireDoctorSession } from "@/lib/auth";
import { encryptSensitive } from "@/lib/crypto";
import { getRequestMetadata, writeAuditLog } from "@/lib/audit";
import { isValidCNPJ, onlyDigits } from "@/lib/validators";

const updateProfileSchema = z.object({
  fullName: z.string().min(3).max(160).optional(),
  whatsapp: z.string().min(10).max(25).optional(),
  personType: z.enum(["PF", "PJ"]).optional(),
  pjCnpj: z.string().optional().nullable(),
  pjLegalName: z.string().max(180).optional().nullable(),
  marketingOptIn: z.boolean().optional(),
  bank: z
    .object({
      bankName: z.string().min(2).max(100),
      branch: z.string().min(2).max(20),
      accountNumber: z.string().min(3).max(30),
      pixKey: z.string().max(120).optional().nullable(),
    })
    .optional(),
});

export async function PATCH(request: Request) {
  const auth = await requireDoctorSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Dados inválidos para atualização do perfil." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const meta = await getRequestMetadata();

  if (d.fullName || d.whatsapp) {
    await db
      .update(users)
      .set({
        ...(d.fullName ? { fullName: d.fullName.trim() } : {}),
        ...(d.whatsapp ? { phone: onlyDigits(d.whatsapp) } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, auth.session.user.id));
  }

  const docUpdates: Record<string, unknown> = { updatedAt: new Date() };
  if (d.whatsapp) docUpdates.whatsapp = onlyDigits(d.whatsapp);
  if (d.personType) docUpdates.personType = d.personType;
  if (d.pjLegalName !== undefined) docUpdates.pjLegalName = d.pjLegalName;
  if (d.pjCnpj !== undefined) {
    const clean = d.pjCnpj ? onlyDigits(d.pjCnpj) : null;
    if (clean && !isValidCNPJ(clean)) {
      return NextResponse.json({ error: "CNPJ inválido." }, { status: 400 });
    }
    docUpdates.pjCnpj = clean;
  }
  if (d.marketingOptIn !== undefined) {
    docUpdates.marketingOptIn = d.marketingOptIn;
    await db.insert(consentLogs).values({
      userId: auth.session.user.id,
      consentType: "MARKETING_OPT_IN",
      version: "1.0",
      granted: d.marketingOptIn,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });
  }
  if (d.bank) {
    docUpdates.bankDetailsEncrypted = encryptSensitive(JSON.stringify(d.bank));
    docUpdates.bankSummaryMasked = `${d.bank.bankName.trim()} · Ag ${d.bank.branch.trim()} · Conta ****${d.bank.accountNumber.trim().slice(-4)}`;
    docUpdates.bankOwnershipStatus = "PENDING_VERIFICATION";
  }

  await db.update(doctors).set(docUpdates).where(eq(doctors.id, auth.doctorId));

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "DOCTOR",
    entityId: auth.doctorId,
    action: "PROFILE_UPDATED",
  });

  return NextResponse.json({ ok: true });
}

const lgpdSchema = z.object({
  requestType: z.enum(["EXPORT", "RECTIFICATION", "ERASURE", "REVOKE_MARKETING"]),
  notes: z.string().max(500).optional(),
});

/**
 * POST /api/doctor/profile — LGPD data subject rights (art. 18 LGPD)
 */
export async function POST(request: Request) {
  const auth = await requireDoctorSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = lgpdSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Tipo de requisição LGPD inválido." }, { status: 400 });
  }

  const [created] = await db
    .insert(lgpdRequests)
    .values({
      userId: auth.session.user.id,
      requestType: parsed.data.requestType,
      status: parsed.data.requestType === "EXPORT" || parsed.data.requestType === "REVOKE_MARKETING" ? "COMPLETED" : "OPEN",
      notes: parsed.data.notes ?? null,
      resolvedAt:
        parsed.data.requestType === "EXPORT" || parsed.data.requestType === "REVOKE_MARKETING"
          ? new Date()
          : null,
    })
    .returning();

  if (parsed.data.requestType === "REVOKE_MARKETING") {
    await db
      .update(doctors)
      .set({ marketingOptIn: false, updatedAt: new Date() })
      .where(eq(doctors.id, auth.doctorId));
  }

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "LGPD_REQUEST",
    entityId: created.id,
    action: `LGPD_${parsed.data.requestType}`,
  });

  if (parsed.data.requestType === "EXPORT") {
    const [u, d, s, r, docs, ctrs, consents] = await Promise.all([
      db
        .select({
          email: users.email,
          fullName: users.fullName,
          phone: users.phone,
          createdAt: users.createdAt,
        })
        .from(users)
        .where(eq(users.id, auth.session.user.id)),
      db
        .select({
          cpfMasked: doctors.cpfMasked,
          crmNumber: doctors.crmNumber,
          crmUf: doctors.crmUf,
          personType: doctors.personType,
          pjCnpj: doctors.pjCnpj,
          marketingOptIn: doctors.marketingOptIn,
        })
        .from(doctors)
        .where(eq(doctors.id, auth.doctorId)),
      db
        .select({
          protocol: solicitations.protocol,
          status: solicitations.status,
          requestedAmountCents: solicitations.requestedAmountCents,
          createdAt: solicitations.createdAt,
        })
        .from(solicitations)
        .where(eq(solicitations.doctorId, auth.doctorId)),
      db
        .select({
          payerName: receivables.payerName,
          dueDate: receivables.dueDate,
          nominalCents: receivables.nominalCents,
          status: receivables.status,
        })
        .from(receivables)
        .where(eq(receivables.doctorId, auth.doctorId)),
      db
        .select({
          docType: documents.docType,
          originalFilename: documents.originalFilename,
          createdAt: documents.createdAt,
        })
        .from(documents)
        .where(eq(documents.doctorId, auth.doctorId)),
      db
        .select({
          contractNumber: contracts.contractNumber,
          status: contracts.status,
          signedAt: contracts.signedAt,
        })
        .from(contracts)
        .where(eq(contracts.doctorId, auth.doctorId)),
      db
        .select({
          consentType: consentLogs.consentType,
          granted: consentLogs.granted,
          createdAt: consentLogs.createdAt,
        })
        .from(consentLogs)
        .where(eq(consentLogs.userId, auth.session.user.id)),
    ]);

    return NextResponse.json({
      request: created,
      exportBundle: {
        generatedAt: new Date().toISOString(),
        user: u[0],
        doctorProfile: d[0],
        solicitations: s,
        receivables: r,
        documents: docs,
        contracts: ctrs,
        consents,
      },
    });
  }

  return NextResponse.json({
    request: created,
    message:
      parsed.data.requestType === "ERASURE"
        ? "Solicitação de eliminação registrada. Registros fiscais e contratuais podem exigir guarda legal obrigatória conforme legislação financeira."
        : "Solicitação LGPD registrada com sucesso.",
  });
}
