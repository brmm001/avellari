export const ALLOWED_PUBLIC_EVENTS = [
  "page_view",
  "simulation_started",
  "simulation_completed",
  "proposal_contact_opened",
  "proposal_requested",
  "anticipation_started",
  "identification_started",
  "identification_invalid",
  "draft_save_failed",
  "submission_invalid",
  "submission_failed",
  "application_step_completed",
  "application_submitted",
  "generate_lead",
  "contact_clicked",
] as const;

export type PublicAttributionEventName = (typeof ALLOWED_PUBLIC_EVENTS)[number];

const AI_REFERRER_DOMAINS: Array<{ match: string; label: string }> = [
  { match: "chatgpt.com", label: "ChatGPT" },
  { match: "chat.openai.com", label: "ChatGPT" },
  { match: "perplexity.ai", label: "Perplexity" },
  { match: "claude.ai", label: "Claude" },
  { match: "gemini.google.com", label: "Gemini" },
  { match: "copilot.microsoft.com", label: "Microsoft Copilot" },
  { match: "you.com", label: "You.com" },
];

const SEARCH_DOMAINS = [
  "google.",
  "bing.com",
  "duckduckgo.com",
  "yahoo.com",
  "ecosia.org",
  "search.brave.com",
];

const SOCIAL_DOMAINS = [
  "instagram.com",
  "facebook.com",
  "linkedin.com",
  "youtube.com",
  "tiktok.com",
  "t.co",
  "x.com",
];

/** Treat click identifiers only as a signal; never transmit their values. */
export function hasGoogleAdsClickSignal(params: URLSearchParams): boolean {
  return ["gclid", "gbraid", "wbraid"].some((key) =>
    params.getAll(key).some((value) => /^[A-Za-z0-9_-]{6,512}$/.test(value))
  );
}

/** Retain the source origin without paths, query strings or fragments. */
export function sanitizeReferrerForAnalytics(referrer?: string | null): string | null {
  if (!referrer) return null;
  try {
    const url = new URL(referrer);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function classifyAcquisitionChannel(params: {
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
  googleAdsClick?: boolean;
}): { acquisitionChannel: string; aiReferrer: string | null } {
  const ref = (params.referrer || "").toLowerCase();
  const medium = (params.utmMedium || "").toLowerCase();
  const source = (params.utmSource || "").toLowerCase();

  // Google Ads click markers take precedence over competing UTMs/referrers.
  // PAID_SEARCH is the existing paid bucket, not proof of a particular ad network.
  if (params.googleAdsClick === true) {
    return { acquisitionChannel: "PAID_SEARCH", aiReferrer: null };
  }

  for (const ai of AI_REFERRER_DOMAINS) {
    if (ref.includes(ai.match) || source.includes(ai.label.toLowerCase())) {
      return { acquisitionChannel: "AI_REFERRAL", aiReferrer: ai.label };
    }
  }

  if (
    medium.includes("cpc") ||
    medium.includes("ppc") ||
    medium.includes("paid") ||
    source.includes("ads")
  ) {
    return { acquisitionChannel: "PAID_SEARCH", aiReferrer: null };
  }

  if (medium.includes("email")) {
    return { acquisitionChannel: "EMAIL", aiReferrer: null };
  }

  if (
    SEARCH_DOMAINS.some((d) => ref.includes(d)) ||
    medium === "organic"
  ) {
    return { acquisitionChannel: "ORGANIC_SEARCH", aiReferrer: null };
  }

  if (
    SOCIAL_DOMAINS.some((d) => ref.includes(d)) ||
    medium.includes("social")
  ) {
    return { acquisitionChannel: "SOCIAL", aiReferrer: null };
  }

  if (ref && ref.startsWith("http")) {
    return { acquisitionChannel: "REFERRAL", aiReferrer: null };
  }

  return { acquisitionChannel: "DIRECT", aiReferrer: null };
}

/**
 * Strips query parameters (never captures tokens or PII) from paths before storing.
 */
export function sanitizePathForAnalytics(rawPath: string): string {
  try {
    const u = rawPath.startsWith("http")
      ? new URL(rawPath)
      : new URL(rawPath.startsWith("/") ? rawPath : `/${rawPath}`, "https://avellari.com.br");
    return u.pathname.slice(0, 200);
  } catch {
    return "/";
  }
}

/**
 * Client-side helper to dispatch LGPD-safe commercial events without PII.
 */
export function emitPublicAttributionEvent(
  eventName: PublicAttributionEventName,
  extra?: { stepNumber?: number }
) {
  if (typeof window === "undefined") return;
  try {
    const pathname = window.location.pathname;
    // Never fire analytics on financial/document/private screens!
    if (
      pathname.startsWith("/admin") ||
      pathname.startsWith("/medico") ||
      pathname.startsWith("/empresas") ||
      pathname.startsWith("/acompanhar") ||
      pathname.startsWith("/login")
    ) {
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const sessionKey =
      window.sessionStorage.getItem("av_attr_sid") ||
      (() => {
        const id = `sid_${Math.random().toString(36).slice(2, 12)}_${Date.now().toString(36)}`;
        window.sessionStorage.setItem("av_attr_sid", id);
        return id;
      })();

    const payload = {
      sessionKey,
      eventName,
      landingPath: pathname,
      referrer: sanitizeReferrerForAnalytics(document.referrer),
      googleAdsClick: hasGoogleAdsClickSignal(params),
      utmSource: params.get("utm_source"),
      utmMedium: params.get("utm_medium"),
      utmCampaign: params.get("utm_campaign"),
      utmContent: params.get("utm_content"),
      utmTerm: params.get("utm_term"),
    };

    // Internal first-party LGPD-safe attribution
    fetch("/api/attribution", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => undefined);

    // Optional external GA4 / GTM push ONLY if visitor explicitly consented
    const consent = window.localStorage.getItem("av_analytics_consent");
    if (consent === "granted") {
      const w = window as unknown as {
        gtag?: (...args: unknown[]) => void;
        dataLayer?: Array<Record<string, unknown>>;
      };
      // Prevent duplicate firing: prefer GTM dataLayer if configured, else gtag directly
      if (process.env.NEXT_PUBLIC_GTM_ID && Array.isArray(w.dataLayer)) {
        w.dataLayer.push({
          event: eventName,
          page_path: pathname,
          ...(extra?.stepNumber ? { step_number: extra.stepNumber } : {}),
        });
      } else if (
        process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID &&
        typeof w.gtag === "function"
      ) {
        w.gtag("event", eventName, {
          page_path: pathname,
          ...(extra?.stepNumber ? { step_number: extra.stepNumber } : {}),
        });
      }
    }
  } catch {
    // Analytics must never interrupt UX
  }
}
