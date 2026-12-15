import { z } from "zod";

const tag = z.string().trim().max(100).regex(/^[a-zA-Z0-9_.~ -]+$/).optional();

export const proposalContactSchema = z.object({
  fullName: z.string().trim().min(2).max(100).regex(/^\p{L}[\p{L}\p{M} .'’-]+$/u),
  whatsapp: z.string().max(24).regex(/^[+ ()0-9-]+$/)
    .transform((value) => value.replace(/\D/g, "").replace(/^55(?=\d{11}$)/, ""))
    .pipe(z.string().regex(/^[1-9]\d9\d{8}$/)),
  consent: z.literal(true),
  utmSource: tag,
  utmMedium: tag,
  utmCampaign: tag,
});

export const PROPOSAL_STAGE = "PROPOSAL_REQUESTED";
