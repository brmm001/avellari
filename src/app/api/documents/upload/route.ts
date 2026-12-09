import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { doctors, documents, solicitations } from "@/db/schema";
import { getCurrentSession, isAdminRole, isCompanyRole } from "@/lib/auth";
import {
  extractDocumentSuggestions,
  uploadPrivateDocument,
  validateFileMagicBytes,
} from "@/lib/storage";
import { writeAuditLog } from "@/lib/audit";

const VALID_DOC_TYPES = new Set([
  "INVOICE",
  "PAY_STATEMENT",
  "SHIFT_SCHEDULE",
  "COMPLETION_PROOF",
  "SERVICE_CONTRACT",
  "IDENTITY",
  "BANK_PROOF",
  "PAYMENT_RECEIPT",
  "OTHER",
]);

export async function POST(request: Request) {
  try {
    const session = await getCurrentSession();
    if (!session) {
      return NextResponse.json(
        { error: "Sessão necessária para envio seguro de documentos." },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const docTypeRaw = String(formData.get("docType") || "INVOICE").toUpperCase();
    const solicitationIdRaw = formData.get("solicitationId");
    const solicitationId =
      typeof solicitationIdRaw === "string" && solicitationIdRaw.length > 0
        ? solicitationIdRaw
        : null;

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Selecione um arquivo válido para envio." },
        { status: 400 }
      );
    }

    const docType = VALID_DOC_TYPES.has(docTypeRaw) ? docTypeRaw : "OTHER";
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const check = validateFileMagicBytes(buffer, file.type);
    if (!check.valid) {
      return NextResponse.json(
        { error: check.reason || "Arquivo inválido." },
        { status: 400 }
      );
    }

    let doctorId: string | null = null;
    let companyId: string | null = session.user.companyId;

    if (session.user.role === "DOCTOR") {
      const docRows = await db
        .select({ id: doctors.id })
        .from(doctors)
        .where(eq(doctors.userId, session.user.id))
        .limit(1);
      doctorId = docRows[0]?.id ?? null;

      if (solicitationId && doctorId) {
        const solCheck = await db
          .select({ id: solicitations.id })
          .from(solicitations)
          .where(
            and(
              eq(solicitations.id, solicitationId),
              eq(solicitations.doctorId, doctorId)
            )
          )
          .limit(1);
        if (!solCheck[0]) {
          return NextResponse.json(
            { error: "Solicitação não pertence ao usuário autenticado." },
            { status: 403 }
          );
        }
      }
    } else if (!isAdminRole(session.user.role) && !isCompanyRole(session.user.role)) {
      return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
    }

    const prefix = solicitationId
      ? `solicitations/${solicitationId}`
      : doctorId
        ? `doctors/${doctorId}`
        : companyId
          ? `companies/${companyId}`
          : "internal";

    const uploaded = await uploadPrivateDocument({
      buffer,
      mimeType: file.type,
      originalFilename: file.name,
      prefix,
    });

    const suggestions = extractDocumentSuggestions(
      buffer,
      file.type,
      file.name
    );

    const [created] = await db
      .insert(documents)
      .values({
        solicitationId,
        doctorId,
        companyId,
        uploadedByUserId: session.user.id,
        docType,
        originalFilename: file.name.slice(0, 200),
        mimeType: file.type,
        sizeBytes: buffer.length,
        sha256Hash: uploaded.sha256Hash,
        storageBucket: uploaded.storageBucket,
        storageKey: uploaded.storageKey,
        extractedSuggestionsJson: suggestions,
        validationStatus: "PENDING",
      })
      .returning();

    // If solicitation was DOCS_PENDING and doctor uploaded a doc, advance to NEW for review
    if (solicitationId && session.user.role === "DOCTOR") {
      await db
        .update(solicitations)
        .set({ status: "NEW", updatedAt: new Date() })
        .where(
          and(
            eq(solicitations.id, solicitationId),
            eq(solicitations.status, "DOCS_PENDING")
          )
        );
    }

    await writeAuditLog({
      actorUserId: session.user.id,
      actorRole: session.user.role,
      entityType: "DOCUMENT",
      entityId: created.id,
      action: "DOCUMENT_UPLOADED",
      after: {
        docType: created.docType,
        sizeBytes: created.sizeBytes,
        sha256Hash: created.sha256Hash,
        solicitationId,
      },
    });

    return NextResponse.json({
      document: {
        id: created.id,
        docType: created.docType,
        originalFilename: created.originalFilename,
        mimeType: created.mimeType,
        sizeBytes: created.sizeBytes,
        validationStatus: created.validationStatus,
        extractedSuggestions: suggestions,
        createdAt: created.createdAt,
      },
    });
  } catch (err) {
    console.error("Upload document error:", err);
    return NextResponse.json(
      { error: "Erro ao armazenar documento com segurança." },
      { status: 500 }
    );
  }
}
