import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { attributionEvents } from "@/db/schema";
import {
  ALLOWED_PUBLIC_EVENTS,
  classifyAcquisitionChannel,
  sanitizePathForAnalytics,
  sanitizeReferrerForAnalytics,
} from "@/lib/attribution";
import { isPrivatePath } from "@/lib/entity";
import { checkRateLimit, getRequestMetadata } from "@/lib/audit";

const eventSchema = z.object({
  sessionKey: z.string().min(6).max(80),
  eventName: z.enum(ALLOWED_PUBLIC_EVENTS),
  landingPath: z.string().min(1).max(200),
  referrer: z.string().max(400).nullable().optional(),
  googleAdsClick: z.boolean().optional(),
  utmSource: z.string().max(100).nullable().optional(),
  utmMedium: z.string().max(100).nullable().optional(),
  utmCampaign: z.string().max(100).nullable().optional(),
  utmContent: z.string().max(100).nullable().optional(),
  utmTerm: z.string().max(100).nullable().optional(),
});

/**
 * POST /api/attribution — LGPD-safe internal commercial attribution.
 * Strictly blocks private screens and never accepts or persists PII or financial amounts.
 */
export async function POST(request: Request) {
  try {
    const meta = await getRequestMetadata();
    const rl = await checkRateLimit({
      key: `attr:${meta.ipAddress}`,
      limit: 120,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = await request.json();
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const d = parsed.data;
    const cleanPath = sanitizePathForAnalytics(d.landingPath);
    if (isPrivatePath(cleanPath)) {
      return NextResponse.json({ ok: true, ignored: "private_route" });
    }

    const referrer = sanitizeReferrerForAnalytics(d.referrer);
    const { acquisitionChannel, aiReferrer } = classifyAcquisitionChannel({
      referrer,
      googleAdsClick: d.googleAdsClick,
      utmSource: d.utmSource,
      utmMedium: d.utmMedium,
    });

    // Resolve first-touch channel for this session
    let firstTouchChannel = acquisitionChannel;
    try {
      const prior = await db
        .select({ firstTouchChannel: attributionEvents.firstTouchChannel })
        .from(attributionEvents)
        .where(eq(attributionEvents.sessionKey, d.sessionKey))
        .limit(1);
      if (prior[0]?.firstTouchChannel) {
        firstTouchChannel = prior[0].firstTouchChannel;
      }
    } catch {
      // Ignore transient lookup error
    }

    await db.insert(attributionEvents).values({
      sessionKey: d.sessionKey,
      eventName: d.eventName,
      landingPath: cleanPath,
      referrer,
      acquisitionChannel,
      aiReferrer,
      utmSource: d.utmSource ?? null,
      utmMedium: d.utmMedium ?? null,
      utmCampaign: d.utmCampaign ?? null,
      utmContent: d.utmContent ?? null,
      utmTerm: d.utmTerm ?? null,
      firstTouchChannel,
      lastTouchChannel: acquisitionChannel,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
