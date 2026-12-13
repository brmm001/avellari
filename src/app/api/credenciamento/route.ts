import { z } from "zod";
import { and, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { crmLeads } from "@/db/schema";
import { checkRateLimit, getRequestMetadata } from "@/lib/audit";

const name = z.string().trim().min(2).max(100).regex(/\p{L}/u);
const tag = z.string().max(100).optional();
const schema = z.object({
  empresa: name, responsavel: name,
  whatsapp: z.string().max(24).regex(/^[+ ()0-9-]+$/)
    .transform(v => v.replace(/\D/g, "").replace(/^55(?=\d{11}$)/,""))
    .pipe(z.string().regex(/^[1-9]\d9\d{8}$/)),
  equipe: z.enum(["", "1–20", "21–50", "51–100", "101–300", "301+"]),
  consent: z.literal(true), utm_source: tag, utm_campaign: tag, utm_medium: tag
});

export async function POST(req: Request) {
  const reply = (status: number) => Response.json({ok:status === 200},{status});
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  if (req.headers.get("sec-fetch-site")==="cross-site") return reply(403);
  try {
    const meta = await getRequestMetadata();
    const limit = await checkRateLimit({key:"institution:"+meta.ipAddress,limit:10,windowSeconds:600});
    if (!limit.allowed) return reply(429);
    const body = await req.text();
    if (body.length>3000) return reply(413);
    const parsed = schema.safeParse(JSON.parse(body));
    if (!parsed.success) return reply(400);
    const d = parsed.data;
    const fullName = d.empresa+" · "+d.responsavel;
    await db.transaction(async tx=>{
      const [prior] = await tx.select({id:crmLeads.id}).from(crmLeads).where(and(
        eq(crmLeads.sourceChannel,"INSTITUTION"), eq(crmLeads.whatsapp,d.whatsapp),
        eq(crmLeads.fullName,fullName), gt(crmLeads.createdAt,new Date(Date.now()-86400000))
      )).limit(1);
      if (!prior) await tx.insert(crmLeads).values({
        fullName, whatsapp:d.whatsapp, stage:"INSTITUTION", sourceChannel:"INSTITUTION",
        utmSource:d.utm_source||null, utmCampaign:d.utm_campaign||null, utmMedium:d.utm_medium||null,
        notes:"Contato comercial por WhatsApp solicitado. Médicos: "+(d.equipe||"não informado")
      });
    });
    return reply(200);
  } catch (e) { return reply(e instanceof SyntaxError ? 400 : 503); }
}
