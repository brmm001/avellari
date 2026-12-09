import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  attributionEvents,
  competitorProfiles,
  editorialArticles,
  externalAuthorityMentions,
  geoObservations,
  geoPrompts,
  indexnowSubmissions,
  researchStudies,
  seoAuditRuns,
  simulations,
  solicitations,
  urlRedirects,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import {
  detectOrphanUrls,
  getAllStaticPublicUrls,
} from "@/lib/content-registry";
import {
  isPrivatePath,
  isProductionIndexable,
  SITE_URL,
} from "@/lib/entity";
import { getIndexNowKey, submitToIndexNow } from "@/lib/indexnow";
import { INSIGHTS_ARTICLES } from "@/lib/insights-data";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const staticUrls = getAllStaticPublicUrls();
  const orphanUrls = detectOrphanUrls(staticUrls);

  const [
    articles,
    redirects,
    indexNowLogs,
    prompts,
    observations,
    competitors,
    studies,
    auditHistory,
    authorityMentions,
    channelStats,
    aiReferrerStats,
    topLandingPages,
    funnelCounts,
  ] = await Promise.all([
    db
      .select()
      .from(editorialArticles)
      .orderBy(desc(editorialArticles.updatedAt))
      .limit(100),
    db.select().from(urlRedirects).orderBy(desc(urlRedirects.createdAt)),
    db
      .select()
      .from(indexnowSubmissions)
      .orderBy(desc(indexnowSubmissions.createdAt))
      .limit(40),
    db.select().from(geoPrompts).orderBy(geoPrompts.category, geoPrompts.promptText),
    db
      .select()
      .from(geoObservations)
      .orderBy(desc(geoObservations.observedAt))
      .limit(120),
    db.select().from(competitorProfiles).orderBy(competitorProfiles.name),
    db.select().from(researchStudies).orderBy(desc(researchStudies.createdAt)),
    db
      .select()
      .from(seoAuditRuns)
      .orderBy(desc(seoAuditRuns.createdAt))
      .limit(20),
    db
      .select()
      .from(externalAuthorityMentions)
      .orderBy(desc(externalAuthorityMentions.createdAt))
      .limit(50),
    db.execute<{
      channel: string;
      sessions: string;
      events: string;
    }>(sql`
      SELECT
        acquisition_channel AS channel,
        COUNT(DISTINCT session_key)::bigint AS sessions,
        COUNT(*)::bigint AS events
      FROM attribution_events
      GROUP BY acquisition_channel
      ORDER BY sessions DESC
    `),
    db.execute<{ ai_referrer: string; sessions: string }>(sql`
      SELECT
        ai_referrer,
        COUNT(DISTINCT session_key)::bigint AS sessions
      FROM attribution_events
      WHERE ai_referrer IS NOT NULL
      GROUP BY ai_referrer
      ORDER BY sessions DESC
    `),
    db.execute<{ landing_path: string; sessions: string }>(sql`
      SELECT
        landing_path,
        COUNT(DISTINCT session_key)::bigint AS sessions
      FROM attribution_events
      WHERE event_name = 'page_view'
      GROUP BY landing_path
      ORDER BY sessions DESC
      LIMIT 15
    `),
    Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(simulations),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(solicitations)
        .where(sql`${solicitations.status} != 'DRAFT'`),
      db
        .select({
          count: sql<number>`count(*)::int`,
          netCents: sql<number>`COALESCE(SUM(${solicitations.estimatedNetCents}), 0)::bigint`,
        })
        .from(solicitations)
        .where(sql`${solicitations.status} IN ('AWAITING_PAYMENT', 'PAID', 'SETTLED')`),
    ]),
  ]);

  // Compute GEO visibility metrics strictly from real logged observations
  const totalObs = observations.length;
  const mentionedObs = observations.filter((o) => o.avellariMentioned).length;
  const citedObs = observations.filter((o) => o.avellariCitedWithUrl).length;

  const externalIntegrations = [
    {
      name: "Google Search Console API",
      configured: Boolean(
        process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY &&
          process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
      ),
      statusLabel:
        process.env.GOOGLE_SEARCH_CONSOLE_PROPERTY &&
        process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL
          ? "Configurada"
          : "Integração pendente",
    },
    {
      name: "Bing Webmaster / IndexNow",
      configured: Boolean(getIndexNowKey()),
      statusLabel: getIndexNowKey() ? "Ativa" : "Integração pendente",
    },
    {
      name: "Google Analytics 4 (GA4)",
      configured: Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
      statusLabel: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
        ? "Configurada (LGPD)"
        : "Integração pendente",
    },
    {
      name: "Google Tag Manager (GTM)",
      configured: Boolean(process.env.NEXT_PUBLIC_GTM_ID),
      statusLabel: process.env.NEXT_PUBLIC_GTM_ID
        ? "Configurada (LGPD)"
        : "Integração pendente",
    },
    {
      name: "PageSpeed Insights API",
      configured: Boolean(process.env.PAGESPEED_API_KEY),
      statusLabel: process.env.PAGESPEED_API_KEY
        ? "Configurada"
        : "Integração pendente",
    },
    {
      name: "Auditoria Agendada (CRON_SECRET)",
      configured: Boolean(process.env.CRON_SECRET),
      statusLabel: process.env.CRON_SECRET
        ? "Protegida (pronta para cron)"
        : "Integração pendente",
    },
  ];

  // Cluster coverage summary
  const clusterNames = [
    { key: "antecipacao-medica", label: "Cluster 1 — Antecipação médica", targetCount: 8 },
    { key: "pagamentos-atrasados", label: "Cluster 2 — Pagamentos atrasados", targetCount: 6 },
    { key: "medico-pj", label: "Cluster 3 — Médico PJ", targetCount: 7 },
    { key: "carreira-remuneracao", label: "Cluster 4 — Carreira e remuneração", targetCount: 6 },
    { key: "empresas-medicas", label: "Cluster 5 — Empresas médicas", targetCount: 6 },
  ];

  const clusterCoverage = clusterNames.map((cl) => {
    const staticCount = INSIGHTS_ARTICLES.filter((a) => a.cluster === cl.key).length;
    const cmsCount = articles.filter(
      (a) => a.clusterKey === cl.key && a.status === "PUBLISHED"
    ).length;
    return {
      ...cl,
      publishedCount: staticCount + cmsCount,
    };
  });

  return NextResponse.json({
    environment: {
      siteUrl: SITE_URL,
      productionIndexable: isProductionIndexable(),
      indexNowConfigured: Boolean(getIndexNowKey()),
    },
    overview: {
      externalIntegrations,
      funnel: {
        simulations: funnelCounts[0][0]?.count ?? 0,
        solicitations: funnelCounts[1][0]?.count ?? 0,
        contractedCount: funnelCounts[2][0]?.count ?? 0,
        contractedNetCents: Number(funnelCounts[2][0]?.netCents ?? 0),
      },
      channelStats: channelStats.rows.map((r) => ({
        channel: r.channel,
        sessions: Number(r.sessions),
        events: Number(r.events),
      })),
      aiReferrerStats: aiReferrerStats.rows.map((r) => ({
        aiReferrer: r.ai_referrer,
        sessions: Number(r.sessions),
      })),
      topLandingPages: topLandingPages.rows.map((r) => ({
        path: r.landing_path,
        sessions: Number(r.sessions),
      })),
    },
    indexation: {
      publicUrlsCount: staticUrls.length + articles.filter((a) => a.status === "PUBLISHED").length,
      staticPublicUrls: staticUrls,
      orphanUrls,
      privateLeakCount: staticUrls.filter((u) => isPrivatePath(u.path)).length,
      redirects,
      indexNowLogs,
    },
    technical: {
      auditHistory,
      orphanCount: orphanUrls.length,
      duplicateTitleCount:
        staticUrls.length - new Set(staticUrls.map((u) => u.title)).size,
    },
    geo: {
      prompts,
      observations,
      summary: {
        promptsCount: prompts.length,
        observationsCount: totalObs,
        mentionRatePct: totalObs > 0 ? Math.round((mentionedObs / totalObs) * 100) : null,
        citationRatePct: totalObs > 0 ? Math.round((citedObs / totalObs) * 100) : null,
      },
    },
    editorial: {
      articles,
      staticInsightsCount: INSIGHTS_ARTICLES.length,
      clusterCoverage,
      studies,
    },
    competitors,
    authorityMentions,
  });
}

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SUBMIT_INDEXNOW"),
    urls: z.array(z.string().min(1)).min(1).max(100),
    forceResubmit: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("CREATE_ARTICLE"),
    slug: z.string().min(3).max(120).regex(/^[a-z0-9-]+$/),
    title: z.string().min(6).max(180),
    summary: z.string().min(15).max(400),
    category: z.string().min(3).max(80),
    clusterKey: z.string().min(2).max(60),
    contentMarkdown: z.string().min(50),
    metaTitle: z.string().max(90).optional(),
    metaDescription: z.string().max(200).optional(),
    authorName: z.string().min(3).max(120).default("Equipe Editorial Avellari"),
    reviewerName: z.string().max(120).optional().nullable(),
  }),
  z.object({
    action: z.literal("CHANGE_ARTICLE_STATUS"),
    articleId: z.string().uuid(),
    status: z.enum([
      "RESEARCH",
      "DRAFT",
      "FACT_CHECK",
      "SPECIALIST_REVIEW",
      "APPROVED",
      "PUBLISHED",
      "ARCHIVED",
    ]),
    reviewerName: z.string().max(120).optional().nullable(),
  }),
  z.object({
    action: z.literal("ADD_GEO_OBSERVATION"),
    promptId: z.string().uuid(),
    platform: z.enum([
      "CHATGPT_SEARCH",
      "GOOGLE_AI_OVERVIEWS",
      "GOOGLE_AI_MODE",
      "COPILOT",
      "PERPLEXITY",
      "CLAUDE",
      "GEMINI",
    ]),
    modelName: z.string().max(80).optional().nullable(),
    avellariMentioned: z.boolean(),
    avellariCitedWithUrl: z.boolean(),
    citedUrl: z.string().max(300).optional().nullable(),
    competitorsMentioned: z.array(z.string()).default([]),
    sources: z.array(z.string()).default([]),
    notes: z.string().max(600).optional().nullable(),
  }),
  z.object({
    action: z.literal("ADD_GEO_PROMPT"),
    promptText: z.string().min(8).max(240),
    category: z.string().min(2).max(80),
    intentType: z.enum(["COMMERCIAL", "INFORMATIONAL", "COMPARATIVE", "NAVIGATIONAL"]),
    targetUrl: z.string().min(1).max(200),
  }),
  z.object({
    action: z.literal("CREATE_REDIRECT"),
    sourcePath: z.string().startsWith("/").max(200),
    destinationPath: z.string().startsWith("/").max(200),
    statusCode: z.union([z.literal(301), z.literal(308)]).default(308),
    notes: z.string().max(300).optional(),
  }),
  z.object({
    action: z.literal("ADD_AUTHORITY_MENTION"),
    sourceName: z.string().min(2).max(160),
    sourceCategory: z.enum([
      "MEDICAL_ACCOUNTING",
      "HOSPITAL",
      "ASSOCIATION",
      "PRESS",
      "PORTAL",
      "UNIVERSITY",
      "PODCAST",
      "SOCIAL",
    ]),
    url: z.string().max(300).optional().nullable(),
    isSponsored: z.boolean().default(false),
    notes: z.string().max(400).optional().nullable(),
  }),
  z.object({
    action: z.literal("RUN_TECHNICAL_AUDIT"),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireAdminSession({
    allowedRoles: ["ADMIN", "COMMERCIAL", "COMPLIANCE"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const body = await request.json();
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados inválidos." },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (d.action === "SUBMIT_INDEXNOW") {
    const res = await submitToIndexNow({
      urls: d.urls,
      triggeredBy: auth.session.user.id,
      forceResubmit: d.forceResubmit,
    });
    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "INDEXNOW",
      entityId: res.submissionId || "skipped",
      action: "INDEXNOW_TRIGGERED",
      after: { status: res.status, count: d.urls.length },
    });
    return NextResponse.json(res);
  }

  if (d.action === "CREATE_ARTICLE") {
    const [created] = await db
      .insert(editorialArticles)
      .values({
        slug: d.slug,
        title: d.title.trim(),
        summary: d.summary.trim(),
        category: d.category.trim(),
        clusterKey: d.clusterKey.trim(),
        contentMarkdown: d.contentMarkdown.trim(),
        metaTitle: d.metaTitle?.trim() || null,
        metaDescription: d.metaDescription?.trim() || null,
        authorName: d.authorName.trim(),
        reviewerName: d.reviewerName?.trim() || null,
        status: "DRAFT",
        createdBy: auth.session.user.id,
      })
      .returning();

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "EDITORIAL_ARTICLE",
      entityId: created.id,
      action: "ARTICLE_CREATED",
      after: { slug: created.slug, status: created.status },
    });
    return NextResponse.json({ article: created });
  }

  if (d.action === "CHANGE_ARTICLE_STATUS") {
    const now = new Date();
    const [updated] = await db
      .update(editorialArticles)
      .set({
        status: d.status,
        ...(d.reviewerName ? { reviewerName: d.reviewerName.trim() } : {}),
        ...(d.status === "PUBLISHED" ? { publishedAt: now, reviewedAt: now } : {}),
        ...(d.status === "APPROVED" ? { reviewedAt: now } : {}),
        updatedAt: now,
      })
      .where(eq(editorialArticles.id, d.articleId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Artigo não encontrado." }, { status: 404 });
    }

    // Automatically notify IndexNow when a public article is published
    let indexNowResult = null;
    if (d.status === "PUBLISHED") {
      indexNowResult = await submitToIndexNow({
        urls: [`/insights/${updated.slug}`, "/insights"],
        triggeredBy: auth.session.user.id,
      });
    }

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "EDITORIAL_ARTICLE",
      entityId: updated.id,
      action: `ARTICLE_${d.status}`,
      after: { slug: updated.slug },
    });

    return NextResponse.json({ article: updated, indexNowResult });
  }

  if (d.action === "ADD_GEO_OBSERVATION") {
    const [created] = await db
      .insert(geoObservations)
      .values({
        promptId: d.promptId,
        platform: d.platform,
        modelName: d.modelName?.trim() || null,
        avellariMentioned: d.avellariMentioned,
        avellariCitedWithUrl: d.avellariCitedWithUrl,
        citedUrl: d.citedUrl?.trim() || null,
        competitorsMentionedJson: d.competitorsMentioned,
        sourcesJson: d.sources,
        collectionMode: "MANUAL",
        notes: d.notes?.trim() || null,
        recordedBy: auth.session.user.id,
      })
      .returning();

    return NextResponse.json({ observation: created });
  }

  if (d.action === "ADD_GEO_PROMPT") {
    const [created] = await db
      .insert(geoPrompts)
      .values({
        promptText: d.promptText.trim(),
        category: d.category.trim(),
        intentType: d.intentType,
        targetUrl: d.targetUrl.trim(),
      })
      .returning();
    return NextResponse.json({ prompt: created });
  }

  if (d.action === "CREATE_REDIRECT") {
    const [created] = await db
      .insert(urlRedirects)
      .values({
        sourcePath: d.sourcePath.trim(),
        destinationPath: d.destinationPath.trim(),
        statusCode: d.statusCode,
        notes: d.notes?.trim() || null,
        createdBy: auth.session.user.id,
      })
      .returning();
    return NextResponse.json({ redirect: created });
  }

  if (d.action === "ADD_AUTHORITY_MENTION") {
    const [created] = await db
      .insert(externalAuthorityMentions)
      .values({
        sourceName: d.sourceName.trim(),
        sourceCategory: d.sourceCategory,
        url: d.url?.trim() || null,
        isSponsored: d.isSponsored,
        notes: d.notes?.trim() || null,
      })
      .returning();
    return NextResponse.json({ mention: created });
  }

  if (d.action === "RUN_TECHNICAL_AUDIT") {
    const urls = getAllStaticPublicUrls();
    const orphans = detectOrphanUrls(urls);
    const privateLeaks = urls.filter((u) => isPrivatePath(u.path));
    const dupTitles = urls.length - new Set(urls.map((u) => u.title)).size;
    const issuesCount = orphans.length + privateLeaks.length + dupTitles;

    const [run] = await db
      .insert(seoAuditRuns)
      .values({
        cadence: "MANUAL",
        status: issuesCount === 0 ? "OK" : "WARNING",
        issuesCount,
        summaryJson: {
          checkedPublicUrls: urls.length,
          orphansCount: orphans.length,
          privateLeaksCount: privateLeaks.length,
          duplicateTitlesCount: dupTitles,
          productionIndexable: isProductionIndexable(),
          indexNowReady: Boolean(getIndexNowKey()),
        },
      })
      .returning();

    return NextResponse.json({ auditRun: run });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
