import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-XSS-Protection", value: "1; mode=block" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://www.googleadservices.com https://googleads.g.doubleclick.net https://www.google.com https://www.clarity.ms https://scripts.clarity.ms https://*.clarity.ms",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: blob: https:",
      "connect-src 'self' https:",
      "frame-src 'self' https://www.googletagmanager.com https://td.doubleclick.net",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const indexNowKey = (process.env.INDEXNOW_KEY || "").trim();

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  async redirects() {
    return [
      // Consolidate duplicate intent permanently (308) to canonical Homepage
      {
        source: "/antecipacao-de-plantoes-medicos",
        destination: "/",
        permanent: true,
      },
      // Consolidate legacy PJ slug to canonical commercial URL
      {
        source: "/antecipacao-de-recebiveis-medicos-pj",
        destination: "/antecipacao-para-medicos-pj",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    if (!indexNowKey || indexNowKey.length < 8) return [];
    return [
      {
        source: `/${indexNowKey}.txt`,
        destination: "/api/indexnow-key",
      },
    ];
  },
};

export default nextConfig;
