import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, requireCompanySession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

const createUserSchema = z.object({
  fullName: z.string().min(3).max(160),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["COMPANY_ADMIN", "COMPANY_FINANCE", "COMPANY_OPERATOR"]),
});

export async function POST(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados de usuário inválidos." },
      { status: 400 }
    );
  }

  const emailNorm = parsed.data.email.trim().toLowerCase();
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, emailNorm))
    .limit(1);
  if (existing[0]) {
    return NextResponse.json(
      { error: "Já existe um usuário com este e-mail." },
      { status: 409 }
    );
  }

  const [created] = await db
    .insert(users)
    .values({
      email: emailNorm,
      fullName: parsed.data.fullName.trim(),
      passwordHash: hashPassword(parsed.data.password),
      role: parsed.data.role,
      companyId: auth.companyId,
      accountStatus: "ACTIVE",
      isActive: true,
    })
    .returning({
      id: users.id,
      email: users.email,
      fullName: users.fullName,
      role: users.role,
      isActive: users.isActive,
    });

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "USER",
    entityId: created.id,
    action: "COMPANY_USER_CREATED",
    after: { role: created.role, companyId: auth.companyId },
  });

  return NextResponse.json({ user: created });
}

const toggleSchema = z.object({
  userId: z.string().uuid(),
  isActive: z.boolean(),
});

export async function PATCH(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const updated = await db
    .update(users)
    .set({ isActive: parsed.data.isActive, updatedAt: new Date() })
    .where(
      and(
        eq(users.id, parsed.data.userId),
        eq(users.companyId, auth.companyId)
      )
    )
    .returning({ id: users.id, isActive: users.isActive });

  if (!updated[0]) {
    return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  }

  return NextResponse.json({ user: updated[0] });
}
