import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { editorialArticles } from "@/db/schema";
import { isPrivatePath, isProductionIndexable, SITE_URL } from "@/lib/entity";
import { getAllStaticPublicUrls } from "@/lib/content-registry";

const ALLOWED_CATEGORIES = new Set(["commercial", "tools", "insights", "glossary"]);

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ category: string }> }
) {
  const { category: rawParam } = await context.params;
  const category = rawParam.replace(/\.xml$/i, "");

  if (!ALLOWED_CATEGORIES.has(category)) {
    return new NextResponse("Sitemap category not found", { status: 404 });
  }

  if (!isProductionIndexable()) {
    return new NextResponse(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>`,
      {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "X-Robots-Tag": "noindex, nofollow",
        },
      }
    );
  }

  const staticEntries = getAllStaticPublicUrls().filter(
    (u) => u.sitemapCategory === category && !isPrivatePath(u.path)
  );

  const urlMap = new Map<
    string,
    { loc: string; lastmod: string; changefreq: string; priority: number }
  >();

  for (const e of staticEntries) {
    const loc = e.path === "/" ? `${SITE_URL}/` : `${SITE_URL}${e.path}`;
    urlMap.set(loc, {
      loc,
      lastmod: e.lastmod,
      changefreq: e.changefreq,
      priority: e.priority,
    });
  }

  // Merge published CMS articles dynamically into insights sitemap
  if (category === "insights") {
    try {
      const publishedCms = await db
        .select({
          slug: editorialArticles.slug,
          updatedAt: editorialArticles.updatedAt,
          reviewedAt: editorialArticles.reviewedAt,
          publishedAt: editorialArticles.publishedAt,
        })
        .from(editorialArticles)
        .where(eq(editorialArticles.status, "PUBLISHED"));

      for (const art of publishedCms) {
        const path = `/insights/${art.slug}`;
        if (isPrivatePath(path)) continue;
        const loc = `${SITE_URL}${path}`;
        const realDate = (art.reviewedAt || art.publishedAt || art.updatedAt)
          .toISOString()
          .slice(0, 10);
        urlMap.set(loc, {
          loc,
          lastmod: realDate,
          changefreq: "monthly",
          priority: 0.8,
        });
      }
    } catch {
      // Fall back gracefully to static registry if DB unavailable during build
    }
  }

  const body = Array.from(urlMap.values())
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority.toFixed(1)}</priority>
  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
