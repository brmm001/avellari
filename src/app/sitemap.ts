import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://avellari.com.br";
  const routes = [
    "",
    "/antecipacao-de-plantoes-medicos",
    "/antecipacao-de-honorarios-medicos",
    "/antecipacao-de-nota-fiscal-medica",
    "/antecipacao-de-recebiveis-medicos-pj",
    "/antecipacao-para-empresas-medicas",
    "/politica-de-privacidade",
    "/termos-de-uso",
  ];
  return routes.map((r) => ({
    url: `${baseUrl}${r}`,
    lastModified: new Date(),
    changeFrequency: r === "" ? "daily" : "weekly",
    priority: r === "" ? 1.0 : 0.8,
  }));
}
