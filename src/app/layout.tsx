import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { AnalyticsConsent } from "@/components/AnalyticsConsent";
import { SITE_URL } from "@/lib/entity";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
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
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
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
