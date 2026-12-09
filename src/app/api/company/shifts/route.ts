import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { companyDoctors, shifts } from "@/db/schema";
import { requireCompanySession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

const createShiftSchema = z.object({
  doctorId: z.string().uuid(),
  shiftDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  hours: z.number().int().min(1).max(72).default(12),
  unitName: z.string().min(2).max(120),
  specialty: z.string().max(100).optional().nullable(),
  amountCents: z.number().int().positive(),
  expectedPaymentDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(["SCHEDULED", "COMPLETED", "CONFIRMED"]).default("COMPLETED"),
});

export async function POST(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN", "COMPANY_OPERATOR"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = createShiftSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados do plantão inválidos." },
      { status: 400 }
    );
  }

  // Enforce tenant isolation: doctor must be linked to this company
  const link = await db
    .select()
    .from(companyDoctors)
    .where(
      and(
        eq(companyDoctors.companyId, auth.companyId),
        eq(companyDoctors.doctorId, parsed.data.doctorId)
      )
    )
    .limit(1);
  if (!link[0]) {
    return NextResponse.json(
      { error: "Médico não vinculado à sua empresa." },
      { status: 403 }
    );
  }

  const [created] = await db
    .insert(shifts)
    .values({
      companyId: auth.companyId,
      doctorId: parsed.data.doctorId,
      shiftDate: parsed.data.shiftDate,
      hours: parsed.data.hours,
      unitName: parsed.data.unitName.trim(),
      specialty: parsed.data.specialty?.trim() || null,
      amountCents: parsed.data.amountCents,
      expectedPaymentDate: parsed.data.expectedPaymentDate,
      status: parsed.data.status,
      createdBy: auth.session.user.id,
    })
    .returning();

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "SHIFT",
    entityId: created.id,
    action: "SHIFT_CREATED",
    after: { companyId: auth.companyId, amountCents: created.amountCents },
  });

  return NextResponse.json({ shift: created });
}
