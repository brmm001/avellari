import crypto from "crypto";

const SCRYPT_KEYLEN = 64;
const SCRYPT_COST = 16384;

function cleanEnvSecret(raw?: string): string {
  return (raw || "").trim().replace(/^['"]+|['"]+$/g, "").trim();
}

function getEncryptionKey(): Buffer {
  const hex = cleanEnvSecret(process.env.APP_ENCRYPTION_KEY);
  if (!hex || hex.length < 64) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("APP_ENCRYPTION_KEY must be a 32-byte hex string in production.");
    }
    return crypto.createHash("sha256").update("avellari-dev-fallback-key").digest();
  }
  return Buffer.from(hex.slice(0, 64), "hex");
}

function getHmacSecret(): Buffer {
  const hex = cleanEnvSecret(process.env.SESSION_HMAC_SECRET);
  if (!hex || hex.length < 32) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_HMAC_SECRET is required in production.");
    }
    return crypto.createHash("sha256").update("avellari-dev-hmac-secret").digest();
  }
  return Buffer.from(hex, "utf8");
}

export function getCryptoConfigDiagnostics() {
  return {
    hasEncryptionKey: cleanEnvSecret(process.env.APP_ENCRYPTION_KEY).length >= 64,
    hasSessionHmacSecret: cleanEnvSecret(process.env.SESSION_HMAC_SECRET).length >= 32,
    hasWebhookSecret: cleanEnvSecret(process.env.WEBHOOK_SIGNING_SECRET).length >= 16,
  };
}

export function encryptSensitive(plaintext: string): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64")}.${tag.toString("base64")}.${encrypted.toString("base64")}`;
}

export function decryptSensitive(ciphertext: string): string {
  const key = getEncryptionKey();
  const [ivB64, tagB64, dataB64] = ciphertext.split(".");
  if (!ivB64 || !tagB64 || !dataB64) {
    throw new Error("Malformed encrypted payload.");
  }
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function blindIndex(value: string): string {
  return crypto
    .createHmac("sha256", getHmacSecret())
    .update(value.trim().toLowerCase())
    .digest("hex");
}

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, {
    N: SCRYPT_COST,
  });
  return `scrypt$${SCRYPT_COST}$${salt}$${derived.toString("hex")}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== "scrypt") return false;
  const cost = Number(parts[1]);
  const salt = parts[2];
  const expectedHex = parts[3];
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, { N: cost });
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

export function generateProtocol(prefix = "AVL"): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export function computeReceivableDedupKey(params: {
  doctorCpfHash: string;
  payerIdentifier: string;
  invoiceNumber?: string | null;
  dueDate: string;
  nominalCents: number;
}): string {
  const normalizedPayer = params.payerIdentifier
    .replace(/\D/g, "")
    .length >= 14
    ? params.payerIdentifier.replace(/\D/g, "")
    : params.payerIdentifier
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
  const normalizedInvoice = (params.invoiceNumber || "NO_INV")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  const canonical = [
    params.doctorCpfHash,
    normalizedPayer,
    normalizedInvoice,
    params.dueDate.slice(0, 10),
    String(params.nominalCents),
  ].join("|");
  return sha256Hex(canonical);
}

export function signWebhookPayload(payload: string, secret?: string): string {
  const key = secret || process.env.WEBHOOK_SIGNING_SECRET || "dev-webhook-secret";
  return crypto.createHmac("sha256", key).update(payload).digest("hex");
}

export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret?: string
): boolean {
  const expected = signWebhookPayload(payload, secret);
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature.replace(/^sha256=/, ""), "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

const SENSITIVE_KEYS = new Set([
  "cpf",
  "cpfEncrypted",
  "password",
  "passwordHash",
  "bankDetails",
  "bankDetailsEncrypted",
  "mfaSecret",
  "mfaSecretEncrypted",
  "token",
  "accessToken",
  "accountNumber",
  "pixKey",
]);

export function redactSensitiveForLog<T>(obj: T): T {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) {
    return obj.map((item) => redactSensitiveForLog(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(k)) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object") {
      out[k] = redactSensitiveForLog(v);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}
