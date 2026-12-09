import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ),
  title: {
    default: "avellari — Antecipação de Plantões e Honorários Médicos",
    template: "%s | avellari",
  },
  description:
    "Seu trabalho. Seu dinheiro. Seu tempo. Inteligência financeira para médicos: simule e solicite a antecipação de honorários de plantões realizados sem burocracia.",
  keywords: [
    "antecipação de plantões médicos",
    "antecipação de honorários médicos",
    "antecipação de nota fiscal médica",
    "antecipação de recebíveis médicos PJ",
    "fintech para médicos",
    "avellari",
  ],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "avellari",
    title: "avellari — Inteligência financeira para médicos",
    description:
      "12 horas trabalhando. 60 dias esperando? Simule e solicite a antecipação dos seus plantões realizados em minutos.",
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
      </body>
    </html>
  );
}
