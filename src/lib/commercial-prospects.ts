import { z } from "zod";

const httpUrl = z.string().trim().max(500).url().refine(s => /^https?:\/\//i.test(s), "Use uma URL HTTP(S).");
export const stages = ["NEW","QUALIFIED","CONTACTED","REPLIED","PARTNER","LOST","OPT_OUT"] as const;
export const prospectSchema = z.object({
  company: z.string().trim().min(2).max(160),
  website: httpUrl.transform(s => new URL(s).hostname.toLowerCase().replace(/^www\./,"")),
  sourceUrl: httpUrl,
  category: z.enum(["ESCALAS","CONTABILIDADE","COOPERATIVA","COMUNIDADE","PAGADOR","OUTRO"]),
  region: z.string().trim().min(2).max(100),
  email: z.string().trim().max(180).email().optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional(),
  doctorsEstimate: z.number().int().min(0).max(1000000).optional(),
  paymentDays: z.number().int().min(0).max(365).optional(),
  evidence: z.string().trim().max(1000).optional(),
}).superRefine((p, ctx) => {
  if ((p.doctorsEstimate !== undefined || p.paymentDays !== undefined) && !p.evidence) {
    ctx.addIssue({code: z.ZodIssueCode.custom, message:"Estimativas exigem evidência."});
  }
});
export type Prospect = z.infer<typeof prospectSchema>;
export function scoreProspect(p: Prospect) {
  const category = {ESCALAS:35,PAGADOR:35,COOPERATIVA:30,CONTABILIDADE:25,COMUNIDADE:25,OUTRO:5}[p.category];
  return category + (/curitiba|paran[aá]|\bpr\b/i.test(p.region)?20:0) +
    (p.doctorsEstimate === undefined ? 0 : p.doctorsEstimate >= 100 ? 25 : p.doctorsEstimate >= 20 ? 15 : 5) +
    (p.paymentDays === undefined ? 0 : p.paymentDays >= 30 ? 15 : 0) + (p.email ? 5 : 0);
}
export function partnershipDraft(company:string) {
  return "Olá, equipe "+company+"! Sou da Avellari. Gostaria de conversar com o responsável por parcerias para avaliar uma possível colaboração voltada a médicos que recebem por plantões e honorários. Podemos conversar? Se não houver interesse, basta avisar e não voltaremos a contatar.";
}
