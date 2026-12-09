import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { companyDoctors, doctors, users } from "@/db/schema";
import { requireCompanySession } from "@/lib/auth";
import { blindIndex, encryptSensitive } from "@/lib/crypto";
import { isValidCPF, maskCPF, onlyDigits, UF_LIST } from "@/lib/validators";
import { writeAuditLog } from "@/lib/audit";

const singleDoctorSchema = z.object({
  fullName: z.string().min(3).max(160),
  email: z.string().email(),
  cpf: z.string().min(11),
  crmNumber: z.string().min(3).max(20),
  crmUf: z.enum(UF_LIST),
  whatsapp: z.string().min(10).max(25),
  specialty: z.string().max(100).optional().nullable(),
});

const batchSchema = z.object({
  doctors: z.array(singleDoctorSchema).min(1).max(200),
});

async function linkOrCreateDoctor(
  companyId: string,
  item: z.infer<typeof singleDoctorSchema>
) {
  const cpfDigits = onlyDigits(item.cpf);
  if (!isValidCPF(cpfDigits)) {
    throw new Error(`CPF inválido para ${item.fullName}`);
  }
  const cpfHash = blindIndex(cpfDigits);
  const emailNorm = item.email.trim().toLowerCase();

  let docRow = (
    await db.select().from(doctors).where(eq(doctors.cpfHash, cpfHash)).limit(1)
  )[0];

  if (!docRow) {
    let userRow = (
      await db.select().from(users).where(eq(users.email, emailNorm)).limit(1)
    )[0];
    if (!userRow) {
      [userRow] = await db
        .insert(users)
        .values({
          email: emailNorm,
          fullName: item.fullName.trim(),
          phone: onlyDigits(item.whatsapp),
          role: "DOCTOR",
          accountStatus: "PROGRESSIVE",
        })
        .returning();
    }
    [docRow] = await db
      .insert(doctors)
      .values({
        userId: userRow.id,
        cpfEncrypted: encryptSensitive(cpfDigits),
        cpfHash,
        cpfMasked: maskCPF(cpfDigits),
        crmNumber: item.crmNumber.trim().toUpperCase(),
        crmUf: item.crmUf,
        whatsapp: onlyDigits(item.whatsapp),
      })
      .returning();
  }

  const existingLink = await db
    .select()
    .from(companyDoctors)
    .where(
      and(
        eq(companyDoctors.companyId, companyId),
        eq(companyDoctors.doctorId, docRow.id)
      )
    )
    .limit(1);

  if (!existingLink[0]) {
    await db.insert(companyDoctors).values({
      companyId,
      doctorId: docRow.id,
      specialty: item.specialty?.trim() || null,
      status: "ACTIVE",
    });
  }

  return docRow.id;
}

export async function POST(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN", "COMPANY_OPERATOR"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();

  // Support both single doctor registration and spreadsheet/CSV bulk import
  if (Array.isArray(body.doctors)) {
    const parsed = batchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Planilha contém linhas inválidas." },
        { status: 400 }
      );
    }
    const imported: string[] = [];
    const errors: string[] = [];
    for (const item of parsed.data.doctors) {
      try {
        const id = await linkOrCreateDoctor(auth.companyId, item);
        imported.push(id);
      } catch (err) {
        errors.push(err instanceof Error ? err.message : "Erro em linha");
      }
    }
    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "COMPANY_DOCTORS",
      entityId: auth.companyId,
      action: "BULK_IMPORT_DOCTORS",
      after: { importedCount: imported.length, errorCount: errors.length },
    });
    return NextResponse.json({ importedCount: imported.length, errors });
  }

  const parsed = singleDoctorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados do médico inválidos." },
      { status: 400 }
    );
  }

  try {
    const doctorId = await linkOrCreateDoctor(auth.companyId, parsed.data);
    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "COMPANY_DOCTORS",
      entityId: doctorId,
      action: "DOCTOR_LINKED",
      after: { companyId: auth.companyId },
    });
    return NextResponse.json({ ok: true, doctorId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erro ao cadastrar médico." },
      { status: 400 }
    );
  }
}
