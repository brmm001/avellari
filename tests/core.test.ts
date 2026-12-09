import { describe, expect, it } from "vitest";
import {
  calculateAnticipationPricing,
  mulDivRoundHalfUp,
  type PricingRuleInput,
} from "../src/lib/financial-engine";
import { isValidCNPJ, isValidCPF, KANBAN_STATUSES, maskCPF, parseNaturalBRLToCents } from "../src/lib/validators";
import { generateTotpCode, generateTotpSecret, verifyTotpCode } from "../src/lib/totp";
import {
  computeReceivableDedupKey,
  decryptSensitive,
  encryptSensitive,
  hashPassword,
  redactSensitiveForLog,
  signWebhookPayload,
  verifyPassword,
  verifyWebhookSignature,
} from "../src/lib/crypto";
import { validateDoubleEntryBalance } from "../src/lib/ledger";
import {
  extractDocumentSuggestions,
  validateFileMagicBytes,
} from "../src/lib/storage";

const BASE_RULE: PricingRuleInput = {
  id: "rule-v1",
  versionNumber: 1,
  minAmountCents: 50_000,
  maxAmountCents: 50_000_000,
  minTermDays: 5,
  maxTermDays: 120,
  minMonthlyRateBps: 150,
  maxMonthlyRateBps: 490,
  termRatesJson: [
    { maxDays: 15, monthlyRateBps: 210 },
    { maxDays: 30, monthlyRateBps: 225 },
    { maxDays: 60, monthlyRateBps: 245 },
    { maxDays: 90, monthlyRateBps: 260 },
  ],
  avellariCommissionBps: 65,
  fundingCostBps: 145,
  iofFixedBps: 38,
  iofDailyMicros: 82,
  operationalFeeCents: 0,
};

describe("Financial Engine — Exact Decimal Precision", () => {
  it("computes exact centavos with half-up rounding and zero drift", () => {
    expect(mulDivRoundHalfUp(500_000, 225 * 30, 30 * 10_000)).toBe(11_250);
    const res = calculateAnticipationPricing({
      nominalCents: 500_000, // R$ 5.000,00
      termDays: 30,
      rule: BASE_RULE,
    });
    expect(res.discountCents).toBe(11_250); // 2.25% of R$ 5.000
    // IOF: 0.38% fixed (1900) + 0.0082% * 30 days (1230) = 3130
    expect(res.iofCents).toBe(3_130);
    expect(res.totalCostCents).toBe(14_380);
    expect(res.netCents).toBe(500_000 - 14_380);
  });

  it("clamps coupon/override rate strictly within min/max bounds", () => {
    const res = calculateAnticipationPricing({
      nominalCents: 500_000,
      termDays: 30,
      rule: BASE_RULE,
      couponDiscountBps: 500, // huge coupon should clamp at 150 bps floor
    });
    expect(res.monthlyRateBps).toBe(150);
  });

  it("rejects amounts outside configured limits", () => {
    expect(() =>
      calculateAnticipationPricing({
        nominalCents: 10_000,
        termDays: 30,
        rule: BASE_RULE,
      })
    ).toThrow(/mínimo/i);
  });
});

