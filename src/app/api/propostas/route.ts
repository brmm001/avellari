import { and, eq, gt, sql } from "drizzle-orm";
import { db } from "@/db";
import { crmLeads } from "@/db/schema";
import { checkRateLimit, getRequestMetadata } from "@/lib/audit";
import { PROPOSAL_STAGE, proposalContactSchema } from "@/lib/proposal-contact";

export async function POST(req: Request) {
  const reply = (status: number) => Response.json({ ok: status === 200 }, { status });
  if (!req.headers.get("content-type")?.startsWith("application/json")) return reply(415);
  if (req.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  try {
    const meta = await getRequestMetadata();
    const limit = await checkRateLimit({ key: "proposal:" + meta.ipAddress, limit: 8, windowSeconds: 600 });
    if (!limit.allowed) return reply(429);
    const body = await req.text();
    if (body.length > 1600) return reply(413);
    const parsed = proposalContactSchema.safeParse(JSON.parse(body));
    if (!parsed.success) return reply(400);
    const data = parsed.data;
    const created = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('proposal:' || ${data.whatsapp}))`);
      const [prior] = await tx.select({ id: crmLeads.id }).from(crmLeads).where(and(
        eq(crmLeads.stage, PROPOSAL_STAGE),
        eq(crmLeads.whatsapp, data.whatsapp),
        gt(crmLeads.createdAt, new Date(Date.now() - 86_400_000)),
      )).limit(1);
      if (prior) return false;
      await tx.insert(crmLeads).values({
        fullName: data.fullName,
        whatsapp: data.whatsapp,
        stage: PROPOSAL_STAGE,
        sourceChannel: PROPOSAL_STAGE,
        utmSource: data.utmSource ?? null,
        utmMedium: data.utmMedium ?? null,
        utmCampaign: data.utmCampaign ?? null,
        notes: "A pessoa solicitou contato da Avellari por WhatsApp sobre uma proposta.",
      });
      return true;
    });
    return Response.json({ ok: true, created });
  } catch (error) {
    return reply(error instanceof SyntaxError ? 400 : 503);
  }
}
