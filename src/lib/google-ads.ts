export const GOOGLE_ADS_CONSENT_KEY = "av_ads_measurement_consent_v1";

const DEFAULT_ADS_ID = "AW-625816226";
const configuredAdsId = (process.env.NEXT_PUBLIC_GOOGLE_ADS_ID ?? DEFAULT_ADS_ID).trim();
export const GOOGLE_ADS_ID = /^AW-\d+$/.test(configuredAdsId) ? configuredAdsId : "";
const label = (process.env.NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL ?? "").trim();
const CONVERSION_DESTINATION =
  GOOGLE_ADS_ID && /^[A-Za-z0-9_-]+$/.test(label)
    ? `${GOOGLE_ADS_ID}/${label}`
    : "";

type TagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

function canUseGoogleAds(): boolean {
  return (
    typeof window !== "undefined" &&
    !/^\/(admin|medico|empresas|acompanhar|login)(\/|$)/.test(window.location.pathname) &&
    window.localStorage.getItem(GOOGLE_ADS_CONSENT_KEY) === "granted"
  );
}

const SCRIPT_ID = "av-google-ads";
const reported = new Set<string>();

export function initializeGoogleAds() {
  try {
    if (!GOOGLE_ADS_ID || !canUseGoogleAds()) return;
    const w = window as TagWindow;
    if (document.getElementById(SCRIPT_ID)) return w.gtag;

    const queue = (w.dataLayer ??= []);
    if (!w.gtag) {
      w.gtag = function () {
        queue.push(arguments);
      };
    }
    w.gtag("js", new Date());
    w.gtag("config", GOOGLE_ADS_ID, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
    });

    const script = document.createElement("script");
    script.id = SCRIPT_ID;
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
    document.head.appendChild(script);
    return w.gtag;
  } catch {
    // Optional measurement never blocks the solicitation flow.
  }
}

export function trackGoogleAdsApplication(solicitationId: unknown): void {
  if (
    !CONVERSION_DESTINATION ||
    typeof solicitationId !== "string" ||
    !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(solicitationId) ||
    reported.has(solicitationId)
  ) return;

  try {
    const gtag = initializeGoogleAds();
    if (!gtag) return;
    // The application ID is used only in memory for deduplication, never sent.
    gtag("event", "conversion", { send_to: CONVERSION_DESTINATION });
    reported.add(solicitationId);
  } catch {
    // Optional measurement never blocks the solicitation flow.
  }
}
