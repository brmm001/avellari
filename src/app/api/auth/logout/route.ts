import { NextResponse } from "next/server";
import { getCurrentSession, revokeCurrentSession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

export async function POST() {
  const session = await getCurrentSession();
  if (session) {
    await writeAuditLog({
      actorUserId: session.user.id,
      actorRole: session.user.role,
      entityType: "USER",
      entityId: session.user.id,
      action: "LOGOUT",
    });
  }
  await revokeCurrentSession();
  return NextResponse.json({ ok: true });
}
