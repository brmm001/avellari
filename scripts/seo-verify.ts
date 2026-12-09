import "dotenv/config";
import { getAllStaticPublicUrls } from "../src/lib/content-registry";

const BASE_URL = (process.env.SEO_VERIFY_BASE_URL || "http://127.0.0.1:3055").replace(/\/+$/, "");

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

const results: CheckResult[] = [];
const pageMetrics: Array<{ path: string; status: number; ms: number; bytes: number }> = [];

function record(name: string, ok: boolean, detail: string) {
  results.push({ name, ok, detail });
  const icon = ok ? "PASS" : "FAIL";
  console.log(`[${icon}] ${name} — ${detail}`);
}

async function fetchTimed(path: string, init?: RequestInit) {
  const start = performance.now();
  const res = await fetch(`${BASE_URL}${path}`, {
    redirect: "manual",
    ...init,
  });
  const text = await res.text();
  const ms = Math.round(performance.now() - start);
  return { res, text, ms };
}

function extractMatches(html: string, regex: RegExp): string[] {
  const out: string[] = [];
  let m: RegExpExecArray | null;
  const r = new RegExp(regex.source, regex.flags.includes("g") ? regex.flags : `${regex.flags}g`);
  while ((m = r.exec(html)) !== null) {
    out.push(m[1] ?? m[0]);
  }
  return out;
}

