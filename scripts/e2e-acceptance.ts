import "../src/db/load-env";
import assert from "assert";
import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import {
  ledgerEntries,
  offers,
  pricingRuleVersions,
} from "../src/db/schema";
import { generateTotpCode } from "../src/lib/totp";
import { addDaysISO } from "../src/lib/validators";

const DEV_ADMIN_TOTP_SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";

const BASE = process.env.TEST_BASE_URL || "http://localhost:3000";

function makeValidCpf(base9: string): string {
  const d = base9.replace(/\D/g, "").slice(0, 9).padEnd(9, "1");
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(d[i]) * (10 - i);
  let r1 = 11 - (sum % 11);
  if (r1 >= 10) r1 = 0;
  const d10 = `${d}${r1}`;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += Number(d10[i]) * (11 - i);
  let r2 = 11 - (sum % 11);
  if (r2 >= 10) r2 = 0;
  return `${d10}${r2}`;
}

class CookieClient {
  private cookie = "";

  async req(path: string, init?: RequestInit) {
    const headers = new Headers(init?.headers || {});
    if (this.cookie) headers.set("cookie", this.cookie);
    const res = await fetch(`${BASE}${path}`, { ...init, headers });
    const setCookie = res.headers.get("set-cookie");
    if (setCookie) {
      const m = setCookie.match(/avellari_session=([^;]+)/);
      if (m) this.cookie = `avellari_session=${m[1]}`;
    }
    const text = await res.text();
    let json: Record<string, unknown> = {};
    try {
      json = JSON.parse(text);
    } catch {
      json = { raw: text };
    }
    return { status: res.status, json, res };
  }
}

