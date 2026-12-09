import { NextResponse } from "next/server";
import { isProductionIndexable, SITE_URL } from "@/lib/entity";
import { getAllStaticPublicUrls } from "@/lib/content-registry";

export const dynamic = "force-dynamic";

const CATEGORIES = ["commercial", "tools", "insights", "glossary"] as const;

export async function GET() {
  if (!isProductionIndexable()) {
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></sitemapindex>`,
      {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    );
  }

  const allUrls = getAllStaticPublicUrls();

  const items = CATEGORIES.map((cat) => {
    const matching = allUrls.filter((u) => u.sitemapCategory === cat);
    const latestMod =
      matching
        .map((m) => m.lastmod)
        .sort()
        .slice(-1)[0] || "2026-12-09";
    return `  <sitemap>
    <loc>${SITE_URL}/sitemaps/${cat}.xml</loc>
    <lastmod>${latestMod}</lastmod>
  </sitemap>`;
  }).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${items}
</sitemapindex>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