async function main() {
  console.log(`\n=== AVELLARI SEO/GEO/AEO LIVE VERIFICATION (${BASE_URL}) ===\n`);

  const publicUrls = getAllStaticPublicUrls();
  const seenTitles = new Map<string, string>();
  let totalHtmlErrors = 0;

  // 1. Audit EVERY static public URL (HTTP 200, lang, H1, unique title, description, canonical, OG, JSON-LD)
  for (const entry of publicUrls) {
    const { res, text, ms } = await fetchTimed(entry.path);
    pageMetrics.push({
      path: entry.path,
      status: res.status,
      ms,
      bytes: Buffer.byteLength(text, "utf8"),
    });

    const issues: string[] = [];
    if (res.status !== 200) issues.push(`HTTP ${res.status}`);
    if (!/<html[^>]*lang="pt-BR"/i.test(text)) issues.push("missing lang=pt-BR");

    const titleMatch = text.match(/<title>([^<]+)<\/title>/i);
    const title = titleMatch?.[1]?.trim() || "";
    if (!title) {
      issues.push("missing <title>");
    } else if (seenTitles.has(title)) {
      issues.push(`duplicate <title> with ${seenTitles.get(title)}`);
    } else {
      seenTitles.set(title, entry.path);
    }

    if (!/<meta[^>]+name="description"[^>]+content="[^"]{20,}"/i.test(text)) {
      issues.push("missing/short meta description");
    }

    const canonicalMatch = text.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/i);
    if (!canonicalMatch?.[1]) {
      issues.push("missing canonical");
    } else if (canonicalMatch[1].includes("?")) {
      issues.push(`canonical contains query string: ${canonicalMatch[1]}`);
    }

    if (!/<meta[^>]+property="og:title"/i.test(text)) issues.push("missing og:title");
    if (!/<meta[^>]+property="og:image"/i.test(text)) issues.push("missing og:image");
    if (!/<meta[^>]+name="twitter:card"/i.test(text)) issues.push("missing twitter:card");

    const h1Count = (text.match(/<h1[\s>]/gi) || []).length;
    if (h1Count !== 1) issues.push(`expected 1 <h1>, found ${h1Count}`);

    // Validate embedded Schema.org JSON-LD blocks
    const ldBlocks = extractMatches(
      text,
      /<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi
    );
    if (ldBlocks.length === 0) {
      issues.push("missing JSON-LD");
    } else {
      for (const raw of ldBlocks) {
        try {
          const parsed = JSON.parse(raw);
          const s = JSON.stringify(parsed);
          if (s.includes("AggregateRating")) issues.push("forbidden AggregateRating in JSON-LD");
          if (s.includes("LoanOrCredit")) issues.push("forbidden LoanOrCredit in JSON-LD");
        } catch {
          issues.push("invalid JSON-LD syntax");
        }
      }
    }

    if (issues.length > 0) {
      totalHtmlErrors++;
      record(`PAGE ${entry.path}`, false, issues.join("; "));
    }
  }
  record(
    `All ${publicUrls.length} public URLs HTML/Meta/H1/Canonical/Schema check`,
    totalHtmlErrors === 0,
    totalHtmlErrors === 0
      ? `All ${publicUrls.length} pages returned HTTP 200 with valid pt-BR HTML, unique <title>, single <h1>, canonical, OG/Twitter, and clean JSON-LD`
      : `${totalHtmlErrors} page(s) failed validation`
  );

  // 2. robots.txt
  const robotsRes = await fetchTimed("/robots.txt");
  const robotsOk =
    robotsRes.res.status === 200 &&
    (robotsRes.text.includes("Sitemap:") || robotsRes.text.includes("Disallow: /"));
  record("GET /robots.txt", robotsOk, `HTTP ${robotsRes.res.status} (${robotsRes.ms}ms)`);

  // 3. Sitemap Index & Category Sitemaps + ZERO Private Leak Check
  const smIndex = await fetchTimed("/sitemap.xml");
  const smIndexOk =
    smIndex.res.status === 200 &&
    smIndex.text.includes("<sitemapindex") &&
    smIndex.text.includes("/sitemaps/commercial.xml") &&
    smIndex.text.includes("/sitemaps/tools.xml") &&
    smIndex.text.includes("/sitemaps/insights.xml") &&
    smIndex.text.includes("/sitemaps/glossary.xml");
  record("GET /sitemap.xml (Sitemap Index)", smIndexOk, `HTTP ${smIndex.res.status}`);

  const privateFragments = ["/admin", "/medico", "/empresas", "/acompanhar", "/login", "/api/"];
  for (const cat of ["commercial", "tools", "insights", "glossary"]) {
    const sm = await fetchTimed(`/sitemaps/${cat}.xml`);
    const leaked = privateFragments.filter((p) => sm.text.includes(p));
    const ok = sm.res.status === 200 && sm.text.includes("<urlset") && leaked.length === 0;
    record(
      `GET /sitemaps/${cat}.xml`,
      ok,
      ok ? `HTTP 200, valid XML, 0 private leaks` : `HTTP ${sm.res.status}, leaks=${leaked.join(",")}`
    );
  }

  // 4. Auxiliary AI & Feed & Brand Assets
  for (const assetPath of [
    "/llms.txt",
    "/llms-full.txt",
    "/rss.xml",
    "/icon.svg",
    "/apple-icon",
    "/opengraph-image",
    "/manifest.webmanifest",
  ]) {
    const r = await fetchTimed(assetPath);
    record(`GET ${assetPath}`, r.res.status === 200, `HTTP ${r.res.status} (${r.ms}ms)`);
  }

  // 5. Consolidation Permanent Redirects (308)
  const redirChecks = [
    { from: "/antecipacao-de-plantoes-medicos", to: "/" },
    { from: "/antecipacao-de-recebiveis-medicos-pj", to: "/antecipacao-para-medicos-pj" },
  ];
  for (const rc of redirChecks) {
    const r = await fetchTimed(rc.from);
    const loc = r.res.headers.get("location") || "";
    const ok = (r.res.status === 308 || r.res.status === 301) && (loc === rc.to || loc.endsWith(rc.to));
    record(`REDIRECT ${rc.from} -> ${rc.to}`, ok, `HTTP ${r.res.status} Location=${loc}`);
  }

  // 6. Real HTTP 404 Page
  const notFound = await fetchTimed("/pagina-inexistente-validacao-seo-404");
  record(
    "GET real HTTP 404 page",
    notFound.res.status === 404,
    `HTTP ${notFound.res.status}`
  );

  // 7. Private Routes Protected with X-Robots-Tag: noindex
  for (const priv of ["/admin", "/medico", "/empresas", "/login", "/acompanhar/teste"]) {
    const r = await fetchTimed(priv);
    const xRobots = r.res.headers.get("x-robots-tag") || "";
    const ok = xRobots.toLowerCase().includes("noindex");
    record(`PRIVATE X-Robots-Tag ${priv}`, ok, `X-Robots-Tag="${xRobots}"`);
  }

  // 8. Live Pricing Sync Check on /taxas-e-condicoes + Simulator API
  const simRes = await fetchTimed("/api/simulations", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ amountCents: 500_000, termDays: 30, persist: false }),
  });
  let simOk = false;
  let simDetail = `HTTP ${simRes.res.status}`;
  let liveRateStr = "";
  if (simRes.res.status === 200) {
    const json = JSON.parse(simRes.text);
    simOk =
      json.nominalCents === 500_000 &&
      typeof json.netCents === "number" &&
      json.netCents < 500_000 &&
      json.netCents > 400_000;
    liveRateStr = (json.monthlyRateBps / 100).toFixed(2).replace(".", ",");
    simDetail = `nominal=${json.nominalCents}, net=${json.netCents}, rateBps=${json.monthlyRateBps} (${simRes.ms}ms)`;
  }
  record("POST /api/simulations (live backend engine)", simOk, simDetail);

  const taxasPage = await fetchTimed("/taxas-e-condicoes");
  const taxasSynced =
    taxasPage.res.status === 200 &&
    liveRateStr.length > 0 &&
    taxasPage.text.includes(liveRateStr);
  record(
    "GET /taxas-e-condicoes (live pricing sync with backend)",
    taxasSynced,
    taxasSynced
      ? `HTML includes active backend 30-day rate ${liveRateStr}%`
      : `Rate ${liveRateStr}% not found in /taxas-e-condicoes HTML`
  );

  // 9. LGPD Attribution API (accepts clean event, ignores private path)
  const attrOkRes = await fetchTimed("/api/attribution", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionKey: "seo-verify-session-check",
      eventName: "simulation_started",
      landingPath: "/simulador",
      referrer: "https://chatgpt.com/",
    }),
  });
  record(
    "POST /api/attribution (public PII-free event)",
    attrOkRes.res.status === 200,
    `HTTP ${attrOkRes.res.status}`
  );

  const attrBlocked = await fetchTimed("/api/attribution", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sessionKey: "seo-verify-session-check",
      eventName: "page_view",
      landingPath: "/admin",
    }),
  });
  const attrBlockedJson = JSON.parse(attrBlocked.text || "{}");
  record(
    "POST /api/attribution (ignores private /admin without storing)",
    attrBlocked.res.status === 200 && attrBlockedJson.ignored === "private_route",
    `HTTP ${attrBlocked.res.status} ignored=${attrBlockedJson.ignored}`
  );

  // 10. Cron endpoint rejects unauthenticated requests & executes when authorized
  const cronUnauth = await fetchTimed("/api/cron/seo-audit", { method: "POST" });
  record(
    "POST /api/cron/seo-audit (rejects unauthenticated)",
    cronUnauth.res.status === 401 || cronUnauth.res.status === 503,
    `HTTP ${cronUnauth.res.status}`
  );

  const testCronSecret = process.env.SEO_VERIFY_CRON_SECRET;
  if (testCronSecret) {
    const cronAuth = await fetchTimed("/api/cron/seo-audit?cadence=DAILY", {
      method: "POST",
      headers: { Authorization: `Bearer ${testCronSecret}` },
    });
    const cronJson = JSON.parse(cronAuth.text || "{}");
    record(
      "POST /api/cron/seo-audit (authorized DAILY execution)",
      cronAuth.res.status === 200 && cronJson.ok === true,
      `HTTP ${cronAuth.res.status} status=${cronJson.status} checked=${cronJson.summary?.checkedPublicUrls}`
    );
  }

  // Summary metrics
  const sortedMs = [...pageMetrics].sort((a, b) => a.ms - b.ms);
  const avgMs = Math.round(
    pageMetrics.reduce((s, p) => s + p.ms, 0) / Math.max(1, pageMetrics.length)
  );
  const p95Ms = sortedMs[Math.floor(sortedMs.length * 0.95)]?.ms ?? 0;
  const avgKb = (
    pageMetrics.reduce((s, p) => s + p.bytes, 0) /
    Math.max(1, pageMetrics.length) /
    1024
  ).toFixed(1);
  const homeMetric = pageMetrics.find((p) => p.path === "/");

  const failed = results.filter((r) => !r.ok);
  console.log("\n=== PERFORMANCE & PAYLOAD SNAPSHOT ===");
  console.log(
    `Homepage (/): ${homeMetric?.ms ?? "?"}ms | ${((homeMetric?.bytes ?? 0) / 1024).toFixed(1)} KB HTML`
  );
  console.log(
    `All ${pageMetrics.length} public pages: avg ${avgMs}ms | p95 ${p95Ms}ms | avg HTML ${avgKb} KB`
  );
  console.log(
    `\n=== SUMMARY: ${results.length - failed.length}/${results.length} PASSED, ${failed.length} FAILED ===\n`
  );

  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("SEO verification crashed:", err);
  process.exit(1);
});
