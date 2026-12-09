import { NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  companies,
  companyDoctors,
  doctors,
  receivables,
  solicitations,
} from "@/db/schema";
import { requireCompanySession } from "@/lib/auth";
import { computeReceivableDedupKey } from "@/lib/crypto";
import { writeAuditLog } from "@/lib/audit";

const createReceivableSchema = z.object({
  doctorId: z.string().uuid(),
  shiftId: z.string().uuid().optional().nullable(),
  description: z.string().min(3).max(200),
  invoiceNumber: z.string().max(60).optional().nullable(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nominalCents: z.number().int().positive(),
  confirmImmediately: z.boolean().optional().default(true),
});

/**
 * POST /api/company/receivables — Register a medical receivable on behalf of a linked doctor.
 * When confirmed, it immediately surfaces as validated & available in the doctor's portal!
 */
export async function POST(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN", "COMPANY_FINANCE", "COMPANY_OPERATOR"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = createReceivableSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados do recebível inválidos." },
      { status: 400 }
    );
  }

  const [link, compRows, docRows] = await Promise.all([
    db
      .select()
      .from(companyDoctors)
      .where(
        and(
          eq(companyDoctors.companyId, auth.companyId),
          eq(companyDoctors.doctorId, parsed.data.doctorId)
        )
      )
      .limit(1),
    db
      .select()
      .from(companies)
      .where(eq(companies.id, auth.companyId))
      .limit(1),
    db
      .select()
      .from(doctors)
      .where(eq(doctors.id, parsed.data.doctorId))
      .limit(1),
  ]);

  if (!link[0] || !compRows[0] || !docRows[0]) {
    return NextResponse.json(
      { error: "Médico não vinculado a esta empresa." },
      { status: 403 }
    );
  }

  const company = compRows[0];
  const doctor = docRows[0];
  const dedupKey = computeReceivableDedupKey({
    doctorCpfHash: doctor.cpfHash,
    payerIdentifier: company.cnpj,
    invoiceNumber: parsed.data.invoiceNumber,
    dueDate: parsed.data.dueDate,
    nominalCents: parsed.data.nominalCents,
  });

  try {
    const [created] = await db
      .insert(receivables)
      .values({
        companyId: company.id,
        doctorId: doctor.id,
        shiftId: parsed.data.shiftId ?? null,
        payerName: company.tradeName,
        payerCnpj: company.cnpj,
        description: parsed.data.description.trim(),
        invoiceNumber: parsed.data.invoiceNumber?.trim() || null,
        dueDate: parsed.data.dueDate,
        nominalCents: parsed.data.nominalCents,
        dedupKey,
        status: "AVAILABLE",
        payerConfirmed: parsed.data.confirmImmediately,
        payerConfirmedBy: parsed.data.confirmImmediately
          ? auth.session.user.id
          : null,
        payerConfirmedAt: parsed.data.confirmImmediately ? new Date() : null,
      })
      .returning();

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "RECEIVABLE",
      entityId: created.id,
      action: "COMPANY_RECEIVABLE_CREATED",
      after: {
        companyId: company.id,
        confirmed: created.payerConfirmed,
        nominalCents: created.nominalCents,
      },
    });

    return NextResponse.json({ receivable: created });
  } catch (err: unknown) {
    if ((err as { code?: string })?.code === "23505") {
      return NextResponse.json(
        { error: "Recebível duplicado já cadastrado na plataforma." },
        { status: 409 }
      );
    }
    throw err;
  }
}

const confirmBatchSchema = z.object({
  receivableIds: z.array(z.string().uuid()).min(1).max(200),
});

/**
 * PATCH /api/company/receivables — Single or batch confirmation of receivables (strictly scoped to companyId).
 */
export async function PATCH(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN", "COMPANY_FINANCE"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = confirmBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Selecione ao menos um recebível para confirmar." },
      { status: 400 }
    );
  }

  const now = new Date();
  const updated = await db
    .update(receivables)
    .set({
      payerConfirmed: true,
      payerConfirmedBy: auth.session.user.id,
      payerConfirmedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(receivables.companyId, auth.companyId),
        inArray(receivables.id, parsed.data.receivableIds)
      )
    )
    .returning();

  // Advance linked solicitations waiting for payer validation
  const solIds = [
    ...new Set(
      updated
        .map((r) => r.solicitationId)
        .filter((x): x is string => Boolean(x))
    ),
  ];
  if (solIds.length > 0) {
    await db
      .update(solicitations)
      .set({ status: "FINANCIAL_ANALYSIS", updatedAt: now })
      .where(
        and(
          inArray(solicitations.id, solIds),
          eq(solicitations.status, "PAYER_VALIDATION")
        )
      );
  }

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "RECEIVABLE",
    entityId: auth.companyId,
    action: "COMPANY_BATCH_CONFIRM",
    after: { confirmedCount: updated.length },
  });

  return NextResponse.json({ confirmedCount: updated.length });
}
