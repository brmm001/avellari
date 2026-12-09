import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { getCurrentSession, hashPassword } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

const schema = z.object({
  password: z.string().min(8, "A senha deve ter ao menos 8 caracteres."),
});

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ error: "Autenticação necessária." }, { status: 401 });
  }
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Senha inválida." },
      { status: 400 }
    );
  }

  await db
    .update(users)
    .set({
      passwordHash: hashPassword(parsed.data.password),
      accountStatus: "ACTIVE",
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.user.id));

  await writeAuditLog({
    actorUserId: session.user.id,
    actorRole: session.user.role,
    entityType: "USER",
    entityId: session.user.id,
    action: "PASSWORD_SET",
  });

  return NextResponse.json({ ok: true });
}
