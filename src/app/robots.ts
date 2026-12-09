import type { MetadataRoute } from "next";
import { isProductionIndexable, SITE_URL } from "@/lib/entity";

export const dynamic = "force-dynamic";

const PRIVATE_DISALLOW = [
  "/admin",
  "/admin/",
  "/medico",
  "/medico/",
  "/empresas",
  "/empresas/",
  "/acompanhar",
  "/login",
  "/api/",
];

/**
 * Production robots.txt separating:
 * - Official search & AI retrieval crawlers (allowed on public pages)
 * - AI model training crawlers (independently configurable via ALLOW_AI_TRAINING_CRAWLERS)
 * - Private/transactional paths (disallowed here AND strictly protected by server auth/RBAC)
 * - Preview/staging environments (entirely disallowed to prevent accidental indexation)
 */
export default function robots(): MetadataRoute.Robots {
  if (!isProductionIndexable()) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
    };
  }

  const allowTraining = process.env.ALLOW_AI_TRAINING_CRAWLERS === "true";

  const searchBots = [
    "Googlebot",
    "Bingbot",
    "OAI-SearchBot",
    "PerplexityBot",
    "Claude-SearchBot",
    "Applebot",
    "DuckDuckBot",
  ];

  const trainingBots = [
    "GPTBot",
    "ClaudeBot",
    "Google-Extended",
    "Applebot-Extended",
  ];

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      },
      ...searchBots.map((bot) => ({
        userAgent: bot,
        allow: "/",
        disallow: PRIVATE_DISALLOW,
      })),
      ...trainingBots.map((bot) =>
        allowTraining
          ? { userAgent: bot, allow: "/", disallow: PRIVATE_DISALLOW }
          : { userAgent: bot, disallow: "/" }
      ),
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
