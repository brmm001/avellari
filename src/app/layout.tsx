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
  return (
    <html lang="pt-BR" className={`${cormorant.variable} ${jakarta.variable}`}>
      <body className="min-h-screen bg-[#F4F1EA] text-[#171B1D] antialiased selection:bg-[#12382F] selection:text-[#F4F1EA]">
        {children}
        <AnalyticsConsent />
      </body>
    </html>
  );
}
