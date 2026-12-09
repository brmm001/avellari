import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://avellari.com.br";
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/antecipacao-de-plantoes-medicos",
          "/antecipacao-de-honorarios-medicos",
          "/antecipacao-de-nota-fiscal-medica",
          "/antecipacao-de-recebiveis-medicos-pj",
          "/antecipacao-para-empresas-medicas",
        ],
        disallow: ["/admin", "/medico", "/empresas", "/api/", "/acompanhar"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
