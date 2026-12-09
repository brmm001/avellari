import { describe, expect, it } from "vitest";
import {
  detectOrphanUrls,
  getAllStaticPublicUrls,
} from "../src/lib/content-registry";
import { isPrivatePath } from "../src/lib/entity";
import { filterIndexablePublicUrls } from "../src/lib/indexnow";
import {
  classifyAcquisitionChannel,
  sanitizePathForAnalytics,
} from "../src/lib/attribution";
import {
  buildArticleSchema,
  buildFaqSchema,
  buildOrganizationSchema,
  buildServiceSchema,
  buildWebPageSchema,
  buildWebsiteSchema,
} from "../src/lib/seo";
import { GLOSSARY_TERMS } from "../src/lib/glossary-data";
import { FREE_TOOLS } from "../src/lib/tools-data";
import { INSIGHTS_ARTICLES } from "../src/lib/insights-data";
import robots from "../src/app/robots";

describe("SEO & Public URL Inventory Governance", () => {
  const staticUrls = getAllStaticPublicUrls();

  it("contains zero private routes in the public sitemap registry", () => {
    const leaks = staticUrls.filter((u) => isPrivatePath(u.path));
    expect(leaks).toEqual([]);
  });

  it("has zero orphan public URLs (every page linked from navigation/hubs)", () => {
    const orphans = detectOrphanUrls(staticUrls);
    expect(orphans).toEqual([]);
  });

  it("enforces unique paths and unique titles across all static public pages", () => {
    const paths = staticUrls.map((u) => u.path);
    const titles = staticUrls.map((u) => u.title);
    expect(new Set(paths).size).toBe(paths.length);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("includes all 10 free tools, 24 glossary terms, and all 5 content clusters", () => {
    expect(FREE_TOOLS.length).toBeGreaterThanOrEqual(10);
    expect(GLOSSARY_TERMS.length).toBeGreaterThanOrEqual(24);
    const clusters = new Set(INSIGHTS_ARTICLES.map((a) => a.cluster));
    expect(clusters.has("antecipacao-medica")).toBe(true);
    expect(clusters.has("pagamentos-atrasados")).toBe(true);
    expect(clusters.has("medico-pj")).toBe(true);
    expect(clusters.has("carreira-remuneracao")).toBe(true);
    expect(clusters.has("empresas-medicas")).toBe(true);
  });
});

describe("IndexNow URL Sanitization & Privacy Guardrails", () => {
  it("strips UTM query params and rejects private routes & foreign hosts", () => {
    const filtered = filterIndexablePublicUrls([
      "/?utm_source=google&utm_medium=cpc",
      "/como-funciona/?utm_campaign=test",
      "/admin",
      "/medico",
      "/empresas",
      "/acompanhar/secret-token",
      "/login",
      "/api/simulations",
      "https://evil.example.com/como-funciona",
    ]);

    expect(filtered.every((u) => !u.includes("utm_"))).toBe(true);
    expect(filtered.every((u) => !u.includes("/admin"))).toBe(true);
    expect(filtered.every((u) => !u.includes("/medico"))).toBe(true);
    expect(filtered.every((u) => !u.includes("/empresas"))).toBe(true);
    expect(filtered.every((u) => !u.includes("/acompanhar"))).toBe(true);
    expect(filtered.every((u) => !u.includes("/login"))).toBe(true);
    expect(filtered.every((u) => !u.includes("/api/"))).toBe(true);
    expect(filtered.every((u) => !u.includes("evil.example.com"))).toBe(true);
    expect(filtered.length).toBe(2);
  });
});

describe("LGPD Attribution & AI Referrer Classification", () => {
  it("identifies AI platforms, search engines, paid traffic, and direct visits", () => {
    expect(
      classifyAcquisitionChannel({ referrer: "https://chatgpt.com/" })
    ).toEqual({ acquisitionChannel: "AI_REFERRAL", aiReferrer: "ChatGPT" });

    expect(
      classifyAcquisitionChannel({ referrer: "https://www.perplexity.ai/search" })
    ).toEqual({ acquisitionChannel: "AI_REFERRAL", aiReferrer: "Perplexity" });

    expect(
      classifyAcquisitionChannel({ referrer: "https://claude.ai/" })
    ).toEqual({ acquisitionChannel: "AI_REFERRAL", aiReferrer: "Claude" });

    expect(
      classifyAcquisitionChannel({ referrer: "https://gemini.google.com/app" })
    ).toEqual({ acquisitionChannel: "AI_REFERRAL", aiReferrer: "Gemini" });

    expect(
      classifyAcquisitionChannel({ referrer: "https://www.google.com.br/" })
    ).toEqual({ acquisitionChannel: "ORGANIC_SEARCH", aiReferrer: null });

    expect(
      classifyAcquisitionChannel({ utmSource: "google", utmMedium: "cpc" })
    ).toEqual({ acquisitionChannel: "PAID_SEARCH", aiReferrer: null });

    expect(classifyAcquisitionChannel({})).toEqual({
      acquisitionChannel: "DIRECT",
      aiReferrer: null,
    });
  });

  it("strips tokens and query params from stored paths", () => {
    expect(
      sanitizePathForAnalytics("/?retomar=secret-tok&cpf=12345678900")
    ).toBe("/");
    expect(
      sanitizePathForAnalytics("/simulador?utm_source=x&valor=5000")
    ).toBe("/simulador");
  });
});

describe("Schema.org JSON-LD Accuracy & Compliance", () => {
  it("builds valid Organization/WebSite/Service/Article/FAQ schemas without fabricated ratings or LoanOrCredit", () => {
    const graph = [
      buildOrganizationSchema(),
      buildWebsiteSchema(),
      buildWebPageSchema({
        path: "/",
        name: "Avellari",
        description: "Antecipação de plantões médicos",
      }),
      buildServiceSchema({
        path: "/",
        name: "Antecipação de Plantões Médicos",
        description: "Cessão de recebíveis médicos já realizados.",
        serviceType: "Antecipação de recebíveis médicos",
        audience: "Médicos PF e PJ",
      }),
      buildArticleSchema({
        path: "/insights/teste",
        headline: "Guia de recebíveis médicos",
        description: "Explicação técnica.",
        category: "Antecipação de plantões",
        datePublished: "2026-06-01",
        dateModified: "2026-06-01",
        authorName: "Equipe Editorial Avellari",
      }),
      buildFaqSchema([
        { question: "Preciso criar conta?", answer: "Não para simular." },
      ]),
    ];

    const serialized = JSON.stringify(graph);
    expect(serialized).not.toContain("AggregateRating");
    expect(serialized).not.toContain("LoanOrCredit");
    expect(serialized).not.toContain("FinancialProduct");
    expect(serialized).toContain("#organization");
    expect(serialized).toContain("#website");
  });
});

describe("Crawler Policy — robots.txt", () => {
  it("blocks all crawlers when ALLOW_INDEXING is explicitly false (preview safety)", () => {
    const prev = process.env.ALLOW_INDEXING;
    process.env.ALLOW_INDEXING = "false";
    try {
      const config = robots();
      const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
      expect(rules[0]?.disallow).toBe("/");
    } finally {
      if (prev === undefined) delete process.env.ALLOW_INDEXING;
      else process.env.ALLOW_INDEXING = prev;
    }
  });

  it("separates official search/AI retrieval bots from AI training bots in production", () => {
    const prevIdx = process.env.ALLOW_INDEXING;
    const prevTrain = process.env.ALLOW_AI_TRAINING_CRAWLERS;
    process.env.ALLOW_INDEXING = "true";
    process.env.ALLOW_AI_TRAINING_CRAWLERS = "false";
    try {
      const config = robots();
      const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
      const agents = rules.flatMap((r) =>
        Array.isArray(r.userAgent) ? r.userAgent : [r.userAgent]
      );
      expect(agents).toContain("Googlebot");
      expect(agents).toContain("OAI-SearchBot");
      expect(agents).toContain("PerplexityBot");
      expect(agents).toContain("Claude-SearchBot");
      const gptBotRule = rules.find((r) =>
        Array.isArray(r.userAgent)
          ? r.userAgent.includes("GPTBot")
          : r.userAgent === "GPTBot"
      );
      expect(gptBotRule?.disallow).toBe("/");
    } finally {
      if (prevIdx === undefined) delete process.env.ALLOW_INDEXING;
      else process.env.ALLOW_INDEXING = prevIdx;
      if (prevTrain === undefined) delete process.env.ALLOW_AI_TRAINING_CRAWLERS;
      else process.env.ALLOW_AI_TRAINING_CRAWLERS = prevTrain;
    }
  });
});
