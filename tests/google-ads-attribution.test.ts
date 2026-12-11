import { describe, expect, it } from "vitest";
import { classifyAcquisitionChannel, hasGoogleAdsClickSignal, sanitizeReferrerForAnalytics } from "../src/lib/attribution";

describe("Google Ads click attribution", () => {
  const organic = "https://www.google.com";
  it.each(["gclid", "gbraid", "wbraid"])("gives %s precedence over referrer and UTMs", (param) => {
    const googleAdsClick = hasGoogleAdsClickSignal(new URLSearchParams(`${param}=abc_DEF-012345`));
    expect(classifyAcquisitionChannel({ googleAdsClick, referrer: "https://chatgpt.com", utmMedium: "organic", utmSource: "email" }))
      .toEqual({ acquisitionChannel: "PAID_SEARCH", aiReferrer: null });
  });

  it.each(["", "gclid=", "gclid=a", "gbraid=jane%40example.com", "wbraid=contains+spaces"])(
    "does not override attribution for missing or invalid marker (%s)",
    (query) => {
      const googleAdsClick = hasGoogleAdsClickSignal(new URLSearchParams(query));
      expect(googleAdsClick).toBe(false);
      expect(classifyAcquisitionChannel({ googleAdsClick, referrer: organic }).acquisitionChannel).toBe("ORGANIC_SEARCH");
    }
  );

  it("retains the referral bucket for DoubleClick alone and strips referrer query/path", () => {
    const referrer = sanitizeReferrerForAnalytics("https://ad.doubleclick.net/path?gclid=private_value#private");
    expect(referrer).toBe("https://ad.doubleclick.net");
    expect(classifyAcquisitionChannel({ referrer }).acquisitionChannel).toBe("REFERRAL");
    expect(sanitizeReferrerForAnalytics("javascript:alert(1)")).toBeNull();
  });
});
