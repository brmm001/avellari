/**
 * AVELLARI — Central Digital Entity Configuration (Single Source of Truth)
 * Never fabricates CNPJ, addresses, employees, partners, or BCB authorizations.
 * Any legal/corporate fields not yet supplied via environment variables remain explicitly pending.
 */

function normalizeSiteUrl(raw?: string): string {
  const fallback = "https://avellari.com.br";
  const candidate = (raw || "").trim();
  if (!candidate) return fallback;
  return candidate.replace(/\/+$/, "");
}

export const SITE_URL = normalizeSiteUrl(
  process.env.SITE_URL || process.env.NEXT_PUBLIC_APP_URL
);

export const CANONICAL_HOST = (() => {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return "avellari.com.br";
  }
})();

export function isProductionIndexable(): boolean {
  if (process.env.ALLOW_INDEXING === "false") return false;
  if (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") {
    return false;
  }
  if (process.env.IS_PULL_REQUEST === "true") return false;
  if (process.env.APP_ENV === "staging" || process.env.APP_ENV === "preview") {
    return false;
  }
  // Never index localhost or temporary preview hostnames if explicitly flagged
  if (
    process.env.APP_ENV === "production" &&
    (SITE_URL.includes("localhost") || SITE_URL.includes("127.0.0.1"))
  ) {
    return false;
  }
  return true;
}

export const AVELLARI_ENTITY = {
  brandName: "Avellari",
  wordmark: "avellari",
  slogan: "Seu trabalho. Seu dinheiro. Seu tempo.",
  positioning: "Inteligência financeira para médicos",
  shortDescription:
    "Plataforma tecnológica especializada em simulação, originação e formalização de antecipação de recebíveis de plantões e honorários médicos no Brasil.",
  operatingModel:
    "A Avellari atua como plataforma tecnológica de originação, validação documental e acompanhamento de operações de antecipação de recebíveis médicos realizadas junto a parceiros financeiros e adquirentes autorizados (como securitizadoras, FIDCs e instituições parceiras). A Avellari não é banco, não concede empréstimos bancários diretamente e não custodiará recursos de terceiros sem estrutura jurídica e regulatória apropriada.",
  areaServed: "Brasil",
  language: "pt-BR",
  siteUrl: SITE_URL,
  logoUrl: `${SITE_URL}/icon.svg`,
  ogImageUrl: `${SITE_URL}/opengraph-image`,

  // Stable JSON-LD @id identifiers
  ids: {
    organization: `${SITE_URL}/#organization`,
    website: `${SITE_URL}/#website`,
    logo: `${SITE_URL}/#logo`,
    editorialTeam: `${SITE_URL}/#editorial-team`,
  },

  // Corporate data — populated strictly from verified environment variables; never invented
  corporate: {
    legalName: process.env.COMPANY_LEGAL_NAME || null,
    cnpj: process.env.COMPANY_CNPJ || null,
    address: process.env.COMPANY_ADDRESS || null,
    foundingYear: process.env.COMPANY_FOUNDING_YEAR || null,
    publicEmail:
      process.env.NEXT_PUBLIC_CONTACT_EMAIL || "atendimento@avellari.com.br",
    pressEmail: process.env.NEXT_PUBLIC_PRESS_EMAIL || "imprensa@avellari.com.br",
    dpoEmail: process.env.NEXT_PUBLIC_DPO_EMAIL || "privacidade@avellari.com.br",
    whatsappSupport: process.env.NEXT_PUBLIC_WHATSAPP_SUPPORT || "5511999999999",
  },

  // Official verified social profiles (only emitted in Schema sameAs when explicitly configured)
  socialProfiles: [
    process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN,
    process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM,
    process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE,
  ].filter((v): v is string => Boolean(v && v.startsWith("http"))),

  // Authorized financial partners for public disclosure (never invented)
  publiclyDisclosedPartners: process.env.PUBLIC_AUTHORIZED_PARTNERS
    ? process.env.PUBLIC_AUTHORIZED_PARTNERS.split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [],

  // Honest institutional editorial identity (until named real specialists are added in CMS)
  editorialUnit: {
    name: "Equipe Editorial Avellari",
    role: "Núcleo Técnico de Finanças Médicas e Recebíveis",
    url: `${SITE_URL}/equipe-editorial`,
    policyUrl: `${SITE_URL}/politica-editorial`,
  },
} as const;

export const PRIVATE_ROUTE_PREFIXES = [
  "/admin",
  "/medico",
  "/empresas",
  "/acompanhar",
  "/login",
  "/api",
] as const;

export function isPrivatePath(pathname: string): boolean {
  return PRIVATE_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
