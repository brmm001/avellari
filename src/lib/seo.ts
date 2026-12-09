import type { Metadata } from "next";
import { AVELLARI_ENTITY, isProductionIndexable, SITE_URL } from "@/lib/entity";

export interface PageMetadataInput {
  title: string;
  description: string;
  path: string; // e.g. "/" or "/como-funciona"
  keywords?: string[];
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  noIndex?: boolean;
  ogImage?: string;
}

export function absoluteUrl(path: string): string {
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return cleanPath === "/" ? `${SITE_URL}/` : `${SITE_URL}${cleanPath}`;
}

export function buildPageMetadata(input: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(input.path);
  const shouldIndex = !input.noIndex && isProductionIndexable();
  const imageUrl = input.ogImage || AVELLARI_ENTITY.ogImageUrl;

  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords,
    alternates: {
      canonical,
      languages: {
        "pt-BR": canonical,
      },
    },
    robots: shouldIndex
      ? {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            "max-image-preview": "large",
            "max-snippet": -1,
            "max-video-preview": -1,
          },
        }
      : {
          index: false,
          follow: false,
          noarchive: true,
        },
    openGraph: {
      type: input.type === "article" ? "article" : "website",
      locale: "pt_BR",
      siteName: AVELLARI_ENTITY.brandName,
      url: canonical,
      title: input.title,
      description: input.description,
      ...(input.publishedTime ? { publishedTime: input.publishedTime } : {}),
      ...(input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `${input.title} — ${AVELLARI_ENTITY.brandName}`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [imageUrl],
    },
  };
}

// ============================================================================
// STRUCTURED DATA (SCHEMA.ORG JSON-LD) — STRICTLY ACCURATE & VERIFIABLE
// Never emits AggregateRating without real eligible reviews.
// Never classifies receivables anticipation as LoanOrCredit or Bank.
// ============================================================================

export function buildOrganizationSchema() {
  const org: Record<string, unknown> = {
    "@type": "Organization",
    "@id": AVELLARI_ENTITY.ids.organization,
    name: AVELLARI_ENTITY.brandName,
    alternateName: AVELLARI_ENTITY.wordmark,
    url: `${SITE_URL}/`,
    description: AVELLARI_ENTITY.shortDescription,
    slogan: AVELLARI_ENTITY.slogan,
    logo: {
      "@type": "ImageObject",
      "@id": AVELLARI_ENTITY.ids.logo,
      url: AVELLARI_ENTITY.logoUrl,
      width: 64,
      height: 64,
    },
    areaServed: {
      "@type": "Country",
      name: "Brasil",
    },
    contactPoint: [
      {
        "@type": "ContactPoint",
        contactType: "customer support",
        email: AVELLARI_ENTITY.corporate.publicEmail,
        availableLanguage: ["Portuguese"],
      },
    ],
  };

  if (AVELLARI_ENTITY.corporate.legalName) {
    org.legalName = AVELLARI_ENTITY.corporate.legalName;
  }
  if (AVELLARI_ENTITY.corporate.cnpj) {
    org.taxID = AVELLARI_ENTITY.corporate.cnpj;
  }
  if (AVELLARI_ENTITY.socialProfiles.length > 0) {
    org.sameAs = AVELLARI_ENTITY.socialProfiles;
  }
  return org;
}

export function buildWebsiteSchema() {
  return {
    "@type": "WebSite",
    "@id": AVELLARI_ENTITY.ids.website,
    url: `${SITE_URL}/`,
    name: AVELLARI_ENTITY.brandName,
    description: AVELLARI_ENTITY.shortDescription,
    inLanguage: "pt-BR",
    publisher: { "@id": AVELLARI_ENTITY.ids.organization },
  };
}

export function buildBreadcrumbSchema(
  items: Array<{ name: string; path: string }>
) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildWebPageSchema(params: {
  path: string;
  name: string;
  description: string;
  pageType?: "WebPage" | "AboutPage" | "ContactPage" | "CollectionPage";
  datePublished?: string;
  dateModified?: string;
  breadcrumb?: Array<{ name: string; path: string }>;
}) {
  const url = absoluteUrl(params.path);
  return {
    "@type": params.pageType || "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: params.name,
    description: params.description,
    inLanguage: "pt-BR",
    isPartOf: { "@id": AVELLARI_ENTITY.ids.website },
    about: { "@id": AVELLARI_ENTITY.ids.organization },
    ...(params.datePublished ? { datePublished: params.datePublished } : {}),
    ...(params.dateModified ? { dateModified: params.dateModified } : {}),
    ...(params.breadcrumb
      ? { breadcrumb: buildBreadcrumbSchema(params.breadcrumb) }
      : {}),
  };
}

export function buildServiceSchema(params: {
  path: string;
  name: string;
  description: string;
  serviceType: string;
  audience: string;
}) {
  const url = absoluteUrl(params.path);
  return {
    "@type": "Service",
    "@id": `${url}#service`,
    name: params.name,
    description: params.description,
    serviceType: params.serviceType,
    url,
    provider: { "@id": AVELLARI_ENTITY.ids.organization },
    areaServed: { "@type": "Country", name: "Brasil" },
    audience: {
      "@type": "Audience",
      audienceType: params.audience,
    },
  };
}

export function buildFaqSchema(
  items: Array<{ question: string; answer: string }>
) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: i.answer,
      },
    })),
  };
}

export function buildArticleSchema(params: {
  path: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
  category: string;
  authorName?: string;
  authorUrl?: string;
  reviewerName?: string | null;
}) {
  const url = absoluteUrl(params.path);
  const authorIsOrg =
    !params.authorName || params.authorName === AVELLARI_ENTITY.editorialUnit.name;

  return {
    "@type": "Article",
    "@id": `${url}#article`,
    mainEntityOfPage: { "@id": `${url}#webpage` },
    headline: params.headline,
    description: params.description,
    inLanguage: "pt-BR",
    articleSection: params.category,
    datePublished: params.datePublished,
    dateModified: params.dateModified,
    image: {
      "@type": "ImageObject",
      url: AVELLARI_ENTITY.ogImageUrl,
      width: 1200,
      height: 630,
    },
    publisher: { "@id": AVELLARI_ENTITY.ids.organization },
    author: authorIsOrg
      ? {
          "@type": "Organization",
          "@id": AVELLARI_ENTITY.ids.editorialTeam,
          name: AVELLARI_ENTITY.editorialUnit.name,
          url: AVELLARI_ENTITY.editorialUnit.url,
        }
      : {
          "@type": "Person",
          name: params.authorName,
          ...(params.authorUrl ? { url: params.authorUrl } : {}),
        },
    ...(params.reviewerName
      ? {
          reviewedBy: {
            "@type": "Organization",
            name: params.reviewerName,
          },
        }
      : {}),
  };
}

export function buildGraphJsonLd(nodes: Array<Record<string, unknown>>) {
  return {
    "@context": "https://schema.org",
    "@graph": [buildOrganizationSchema(), buildWebsiteSchema(), ...nodes],
  };
}
