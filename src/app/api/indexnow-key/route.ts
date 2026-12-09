import { NextResponse } from "next/server";
import { getIndexNowKey } from "@/lib/indexnow";

export async function GET() {
  const key = getIndexNowKey();
  if (!key) {
    return new NextResponse("IndexNow key not configured.", { status: 404 });
  }
  return new NextResponse(key, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
