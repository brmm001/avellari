import { NextResponse, type NextRequest } from "next/server";
import {
  CANONICAL_HOST,
  isPrivatePath,
  isProductionIndexable,
  SITE_URL,
} from "@/lib/entity";

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get("host") || "";
  const proto = request.headers.get("x-forwarded-proto") || "https";

  // 1. Canonical Host & HTTPS enforcement in production (skip localhost/IP)
  const isLocal =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("192.168.");

  if (
    process.env.APP_ENV === "production" &&
    !isLocal &&
    SITE_URL.startsWith("https://")
  ) {
    const bareHost = host.toLowerCase();
    const targetHost = CANONICAL_HOST.toLowerCase();
    // Redirect www.domain -> canonical domain (or vice versa) and HTTP -> HTTPS
    const isVariant =
      (bareHost === `www.${targetHost}` || `www.${bareHost}` === targetHost) &&
      bareHost !== targetHost;

    if (isVariant || proto === "http") {
      const dest = new URL(`${pathname}${search}`, SITE_URL);
      return NextResponse.redirect(dest, 308);
    }
  }

  const response = NextResponse.next();

  // 2. Strict noindex on private/transactional routes AND preview/staging environments
  const isPreviewHost =
    host.endsWith(".vercel.app") ||
    host.includes("-pr-") ||
    !isProductionIndexable();

  if (isPrivatePath(pathname) || isPreviewHost) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon|opengraph-image).*)",
  ],
};