async function runAcceptance() {
  console.log("=== AVELLARI E2E ACCEPTANCE SUITE (Section 21) ===");
  const suffix = String(Date.now()).slice(-6);
  const doctorCpf = makeValidCpf(`529${suffix}`);
  const doctorEmail = `dr.teste.${suffix}@avellari.med.br`;
  const dueDate = addDaysISO(45);

  const doctorClient = new CookieClient();
  const anonClient = new CookieClient();
  const admin1 = new CookieClient();
  const admin2 = new CookieClient();
  const company1 = new CookieClient();
  const company2 = new CookieClient();

  // 1. Instant simulation without signup
  console.log("1. Simulation without signup...");
  const sim = await doctorClient.req("/api/simulations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      amountCents: 2_500_000, // R$ 25.000 -> also tests dual-control approval!
      termDays: 45,
      utmSource: "google",
      utmCampaign: "google-antecipacao-plantoes",
    }),
  });
  assert.strictEqual(sim.status, 200, `Simulation failed: ${JSON.stringify(sim.json)}`);
  assert.ok(Number(sim.json.netCents) > 0 && Number(sim.json.netCents) < 2_500_000);
  const simulationId = String(sim.json.simulationId);

  // 2. Progressive draft save (Step 2) — also supports unregistered payer
  console.log("2. Progressive Step 2 draft save...");
  const draft = await doctorClient.req("/api/solicitations/draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      simulationId,
      amountCents: 2_500_000,
      expectedPaymentDate: dueDate,
      termDays: 45,
      fullName: `Dr. Carlos E2E ${suffix}`,
      cpf: doctorCpf,
      whatsapp: "11988887777",
      email: doctorEmail,
      crmNumber: `9${suffix}`,
      crmUf: "SP",
      payerNameInput: "Hospital Novo Não Cadastrado Ltda",
    }),
  });
  assert.strictEqual(draft.status, 200, `Draft failed: ${JSON.stringify(draft.json)}`);
  const solicitationId = String(draft.json.solicitationId);
  const resumeToken = String(draft.json.resumeToken);

  // 3. Abandoned flow resume via secure token
  console.log("3. Resume interrupted solicitation via secure token...");
  const resumeClient = new CookieClient();
  const resumed = await resumeClient.req(
    `/api/solicitations/resume?token=${encodeURIComponent(resumeToken)}`
  );
  assert.strictEqual(resumed.status, 200, "Resume failed");
  assert.strictEqual(
    (resumed.json.solicitation as { id: string }).id,
    solicitationId
  );

  // 4. Reject spoofed invalid PDF upload
  console.log("4. Rejecting invalid/spoofed document...");
  const badForm = new FormData();
  badForm.append(
    "file",
    new Blob(["NOT_A_PDF"], { type: "application/pdf" }),
    "spoofed.pdf"
  );
  badForm.append("docType", "INVOICE");
  badForm.append("solicitationId", solicitationId);
  const badUp = await doctorClient.req("/api/documents/upload", {
    method: "POST",
    body: badForm,
  });
  assert.strictEqual(badUp.status, 400, "Invalid PDF should return 400");

  // 5. Upload real NFSe XML to private Neon Object Storage
  console.log("5. Uploading real NFSe XML to private Neon Object Storage...");
  const xmlBody = `<Nfse><Numero>${suffix}</Numero><ValorServicos>25000.00</ValorServicos></Nfse>`;
  const goodForm = new FormData();
  goodForm.append(
    "file",
    new Blob([xmlBody], { type: "application/xml" }),
    `nfse-${suffix}.xml`
  );
  goodForm.append("docType", "INVOICE");
  goodForm.append("solicitationId", solicitationId);
  const goodUp = await doctorClient.req("/api/documents/upload", {
    method: "POST",
    body: goodForm,
  });
  assert.strictEqual(goodUp.status, 200, `Upload failed: ${JSON.stringify(goodUp.json)}`);
  const uploadedDoc = goodUp.json.document as {
    id: string;
    extractedSuggestions: { suggestedInvoiceNumber?: string };
  };
  assert.strictEqual(uploadedDoc.extractedSuggestions.suggestedInvoiceNumber, suffix);

  // 6. Unauthorized access to private document & tracking MUST be blocked
  console.log("6. Testing unauthorized access protection...");
  const unauthDoc = await anonClient.req(`/api/documents/${uploadedDoc.id}/download`);
  assert.strictEqual(unauthDoc.status, 401);
  const unauthTrack = await anonClient.req("/api/tracking");
  assert.strictEqual(unauthTrack.status, 401);

  // 7. Submit solicitation (Step 3)
  console.log("7. Submitting solicitation...");
  const sub = await doctorClient.req("/api/solicitations/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      solicitationId,
      personType: "PF",
      servicesAlreadyPerformed: true,
      acceptedTermsPrivacy: true,
      marketingOptIn: false,
      documentIds: [uploadedDoc.id],
      receivables: [
        {
          description: `Plantões UTI — Lote ${suffix}`,
          invoiceNumber: suffix,
          dueDate,
          nominalCents: 2_500_000,
        },
      ],
    }),
  });
  assert.strictEqual(sub.status, 200, `Submit failed: ${JSON.stringify(sub.json)}`);
  const protocol = String(sub.json.protocol);
  const trackingToken = String(sub.json.trackingToken);
  assert.ok(protocol.startsWith("AVL-"));

  // 8. Duplicate receivable prevention
  console.log("8. Testing duplicate receivable prevention...");
  const dup = await doctorClient.req("/api/solicitations/submit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      personType: "PF",
      servicesAlreadyPerformed: true,
      acceptedTermsPrivacy: true,
      payerNameInput: "Hospital Novo Não Cadastrado Ltda",
      receivables: [
        {
          description: `Duplicado ${suffix}`,
          invoiceNumber: suffix,
          dueDate,
          nominalCents: 2_500_000,
        },
      ],
    }),
  });
  assert.strictEqual(dup.status, 409, `Duplicate should return 409, got ${dup.status}`);

  // 9. Admin login + MFA enforcement test
  console.log("9. Admin login & mandatory MFA enforcement...");
  const a1Login = await admin1.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "admin@avellari.com.br",
      password: "Avellari@Admin2026",
    }),
  });
  assert.strictEqual(a1Login.status, 200);
  assert.strictEqual(a1Login.json.requiresMfa, true);

  // Access before MFA MUST fail 403
  const preMfa = await admin1.req("/api/admin/overview");
  assert.strictEqual(preMfa.status, 403);

  // Verify TOTP MFA
  const mfaOk = await admin1.req("/api/auth/mfa", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: generateTotpCode(DEV_ADMIN_TOTP_SECRET) }),
  });
  assert.strictEqual(mfaOk.status, 200);

  // 10. Admin inspects, validates document & receivable, and exercises Dual-Control Approval
  console.log("10. Admin validates receivables & dual-control approval (2 distinct admins)...");
  const detailRes = await admin1.req(`/api/admin/solicitations/${solicitationId}`);
  assert.strictEqual(detailRes.status, 200);
  const recList = detailRes.json.receivables as Array<{ id: string }>;
  const partnerList = detailRes.json.partners as Array<{ id: string }>;
  assert.ok(recList.length === 1 && partnerList.length >= 1);

  await admin1.req(`/api/admin/solicitations/${solicitationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "VALIDATE_DOCUMENT",
      documentId: uploadedDoc.id,
      validationStatus: "VALID",
    }),
  });

  await admin1.req(`/api/admin/solicitations/${solicitationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "VALIDATE_RECEIVABLE",
      receivableId: recList[0].id,
      payerConfirmed: true,
    }),
  });

  // First approval by Admin 1 (amount R$ 25.000 >= R$ 20.000 requires dual approval!)
  const firstApp = await admin1.req(`/api/admin/solicitations/${solicitationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "APPROVE",
      financialPartnerId: partnerList[0].id,
    }),
  });
  assert.strictEqual(firstApp.status, 200);
  assert.strictEqual(firstApp.json.awaitingSecondApproval, true);

  // Same admin attempting second approval MUST be blocked (403)!
  const sameAdminApp = await admin1.req(`/api/admin/solicitations/${solicitationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "APPROVE",
      financialPartnerId: partnerList[0].id,
    }),
  });
  assert.strictEqual(sameAdminApp.status, 403);

  // Second distinct admin (credito@avellari.com.br) completes dual approval!
  await admin2.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "credito@avellari.com.br",
      password: "Avellari@Credito2026",
    }),
  });
  await admin2.req("/api/auth/mfa", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code: generateTotpCode(DEV_ADMIN_TOTP_SECRET) }),
  });
  const secondApp = await admin2.req(`/api/admin/solicitations/${solicitationId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "APPROVE",
      financialPartnerId: partnerList[0].id,
    }),
  });
  assert.strictEqual(secondApp.status, 200);
  assert.strictEqual(secondApp.json.status, "APPROVED");

  // 11. Publish Definitive Offer
  console.log("11. Publishing Definitive Offer...");
  const pubOffer = await admin1.req(
    `/api/admin/solicitations/${solicitationId}/offer`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        financialPartnerId: partnerList[0].id,
        validityHours: 48,
      }),
    }
  );
  assert.strictEqual(pubOffer.status, 200);
  const offerObj = pubOffer.json.offer as { id: string; netCents: number; monthlyRateBps: number };
  const originalOfferNet = offerObj.netCents;

  // 12. Rate change immutability test (publishing new pricing version must NOT alter existing offer!)
  console.log("12. Testing pricing version immutability...");
  const newVer = await admin1.req("/api/admin/pricing", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "CREATE_VERSION",
      name: `Tabela E2E ${suffix}`,
      minAmountCents: 50_000,
      maxAmountCents: 50_000_000,
      minTermDays: 5,
      maxTermDays: 120,
      minMonthlyRateBps: 150,
      maxMonthlyRateBps: 490,
      termRatesJson: [
        { maxDays: 15, monthlyRateBps: 290 },
        { maxDays: 30, monthlyRateBps: 310 },
        { maxDays: 45, monthlyRateBps: 320 },
        { maxDays: 60, monthlyRateBps: 330 },
        { maxDays: 90, monthlyRateBps: 350 },
      ],
      avellariCommissionBps: 75,
      fundingCostBps: 160,
      iofFixedBps: 38,
      iofDailyMicros: 82,
      operationalFeeCents: 0,
      defaultDoctorLimitCents: 15_000_000,
      defaultPayerLimitCents: 200_000_000,
    }),
  });
  assert.strictEqual(newVer.status, 200);
  const recheckOffer = (
    await db.select().from(offers).where(eq(offers.id, offerObj.id)).limit(1)
  )[0];
  assert.strictEqual(
    recheckOffer.netCents,
    originalOfferNet,
    "Existing offer net value MUST remain immutable after pricing update!"
  );

  // Restore v1 as active after test so baseline rates stay clean
  await db
    .update(pricingRuleVersions)
    .set({ isActive: false });
  await db
    .update(pricingRuleVersions)
    .set({ isActive: true })
    .where(eq(pricingRuleVersions.versionNumber, 1));

  // 13. Doctor tracks via secure token, tests bank ownership mismatch, then signs offer
  console.log("13. Doctor verifies secure tracking, bank ownership check & signs offer...");
  const tracked = await doctorClient.req(
    `/api/tracking?token=${encodeURIComponent(trackingToken)}`
  );
  assert.strictEqual(tracked.status, 200);

  // Wrong CPF holder -> 422
  const badBank = await doctorClient.req(`/api/offers/${offerObj.id}/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bankName: "Banco Teste",
      branch: "0001",
      accountNumber: "12345-6",
      accountType: "CHECKING",
      holderName: "Terceiro",
      holderDocument: "52998224725",
      signaturePhrase: "Dr Carlos",
      acceptedContractTerms: true,
      confirmOwnershipMatch: true,
    }),
  });
  assert.strictEqual(badBank.status, 422);

  // Matching CPF -> succeeds!
  const accepted = await doctorClient.req(`/api/offers/${offerObj.id}/accept`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bankName: "BTG Pactual",
      branch: "0001",
      accountNumber: "98765-4",
      accountType: "CHECKING",
      pixKey: doctorCpf,
      holderName: `Dr. Carlos E2E ${suffix}`,
      holderDocument: doctorCpf,
      signaturePhrase: `Dr. Carlos E2E ${suffix}`,
      acceptedContractTerms: true,
      confirmOwnershipMatch: true,
    }),
  });
  assert.strictEqual(accepted.status, 200, `Accept failed: ${JSON.stringify(accepted.json)}`);
  const disbursementId = String(accepted.json.disbursementId);

  // 14. Webhook invalid signature rejection test
  console.log("14. Testing invalid webhook signature rejection...");
  const badWh = await anonClient.req("/api/webhooks/baas", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-avellari-signature": "invalid-signature",
    },
    body: JSON.stringify({ eventId: `bad-${suffix}`, eventType: "DISBURSEMENT_CONFIRMED" }),
  });
  assert.strictEqual(badWh.status, 401);

  // 15. Treasury confirms disbursement & reconciles settlement + verifies balanced immutable ledger
  console.log("15. Confirming disbursement, reconciling settlement & verifying double-entry ledger...");
  const disbConfirm = await admin1.req("/api/admin/treasury", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "CONFIRM_DISBURSEMENT",
      disbursementId,
      externalReference: `E2E-PIX-${suffix}`,
      sourceType: "MANUAL_BANK_RECEIPT",
    }),
  });
  assert.strictEqual(disbConfirm.status, 200);

  const treasAfter = await admin1.req("/api/admin/treasury");
  const settList = treasAfter.json.settlements as Array<{ id: string; contractNumber: string; expectedCents: number }>;
  const targetSett = settList.find(
    (s) => s.contractNumber === (accepted.json.contract as { contractNumber: string }).contractNumber
  );
  assert.ok(targetSett, "Settlement schedule should exist for signed contract");

  const settRes = await admin1.req("/api/admin/treasury", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "RECONCILE_SETTLEMENT",
      settlementId: targetSett.id,
      receivedCents: targetSett.expectedCents,
      reconciliationReference: `LIQ-${suffix}`,
    }),
  });
  assert.strictEqual(settRes.status, 200);
  assert.strictEqual(settRes.json.fullySettled, true);

  // Verify ledger balance & DB immutability trigger!
  const tbRes = await admin1.req("/api/admin/treasury");
  const tb = tbRes.json.trialBalance as Array<{ totalDebitCents: number; totalCreditCents: number }>;
  const sumDebits = tb.reduce((s, r) => s + r.totalDebitCents, 0);
  const sumCredits = tb.reduce((s, r) => s + r.totalCreditCents, 0);
  assert.strictEqual(sumDebits, sumCredits, "Double-entry ledger MUST balance!");
  assert.ok(sumDebits > 0);

  let immutabilityTriggered = false;
  try {
    await db.delete(ledgerEntries);
  } catch {
    immutabilityTriggered = true;
  }
  assert.strictEqual(immutabilityTriggered, true, "Ledger immutability trigger MUST block DELETE!");

  // 16. Multi-tenant Company Portal isolation & doctor pre-validated receivable visibility
  console.log("16. Testing Company Portal multi-tenant isolation & auto-visibility in Doctor Portal...");
  await company1.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "gestao@santachiara.com.br",
      password: "Empresa@2026",
    }),
  });
  await company2.req("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "gestao@clinicapinheiros.com.br",
      password: "Empresa@2026",
    }),
  });

  const c1Link = await company1.req("/api/company/doctors", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: `Dr. Carlos E2E ${suffix}`,
      email: doctorEmail,
      cpf: doctorCpf,
      crmNumber: `9${suffix}`,
      crmUf: "SP",
      whatsapp: "11988887777",
      specialty: "Terapia Intensiva",
    }),
  });
  assert.strictEqual(c1Link.status, 200);
  const linkedDocId = String(c1Link.json.doctorId);

  const c1Rec = await company1.req("/api/company/receivables", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      doctorId: linkedDocId,
      description: `Plantão Confirmado Santa Chiara ${suffix}`,
      invoiceNumber: `SC-${suffix}`,
      dueDate: addDaysISO(30),
      nominalCents: 420_000,
      confirmImmediately: true,
    }),
  });
  assert.strictEqual(c1Rec.status, 200);
  const c1RecId = (c1Rec.json.receivable as { id: string }).id;

  // Company 2 MUST NOT see Company 1's receivable
  const c2Overview = await company2.req("/api/company/overview");
  const c2Recs = c2Overview.json.receivables as Array<{ id: string }>;
  assert.ok(!c2Recs.some((r) => r.id === c1RecId), "Tenant isolation violated!");

  // Linked Doctor MUST see the validated receivable ready for anticipation in Doctor Portal
  const docDash = await doctorClient.req("/api/doctor/dashboard");
  assert.strictEqual(docDash.status, 200);
  const avail = docDash.json.availableReceivables as Array<{ id: string }>;
  assert.ok(
    avail.some((r) => r.id === c1RecId),
    "Doctor should automatically see company-confirmed receivable!"
  );

  console.log("=== ALL 16 ACCEPTANCE SCENARIOS PASSED 100%! ===");
}

runAcceptance()
  .catch((err) => {
    console.error("E2E ACCEPTANCE FAILED:", err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
