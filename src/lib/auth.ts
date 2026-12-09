import { cookies } from "next/headers";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  sessions,
  users,
  doctors,
  secureAccessTokens,
  type companies,
} from "@/db/schema";
import {
  blindIndex,
  generateSecureToken,
  hashPassword,
  verifyPassword,
} from "@/lib/crypto";

export const SESSION_COOKIE_NAME = "avellari_session";
const SESSION_TTL_DAYS = 7;

export const ADMIN_ROLES = new Set([
  "ADMIN",
  "CREDIT_ANALYST",
  "TREASURY",
  "COMPLIANCE",
  "COMMERCIAL",
]);

export const COMPANY_ROLES = new Set([
  "COMPANY_ADMIN",
  "COMPANY_FINANCE",
  "COMPANY_OPERATOR",
]);

export interface AuthenticatedSession {
  sessionId: string;
  mfaVerifiedAt: Date | null;
  user: {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    role: string;
    companyId: string | null;
    accountStatus: string;
    mfaEnabled: boolean;
    isActive: boolean;
  };
}

export async function createSession(params: {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
  mfaVerified?: boolean;
}): Promise<{ token: string; sessionId: string; expiresAt: Date }> {
  const token = generateSecureToken(32);
  const tokenHash = blindIndex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86_400_000);

  const [created] = await db
    .insert(sessions)
    .values({
      userId: params.userId,
      tokenHash,
      mfaVerifiedAt: params.mfaVerified ? new Date() : null,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
      expiresAt,
    })
    .returning({ id: sessions.id });

  return { token, sessionId: created.id, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromToken(
  token: string
): Promise<AuthenticatedSession | null> {
  if (!token) return null;
  const tokenHash = blindIndex(token);
  const rows = await db
    .select({
      sessionId: sessions.id,
      mfaVerifiedAt: sessions.mfaVerifiedAt,
      user: {
        id: users.id,
        email: users.email,
        fullName: users.fullName,
        phone: users.phone,
        role: users.role,
        companyId: users.companyId,
        accountStatus: users.accountStatus,
        mfaEnabled: users.mfaEnabled,
        isActive: users.isActive,
      },
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, new Date())
      )
    )
    .limit(1);

  const row = rows[0];
  if (!row || !row.user.isActive) return null;
  return row;
}

export async function getCurrentSession(): Promise<AuthenticatedSession | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return getSessionFromToken(token);
}

export async function revokeCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    await db
      .update(sessions)
      .set({ revokedAt: new Date() })
      .where(eq(sessions.tokenHash, blindIndex(token)));
  }
  await clearSessionCookie();
}

export async function markSessionMfaVerified(sessionId: string): Promise<void> {
  await db
    .update(sessions)
    .set({ mfaVerifiedAt: new Date() })
    .where(eq(sessions.id, sessionId));
}

export function isAdminRole(role: string): boolean {
  return ADMIN_ROLES.has(role);
}

export function isCompanyRole(role: string): boolean {
  return COMPANY_ROLES.has(role);
}

export async function requireAdminSession(options?: {
  allowUnverifiedMfa?: boolean;
  allowedRoles?: string[];
}): Promise<
  | { ok: true; session: AuthenticatedSession }
  | { ok: false; status: number; error: string; code?: string }
> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, status: 401, error: "Autenticação necessária.", code: "UNAUTHENTICATED" };
  }
  if (!isAdminRole(session.user.role)) {
    return { ok: false, status: 403, error: "Acesso restrito à equipe interna.", code: "FORBIDDEN" };
  }
  if (
    options?.allowedRoles &&
    session.user.role !== "ADMIN" &&
    !options.allowedRoles.includes(session.user.role)
  ) {
    return {
      ok: false,
      status: 403,
      error: "Permissão insuficiente para esta operação.",
      code: "ROLE_FORBIDDEN",
    };
  }
  if (!options?.allowUnverifiedMfa && !session.mfaVerifiedAt) {
    return {
      ok: false,
      status: 403,
      error: "Verificação em duas etapas (MFA) obrigatória para administradores.",
      code: session.user.mfaEnabled ? "MFA_REQUIRED" : "MFA_ENROLL_REQUIRED",
    };
  }
  return { ok: true, session };
}

export async function requireDoctorSession(): Promise<
  | { ok: true; session: AuthenticatedSession; doctorId: string }
  | { ok: false; status: number; error: string }
> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, status: 401, error: "Autenticação necessária." };
  }
  const docRows = await db
    .select({ id: doctors.id })
    .from(doctors)
    .where(eq(doctors.userId, session.user.id))
    .limit(1);
  if (!docRows[0]) {
    return { ok: false, status: 403, error: "Perfil médico não encontrado." };
  }
  return { ok: true, session, doctorId: docRows[0].id };
}

export async function requireCompanySession(options?: {
  allowedRoles?: string[];
}): Promise<
  | { ok: true; session: AuthenticatedSession; companyId: string }
  | { ok: false; status: number; error: string }
> {
  const session = await getCurrentSession();
  if (!session) {
    return { ok: false, status: 401, error: "Autenticação necessária." };
  }
  if (!isCompanyRole(session.user.role) || !session.user.companyId) {
    return { ok: false, status: 403, error: "Acesso restrito a empresas médicas." };
  }
  if (
    options?.allowedRoles &&
    session.user.role !== "COMPANY_ADMIN" &&
    !options.allowedRoles.includes(session.user.role)
  ) {
    return { ok: false, status: 403, error: "Permissão insuficiente nesta empresa." };
  }
  return { ok: true, session, companyId: session.user.companyId };
}

export async function issueSecureAccessToken(params: {
  userId: string;
  solicitationId?: string | null;
  purpose: "TRACK_SOLICITATION" | "RESUME_DRAFT" | "OFFER_ACCEPTANCE" | "ACCOUNT_CLAIM";
  ttlHours?: number;
}): Promise<{ rawToken: string; expiresAt: Date }> {
  const rawToken = generateSecureToken(32);
  const tokenHash = blindIndex(rawToken);
  const expiresAt = new Date(Date.now() + (params.ttlHours ?? 72) * 3_600_000);

  await db.insert(secureAccessTokens).values({
    tokenHash,
    purpose: params.purpose,
    userId: params.userId,
    solicitationId: params.solicitationId ?? null,
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function verifySecureAccessToken(rawToken: string) {
  if (!rawToken || rawToken.length < 20) return null;
  const tokenHash = blindIndex(rawToken);
  const rows = await db
    .select()
    .from(secureAccessTokens)
    .where(
      and(
        eq(secureAccessTokens.tokenHash, tokenHash),
        isNull(secureAccessTokens.revokedAt),
        gt(secureAccessTokens.expiresAt, new Date())
      )
    )
    .limit(1);
  return rows[0] ?? null;
}

export { hashPassword, verifyPassword };
export type CompanyRow = typeof companies.$inferSelect;
