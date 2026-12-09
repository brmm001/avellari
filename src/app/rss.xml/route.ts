import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { editorialArticles } from "@/db/schema";
import { AVELLARI_ENTITY, SITE_URL } from "@/lib/entity";
import { INSIGHTS_ARTICLES } from "@/lib/insights-data";

function esc(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET() {
  const items: Array<{
    title: string;
    link: string;
    description: string;
    pubDate: string;
    category: string;
  }> = INSIGHTS_ARTICLES.map((a) => ({
    title: a.title,
    link: `${SITE_URL}/insights/${a.slug}`,
    description: a.summary,
    pubDate: new Date(`${a.publishedAt}T12:00:00Z`).toUTCString(),
    category: a.category,
  }));

  try {
    const cmsPublished = await db
      .select()
      .from(editorialArticles)
      .where(eq(editorialArticles.status, "PUBLISHED"))
      .orderBy(desc(editorialArticles.publishedAt))
      .limit(30);

    for (const c of cmsPublished) {
      const link = `${SITE_URL}/insights/${c.slug}`;
      if (!items.some((i) => i.link === link)) {
        items.push({
          title: c.title,
          link,
          description: c.summary,
          pubDate: (c.publishedAt || c.createdAt).toUTCString(),
          category: c.category,
        });
      }
    }
  } catch {
    // Fallback to static articles if DB unavailable
  }

  const xmlItems = items
    .map(
      (i) => `    <item>
      <title>${esc(i.title)}</title>
      <link>${esc(i.link)}</link>
      <guid isPermaLink="true">${esc(i.link)}</guid>
      <description>${esc(i.description)}</description>
      <category>${esc(i.category)}</category>
      <pubDate>${i.pubDate}</pubDate>
    </item>`
    )
    .join("\n");

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Avellari Insights — Finanças e Recebíveis Médicos</title>
    <link>${SITE_URL}/insights</link>
    <description>${esc(AVELLARI_ENTITY.shortDescription)}</description>
    <language>pt-br</language>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${xmlItems}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
