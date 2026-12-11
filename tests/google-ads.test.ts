import { afterEach, expect, it, vi } from "vitest";

function browser(consent: string | null, pathname = "/", legacyConsent: string | null = null, hostname = "avellari.com.br") {
  const scripts: Array<{ id: string; src: string }> = [];
  const w = { location: { pathname, hostname }, localStorage: { getItem: (key: string) => key === "av_ads_measurement_consent_v1" ? consent : legacyConsent } };
  vi.stubGlobal("window", w);
  vi.stubGlobal("document", {
    getElementById: (id: string) => scripts.find((s) => s.id === id),
    createElement: () => ({}),
    head: { appendChild: (s: (typeof scripts)[number]) => scripts.push(s) },
  });
  const events = () =>
    ((w as typeof w & { dataLayer?: ArrayLike<unknown>[] }).dataLayer ?? []).map(
      (entry) => Array.from(entry)
    );
  return { scripts, events };
}

const solicitationId = "f1bc8c12-0cb0-46c5-a01e-1f05b45e0053";

async function subject(label: string) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_ID", "AW-1234");
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL", label);
  return import("../src/lib/google-ads");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  [null, "/"],
  ["denied", "/"],
  ["granted", "/medico/solicitacoes"],
  ["granted", "/acompanhar"],
] as const)("does not load without consent or on private routes: %s %s", async (consent, path) => {
  const { scripts, events } = browser(consent, path);
  const ads = await subject("example_Label");
  ads.initializeGoogleAds();
  ads.trackGoogleAdsApplication(solicitationId);
  expect(scripts).toHaveLength(0);
  expect(events()).toHaveLength(0);
});

it("does not load the Ads tag on a legacy analytics-only grant", async () => {
  const { scripts, events } = browser(null, "/", "granted");
  const ads = await subject("example_Label");
  ads.initializeGoogleAds();
  ads.trackGoogleAdsApplication(solicitationId);
  expect(scripts).toHaveLength(0);
  expect(events()).toHaveLength(0);
});

it("loads the Google tag once and sends no conversion without a label", async () => {
  const { scripts, events } = browser("granted");
  const ads = await subject("");
  ads.initializeGoogleAds();
  ads.initializeGoogleAds();
  ads.trackGoogleAdsApplication(solicitationId);
  expect(scripts).toHaveLength(1);
  expect(scripts[0].src).toBe("https://www.googletagmanager.com/gtag/js?id=AW-1234");
  expect(events()[1]).toEqual(["config", "AW-1234", {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  }]);
  expect(events().filter((e) => e[1] === "conversion")).toEqual([]);
});

it("sends only the configured conversion destination and deduplicates a successful application", async () => {
  const { events } = browser("granted");
  const ads = await subject("example_Label");
  ads.initializeGoogleAds();
  ads.trackGoogleAdsApplication(null);
  ads.trackGoogleAdsApplication("draft");
  expect(events().filter((e) => e[1] === "conversion")).toEqual([]);
  ads.trackGoogleAdsApplication(solicitationId);
  ads.trackGoogleAdsApplication(solicitationId);
  expect(events().filter((e) => e[1] === "conversion")).toEqual([
    ["event", "conversion", { send_to: "AW-1234/example_Label" }],
  ]);
});

it.each([
  ["avellari.com.br", "AW-625816226", undefined, true],
  ["www.avellari.com.br", "AW-625816226", undefined, true],
  ["preview.avellari.com.br", "AW-625816226", undefined, false],
  ["avellari.com.br.example.net", "AW-625816226", undefined, false],
  ["avellari.com.br", "AW-1234", undefined, false],
  ["avellari.com.br", "AW-625816226", "", false],
] as const)("only uses the verified fallback on the production domain and account (%s %s %s)", async (host, id, label, shouldReport) => {
  const { events } = browser("granted", "/", null, host);
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_ID", id);
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL", label);
  const ads = await import("../src/lib/google-ads");
  ads.trackGoogleAdsApplication(solicitationId);
  const [conversion, ...duplicates] = events().filter((e) => e[1] === "conversion");
  expect(Boolean(conversion)).toBe(shouldReport);
  expect(duplicates).toHaveLength(0);
  if (shouldReport) expect((conversion[2] as { send_to: string }).send_to).toMatch(/^AW-625816226\/[\w-]+$/);
});