describe("Validators & Cryptography & MFA", () => {
  it("validates real mod-11 CPF and CNPJ digits", () => {
    expect(isValidCPF("52998224725")).toBe(true);
    expect(isValidCPF("11111111111")).toBe(false);
    expect(isValidCPF("52998224726")).toBe(false);
    expect(maskCPF("52998224725")).toBe("***.982.***-25");

    expect(isValidCNPJ("11222333000181")).toBe(true);
    expect(isValidCNPJ("11222333000182")).toBe(false);
    expect(KANBAN_STATUSES).toHaveLength(12);
    expect(parseNaturalBRLToCents("5000")).toBe(500_000);
    expect(parseNaturalBRLToCents("5.000")).toBe(500_000);
    expect(parseNaturalBRLToCents("5.000,50")).toBe(500_050);
    expect(parseNaturalBRLToCents("5000,5")).toBe(500_050);
    expect(parseNaturalBRLToCents("5000.50")).toBe(500_050);
  });

  it("encrypts/decrypts sensitive PII with AES-256-GCM and redacts logs", () => {
    const cipher = encryptSensitive("52998224725");
    expect(cipher).not.toContain("52998224725");
    expect(decryptSensitive(cipher)).toBe("52998224725");

    const redacted = redactSensitiveForLog({
      cpf: "52998224725",
      protocol: "AVL-123",
      nested: { pixKey: "secret-key" },
    });
    expect(redacted.cpf).toBe("[REDACTED]");
    expect(redacted.protocol).toBe("AVL-123");
    expect(redacted.nested.pixKey).toBe("[REDACTED]");
  });

  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("Avellari@2026");
    expect(verifyPassword("Avellari@2026", hash)).toBe(true);
    expect(verifyPassword("wrong", hash)).toBe(false);
  });

  it("verifies RFC 6238 TOTP MFA codes", () => {
    const secret = generateTotpSecret();
    const now = Date.now();
    const code = generateTotpCode(secret, now);
    expect(code).toMatch(/^\d{6}$/);
    expect(verifyTotpCode(secret, code, 1, now)).toBe(true);
    expect(verifyTotpCode(secret, "000000", 0, now)).toBe(code === "000000");
  });

  it("signs and verifies webhook HMAC payloads", () => {
    const payload = JSON.stringify({ eventId: "evt_1", status: "CONFIRMED" });
    const sig = signWebhookPayload(payload, "test-secret");
    expect(verifyWebhookSignature(payload, sig, "test-secret")).toBe(true);
    expect(verifyWebhookSignature(payload + "x", sig, "test-secret")).toBe(false);
  });

  it("produces deterministic duplicate receivable fingerprint", () => {
    const k1 = computeReceivableDedupKey({
      doctorCpfHash: "abc",
      payerIdentifier: "11.222.333/0001-81",
      invoiceNumber: "NF-100",
      dueDate: "2027-01-15",
      nominalCents: 500_000,
    });
    const k2 = computeReceivableDedupKey({
      doctorCpfHash: "abc",
      payerIdentifier: "11222333000181",
      invoiceNumber: "nf-100",
      dueDate: "2027-01-15",
      nominalCents: 500_000,
    });
    expect(k1).toBe(k2);
  });
});

describe("Double-Entry Ledger & Document Security", () => {
  it("enforces balanced double-entry transactions", () => {
    expect(() =>
      validateDoubleEntryBalance([
        { accountCode: "1.1.01", direction: "DEBIT", amountCents: 500_000 },
        { accountCode: "2.1.01", direction: "CREDIT", amountCents: 480_000 },
        { accountCode: "4.1.01", direction: "CREDIT", amountCents: 20_000 },
      ])
    ).not.toThrow();

    expect(() =>
      validateDoubleEntryBalance([
        { accountCode: "1.1.01", direction: "DEBIT", amountCents: 500_000 },
        { accountCode: "2.1.01", direction: "CREDIT", amountCents: 499_999 },
      ])
    ).toThrow(/desbalanceadas/i);
  });

  it("rejects spoofed PDF files and extracts real XML NFSe fields", () => {
    const fakePdf = Buffer.from("NOT_A_PDF_PAYLOAD");
    expect(validateFileMagicBytes(fakePdf, "application/pdf").valid).toBe(false);

    const validXml = Buffer.from(
      `<Nfse><Numero>8842</Numero><ValorServicos>4500.00</ValorServicos><TomadorServico><Cnpj>11222333000181</Cnpj></TomadorServico></Nfse>`
    );
    expect(validateFileMagicBytes(validXml, "application/xml").valid).toBe(true);
    const extracted = extractDocumentSuggestions(
      validXml,
      "application/xml",
      "nfse-8842.xml"
    );
    expect(extracted.source).toBe("XML_NFSE");
    expect(extracted.suggestedAmountCents).toBe(450_000);
    expect(extracted.suggestedInvoiceNumber).toBe("8842");
  });
});
