import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AnalyticsConsent } from "@/components/AnalyticsConsent";
import { SITE_URL } from "@/lib/entity";
import "./globals.css";

const cormorant = localFont({
  src: [
    { path: "./fonts/CormorantGaramond.ttf", weight: "300 700", style: "normal" },
    { path: "./fonts/CormorantGaramond-Italic.ttf", weight: "300 700", style: "italic" },
  ],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "Times New Roman"],
});

const jakarta = localFont({
  src: "./fonts/PlusJakartaSans.ttf",
  weight: "200 800",
  variable: "--font-jakarta",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Antecipação de Plantões Médicos | Simule Online | Avellari",
    template: "%s",
  },
  description:
    "Simule a antecipação dos seus plantões e honorários médicos sem cadastro inicial. Confira as condições estimadas e envie sua solicitação online pela Avellari.",
  verification: {
    google: (
      process.env.GOOGLE_SITE_VERIFICATION ||
      "1nVLemisWc4Nqj6brmjvHPbZ9w5F3dRReovS8WoKARM"
    ).replace(/^google-site-verification=/i, ""),
    other: { "msvalidate.01": "EACCA67171B0E64F4A05CA3D97560DAE" },
  },
  alternates: {
    types: {
      "application/rss+xml": `${SITE_URL}/rss.xml`,
    },
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#12382F",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const clarityId =
    process.env.NEXT_PUBLIC_CLARITY_ID !== undefined
      ? process.env.NEXT_PUBLIC_CLARITY_ID
      : "zqlzclrdwp";
  const clarityEnabled =
    Boolean(clarityId) && clarityId !== "disabled" && clarityId !== "false";

  const googleAdsId =
    process.env.NEXT_PUBLIC_GOOGLE_ADS_ID !== undefined
      ? process.env.NEXT_PUBLIC_GOOGLE_ADS_ID
      : "AW-625816226";
  const googleAdsEnabled =
    Boolean(googleAdsId) &&
    googleAdsId !== "disabled" &&
    googleAdsId !== "false";

  return (
    <html lang="pt-BR" className={`${cormorant.variable} ${jakarta.variable}`}>
      <head>
        {googleAdsEnabled && (
          <script
            id="google-ads-tag"
            type="text/javascript"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,i){var p=d.location&&d.location.pathname||"";if(/^\\/(admin|medico|empresas|acompanhar|login)(\\/|$)/.test(p))return;w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer.push(arguments);};w.gtag("js",new Date());w.gtag("config",i);var s=d.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id="+i;var f=d.getElementsByTagName("script")[0];f.parentNode.insertBefore(s,f);})(window,document,"${googleAdsId}");`,
            }}
          />
        )}
        {clarityEnabled && (
          <script
            id="ms-clarity"
            type="text/javascript"
            dangerouslySetInnerHTML={{
              __html: `(function(c,l,a,r,i,t,y){var p=l.location&&l.location.pathname||"";if(/^\\/(admin|medico|empresas|acompanhar|login)(\\/|$)/.test(p))return;c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window, document, "clarity", "script", "${clarityId}");`,
            }}
          />
        )}
      </head>
      <body className="min-h-screen bg-[#F4F1EA] text-[#171B1D] antialiased selection:bg-[#12382F] selection:text-[#F4F1EA]">
        {children}
        <AnalyticsConsent />
      </body>
    </html>
  );
}
