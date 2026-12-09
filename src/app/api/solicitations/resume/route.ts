import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { doctors, documents, solicitations, users } from "@/db/schema";
import {
  createSession,
  setSessionCookie,
  verifySecureAccessToken,
} from "@/lib/auth";
import { getRequestMetadata } from "@/lib/audit";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawToken = searchParams.get("token") || "";

  const tokenRow = await verifySecureAccessToken(rawToken);
  if (
    !tokenRow ||
    tokenRow.purpose !== "RESUME_DRAFT" ||
    !tokenRow.solicitationId
  ) {
    return NextResponse.json(
      { error: "Link de retomada inválido ou expirado." },
      { status: 401 }
    );
  }

  const [solRows, userRows] = await Promise.all([
    db
      .select()
      .from(solicitations)
      .where(eq(solicitations.id, tokenRow.solicitationId))
      .limit(1),
    db.select().from(users).where(eq(users.id, tokenRow.userId)).limit(1),
  ]);

  const sol = solRows[0];
  const user = userRows[0];
  if (!sol || !user) {
    return NextResponse.json(
      { error: "Solicitação não encontrada." },
      { status: 404 }
    );
  }

  const [docProfileRows, uploadedDocs] = await Promise.all([
    db.select().from(doctors).where(eq(doctors.id, sol.doctorId)).limit(1),
    db
      .select({
        id: documents.id,
        docType: documents.docType,
        originalFilename: documents.originalFilename,
        sizeBytes: documents.sizeBytes,
        validationStatus: documents.validationStatus,
      })
      .from(documents)
      .where(eq(documents.solicitationId, sol.id)),
  ]);

  // Restore doctor session cookie so they can continue seamlessly
  const meta = await getRequestMetadata();
  const sess = await createSession({
    userId: user.id,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
    mfaVerified: true,
  });
  await setSessionCookie(sess.token, sess.expiresAt);

  const doc = docProfileRows[0];

  return NextResponse.json({
    solicitation: {
      id: sol.id,
      protocol: sol.protocol,
      status: sol.status,
      requestedAmountCents: sol.requestedAmountCents,
      estimatedDiscountCents: sol.estimatedDiscountCents,
      estimatedCostsCents: sol.estimatedCostsCents,
      estimatedNetCents: sol.estimatedNetCents,
      expectedPaymentDate: sol.expectedPaymentDate,
      payerCompanyId: sol.payerCompanyId,
      payerNameInput: sol.payerNameInput,
      payerCnpjInput: sol.payerCnpjInput,
      personType: sol.personType,
      pjCnpj: sol.pjCnpj,
    },
    doctor: {
      fullName: user.fullName,
      email: user.email,
      cpfMasked: doc?.cpfMasked || "***.***.***-**",
      whatsapp: doc?.whatsapp || user.phone || "",
      crmNumber: doc?.crmNumber || "",
      crmUf: doc?.crmUf || "SP",
    },
    documents: uploadedDocs,
  });
}
