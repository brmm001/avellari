import { beforeEach, describe, expect, it, vi } from "vitest";
import { proposalContactSchema } from "../src/lib/proposal-contact";

const m = vi.hoisted(() => ({
  checkRateLimit: vi.fn(),
  getRequestMetadata: vi.fn(),
  transaction: vi.fn(),
  execute: vi.fn(),
  limit: vi.fn(),
  values: vi.fn(),
}));

vi.mock("@/lib/audit", () => ({
  checkRateLimit: m.checkRateLimit,
  getRequestMetadata: m.getRequestMetadata,
}));
vi.mock("@/db", () => ({ db: { transaction: m.transaction } }));

import { POST } from "../src/app/api/propostas/route";

const fixture = { fullName: "Nome Fictício", whatsapp: "+55 (41) 99999-0000", consent: true, utmSource: "google" };
const req = (body: unknown, extraHeaders?: Record<string, string>) =>
  new Request("https://avellari.example/api/propostas", { method: "POST", headers: { "Content-Type": "application/json", ...extraHeaders }, body: JSON.stringify(body) });

beforeEach(() => {
  vi.resetAllMocks();
  m.getRequestMetadata.mockResolvedValue({ ipAddress: "192.0.2.1" });
  m.checkRateLimit.mockResolvedValue({ allowed: true });
  m.limit.mockResolvedValue([]);
  m.transaction.mockImplementation(async (fn) => fn({
    execute: m.execute,
    select: () => ({ from: () => ({ where: () => ({ limit: m.limit }) }) }),
    insert: () => ({ values: m.values }),
  }));
});

describe("contato para proposta", () => {
  it("normaliza celular brasileiro, aceita nome e exige contato autorizado", () => {
    expect(proposalContactSchema.parse(fixture).whatsapp).toBe("41999990000");
    expect(proposalContactSchema.safeParse({ ...fixture, consent: false }).success).toBe(false);
    expect(proposalContactSchema.safeParse({ ...fixture, whatsapp: "4133333333" }).success).toBe(false);
  });
  it("salva o contato na etapa própria e não inclui documentos ou valores", async () => {
    expect(await (await POST(req({ ...fixture, cpf: "fictício", amountCents: 500000 }))).json()).toEqual({ ok: true, created: true });
    expect(m.values.mock.calls[0][0]).toEqual({
      fullName: fixture.fullName, whatsapp: "41999990000", stage: "PROPOSAL_REQUESTED",
      sourceChannel: "PROPOSAL_REQUESTED", utmSource: "google", utmMedium: null, utmCampaign: null,
      notes: expect.any(String),
    });
  });
  it("não duplica contato recente", async () => {
    m.limit.mockResolvedValue([{ id: "prior" }]);
    expect(await (await POST(req(fixture))).json()).toEqual({ ok: true, created: false });
    expect(m.values).not.toHaveBeenCalled();
  });
  it("nega origem de outro site, excesso de envios e formulário sem autorização", async () => {
    expect((await POST(req(fixture, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    expect((await POST(req({ ...fixture, consent: false }))).status).toBe(400);
    m.checkRateLimit.mockResolvedValue({ allowed: false });
    expect((await POST(req(fixture))).status).toBe(429);
    expect(m.transaction).not.toHaveBeenCalled();
  });
  it("não exibe sucesso se a gravação falhar", async () => {
    m.transaction.mockRejectedValue(new Error("indisponível"));
    expect((await POST(req(fixture))).status).toBe(503);
  });
});
