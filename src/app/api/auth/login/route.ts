import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  createSession,
  isAdminRole,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit, getRequestMetadata, writeAuditLog } from "@/lib/audit";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(request: Request) {
  try {
    const meta = await getRequestMetadata();
    const rl = await checkRateLimit({
      key: `login:${meta.ipAddress}`,
      limit: 20,
      windowSeconds: 300,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Muitas tentativas de acesso. Aguarde alguns minutos." },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Informe um e-mail e senha válidos." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);
    const user = rows[0];

    if (
      !user ||
      !user.isActive ||
      !user.passwordHash ||
      !verifyPassword(parsed.data.password, user.passwordHash)
    ) {
      return NextResponse.json(
        { error: "Credenciais inválidas." },
        { status: 401 }
      );
    }

    const isAdmin = isAdminRole(user.role);
    const { token, expiresAt } = await createSession({
      userId: user.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
      mfaVerified: !isAdmin, // Admins MUST verify TOTP MFA
    });

    await setSessionCookie(token, expiresAt);
    await db
      .update(users)
      .set({ lastLoginAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, user.id));

    await writeAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      entityType: "USER",
      entityId: user.id,
      action: "LOGIN_SUCCESS",
      after: { requiresMfa: isAdmin },
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        companyId: user.companyId,
        mfaEnabled: user.mfaEnabled,
      },
      requiresMfa: isAdmin,
      needsMfaEnrollment: isAdmin && !user.mfaEnabled,
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Erro ao autenticar." },
      { status: 500 }
    );
  }
}
