"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { emitPublicAttributionEvent } from "@/lib/attribution";
import { GOOGLE_ADS_CONSENT_KEY, GOOGLE_ADS_ID, initializeGoogleAds } from "@/lib/google-ads";

const PRIVATE_PREFIXES = ["/admin", "/medico", "/empresas", "/acompanhar", "/login"];

/**
 * LGPD Consent & Optional External Analytics Loader:
 * - Strictly NEVER loads external scripts on financial/document/private screens.
 * - Prevents GA4 + GTM double-loading when both env vars exist (GTM takes precedence).
 * - Never sends CPF, CRM, email, bank info or requested financial amounts.
 */
export function AnalyticsConsent() {
  const pathname = usePathname() || "/";
  const isPrivate = PRIVATE_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  const [consent, setConsent] = useState<"unknown" | "granted" | "denied">("unknown");
  const [bannerVisible, setBannerVisible] = useState(false);

  const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  const hasOptionalExternal = Boolean(gtmId || gaId || GOOGLE_ADS_ID);

  useEffect(() => {
    if (isPrivate) return;
    emitPublicAttributionEvent("page_view");

    const stored = window.localStorage.getItem("av_analytics_consent");
    if (stored === "granted" || stored === "denied") {
      setConsent(stored);
      const adsConsent = window.localStorage.getItem(GOOGLE_ADS_CONSENT_KEY);
      setBannerVisible(
        Boolean(GOOGLE_ADS_ID) && stored === "granted" && adsConsent !== "granted" && adsConsent !== "denied"
      );
    } else if (hasOptionalExternal) {
      setBannerVisible(true);
    }
  }, [pathname, isPrivate, hasOptionalExternal]);

  useEffect(() => {
    if (!isPrivate && consent === "granted") initializeGoogleAds();
  }, [isPrivate, consent]);

  function chooseConsent(choice: "granted" | "denied") {
    window.localStorage.setItem("av_analytics_consent", choice);
    if (GOOGLE_ADS_ID) {
      window.localStorage.setItem(GOOGLE_ADS_CONSENT_KEY, choice);
      if (choice === "granted") initializeGoogleAds();
    }
    setConsent(choice);
    setBannerVisible(false);
    const w = window as unknown as { clarity?: (...args: unknown[]) => void };
    if (typeof w.clarity === "function") {
      w.clarity("consent", choice === "granted");
    }
  }

  if (isPrivate) return null;

  const slot = bannerVisible && pathname === "/" && typeof document !== "undefined"
    ? document.getElementById("privacy-choice")
    : null;
  const banner = bannerVisible && (
        <aside
          aria-label="Preferências de privacidade e cookies"
          className={slot
            ? "mt-3 border border-[#12382F]/25 bg-white p-3"
            : "fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl border border-[#12382F]/25 bg-white p-4 shadow-lg sm:flex sm:items-center sm:justify-between sm:gap-4"}
        >
          <p className="text-xs leading-relaxed text-[#55615D]">
            Utilizamos cookies essenciais e, com sua permissão, medição
            de navegação{GOOGLE_ADS_ID ? " e dos resultados dos anúncios" : ""}.
            {GOOGLE_ADS_ID && " Não enviamos dados do formulário nem valores das solicitações para medir conversões."} Consulte
            nossa{" "}
            <Link
              href="/politica-de-privacidade"
              className="font-semibold text-[#12382F] underline"
            >
              Política de Privacidade
            </Link>
            .
          </p>
          <div className="mt-3 flex flex-wrap shrink-0 gap-2">
            <button
              type="button"
              onClick={() => chooseConsent("denied")}
              className="border border-[#12382F]/25 px-3 py-1.5 text-xs text-[#12382F]"
            >
              Apenas essenciais
            </button>
            <button
              type="button"
              onClick={() => chooseConsent("granted")}
              className="bg-[#12382F] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF]"
            >
              Aceitar medição
            </button>
          </div>
        </aside>
  );

  return (
    <>
      {/* Optional external scripts ONLY after explicit LGPD consent & ONLY on public pages */}
      {consent === "granted" && gtmId && (
        <Script id="av-gtm" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${gtmId}');`}
        </Script>
      )}

      {/* Avoid duplicate GA4 firing when GTM is already active */}
      {consent === "granted" && !gtmId && gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="av-ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true,allow_google_signals:false});`}
          </Script>
        </>
      )}

      {slot ? createPortal(banner, slot) : banner}
    </>
  );
}
