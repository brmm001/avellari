import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { doctors, documents } from "@/db/schema";
import {
  getCurrentSession,
  isAdminRole,
  isCompanyRole,
} from "@/lib/auth";
import {
  downloadPrivateDocumentBytes,
  getPrivateDocumentSignedUrl,
} from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Autenticação obrigatória para acessar documentos privados." },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.id, id))
    .limit(1);
  const doc = rows[0];
  if (!doc) {
    return NextResponse.json({ error: "Documento não encontrado." }, { status: 404 });
  }

  // Strict RBAC & tenant isolation check
  let authorized = false;
  if (isAdminRole(session.user.role)) {
    if (!session.mfaVerifiedAt) {
      return NextResponse.json(
        { error: "Verificação MFA obrigatória para visualizar documentos." },
        { status: 403 }
      );
    }
    authorized = true;
  } else if (session.user.role === "DOCTOR") {
    const docProfile = await db
      .select({ id: doctors.id })
      .from(doctors)
      .where(eq(doctors.userId, session.user.id))
      .limit(1);
    authorized =
      doc.uploadedByUserId === session.user.id ||
      (Boolean(docProfile[0]) && doc.doctorId === docProfile[0].id);
  } else if (isCompanyRole(session.user.role) && session.user.companyId) {
    authorized = doc.companyId === session.user.companyId;
  }

  if (!authorized) {
    return NextResponse.json(
      { error: "Você não tem permissão para acessar este documento." },
      { status: 403 }
    );
  }

  await writeAuditLog({
    actorUserId: session.user.id,
    actorRole: session.user.role,
    entityType: "DOCUMENT",
    entityId: doc.id,
    action: "DOCUMENT_ACCESSED",
  });

  const { searchParams } = new URL(request.url);
  if (searchParams.get("mode") === "signed-url") {
    const url = await getPrivateDocumentSignedUrl({
      storageBucket: doc.storageBucket,
      storageKey: doc.storageKey,
      expiresInSeconds: 300, // 5 min expiring link
    });
    if (url) {
      return NextResponse.json({ url, expiresInSeconds: 300 });
    }
  }

  const bytes = await downloadPrivateDocumentBytes({
    storageBucket: doc.storageBucket,
    storageKey: doc.storageKey,
  });

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers: {
      "Content-Type": doc.mimeType,
      "Content-Disposition": `inline; filename="${doc.originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_")}"`,
      "Cache-Control": "no-store, private",
    },
  });
}
