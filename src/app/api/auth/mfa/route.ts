import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  markSessionMfaVerified,
  requireAdminSession,
} from "@/lib/auth";
import { decryptSensitive, encryptSensitive, sha256Hex } from "@/lib/crypto";
import {
  buildTotpUri,
  generateBackupCodes,
  generateTotpSecret,
  verifyTotpCode,
} from "@/lib/totp";
import { writeAuditLog } from "@/lib/audit";

/**
 * POST /api/auth/mfa — Initiates TOTP enrollment for an admin user without MFA yet.
 */
export async function POST() {
  const auth = await requireAdminSession({ allowUnverifiedMfa: true });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const secret = generateTotpSecret();
  const backupCodes = generateBackupCodes(8);
  const backupHashes = backupCodes.map((c) => sha256Hex(c));

  await db
    .update(users)
    .set({
      mfaSecretEncrypted: encryptSensitive(secret),
      mfaBackupCodesHash: backupHashes,
      updatedAt: new Date(),
    })
    .where(eq(users.id, auth.session.user.id));

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "USER",
    entityId: auth.session.user.id,
    action: "MFA_ENROLLMENT_STARTED",
  });

  return NextResponse.json({
    secret,
    otpauthUri: buildTotpUri(auth.session.user.email, secret, "Avellari Admin"),
    backupCodes,
  });
}

const verifySchema = z.object({
  code: z.string().min(6).max(16),
});

/**
 * PUT /api/auth/mfa — Verifies a 6-digit TOTP code or backup code and unlocks admin session.
 */
export async function PUT(request: Request) {
  const auth = await requireAdminSession({ allowUnverifiedMfa: true });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe o código de 6 dígitos do autenticador." },
      { status: 400 }
    );
  }

  const userRows = await db
    .select()
    .from(users)
    .where(eq(users.id, auth.session.user.id))
    .limit(1);
  const user = userRows[0];
  if (!user || !user.mfaSecretEncrypted) {
    return NextResponse.json(
      { error: "Configure o autenticador MFA antes de verificar." },
      { status: 400 }
    );
  }

  const secret = decryptSensitive(user.mfaSecretEncrypted);
  const rawCode = parsed.data.code.trim().toUpperCase();
  let verified = verifyTotpCode(secret, rawCode);
  let usedBackupIndex = -1;

  if (!verified && Array.isArray(user.mfaBackupCodesHash)) {
    const hashed = sha256Hex(rawCode);
    usedBackupIndex = user.mfaBackupCodesHash.indexOf(hashed);
    if (usedBackupIndex >= 0) {
      verified = true;
    }
  }

  if (!verified) {
    await writeAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      entityType: "USER",
      entityId: user.id,
      action: "MFA_VERIFY_FAILED",
    });
    return NextResponse.json(
      { error: "Código MFA inválido ou expirado." },
      { status: 401 }
    );
  }

  const updates: Record<string, unknown> = {
    mfaEnabled: true,
    updatedAt: new Date(),
  };
  if (usedBackupIndex >= 0 && Array.isArray(user.mfaBackupCodesHash)) {
    const remaining = [...user.mfaBackupCodesHash];
    remaining.splice(usedBackupIndex, 1);
    updates.mfaBackupCodesHash = remaining;
  }

  await db.update(users).set(updates).where(eq(users.id, user.id));
  await markSessionMfaVerified(auth.session.sessionId);

  await writeAuditLog({
    actorUserId: user.id,
    actorRole: user.role,
    entityType: "USER",
    entityId: user.id,
    action: "MFA_VERIFIED",
  });

  return NextResponse.json({ ok: true, mfaVerified: true });
}
