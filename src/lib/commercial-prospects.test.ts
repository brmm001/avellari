import { describe, expect, it } from "vitest";
import { prospectSchema, scoreProspect, partnershipDraft } from "./commercial-prospects";
const base = {company:"Empresa teste",website:"https://www.example.com/",sourceUrl:"https://example.com/contato",category:"ESCALAS",region:"Curitiba/PR"};
describe("commercial prospects", () => {
 it("normalizes domain for deduplication",()=>expect(prospectSchema.parse(base).website).toBe("example.com"));
 it("rejects non-http sources",()=>expect(prospectSchema.safeParse({...base,sourceUrl:"ftp://example.com"}).success).toBe(false));
 it("requires evidence for estimates",()=>expect(prospectSchema.safeParse({...base,doctorsEstimate:100}).success).toBe(false));
 it("scores higher for verified scale and payment delays",()=>{
  const small=prospectSchema.parse(base);
  const large=prospectSchema.parse({...base,doctorsEstimate:200,paymentDays:45,email:"contato@example.com",evidence:"Exemplo de fonte para teste"});
  expect(scoreProspect(large)).toBe(100);
  expect(scoreProspect(large)).toBeGreaterThan(scoreProspect(small));
 });
 it("draft includes opt-out and avoids financial promises",()=>{
  expect(partnershipDraft("Empresa teste")).toContain("não voltaremos a contatar");
  expect(partnershipDraft("Empresa teste")).not.toContain("garantido");
 });
});
