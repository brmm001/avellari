import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "avellari — Inteligência financeira para médicos",
    short_name: "avellari",
    description:
      "Seu trabalho. Seu dinheiro. Seu tempo. Antecipação de recebíveis de plantões e honorários médicos.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F1EA",
    theme_color: "#12382F",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
