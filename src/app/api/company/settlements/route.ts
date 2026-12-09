import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { contracts, receivables, settlements } from "@/db/schema";
import { requireCompanySession } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";

/**
 * GET /api/company/settlements?format=csv — Export company financial reconciliation report
 */
export async function GET(request: Request) {
  const auth = await requireCompanySession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const rows = await db
    .select({
      id: settlements.id,
      contractNumber: contracts.contractNumber,
      description: receivables.description,
      dueDate: settlements.expectedDate,
      expectedCents: settlements.expectedCents,
      receivedCents: settlements.receivedCents,
      status: settlements.status,
      reconciliationReference: settlements.reconciliationReference,
    })
    .from(settlements)
    .innerJoin(contracts, eq(settlements.contractId, contracts.id))
    .innerJoin(receivables, eq(settlements.receivableId, receivables.id))
    .where(eq(settlements.payerCompanyId, auth.companyId))
    .orderBy(desc(settlements.expectedDate));

  const { searchParams } = new URL(request.url);
  if (searchParams.get("format") === "csv") {
    const header =
      "contrato,descricao,vencimento,valor_esperado_brl,valor_liquidado_brl,status,referencia\n";
    const lines = rows
      .map((r) =>
        [
          r.contractNumber,
          `"${r.description.replace(/"/g, '""')}"`,
          r.dueDate,
          (r.expectedCents / 100).toFixed(2),
          (r.receivedCents / 100).toFixed(2),
          r.status,
          r.reconciliationReference || "",
        ].join(",")
      )
      .join("\n");
    return new NextResponse(header + lines, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="avellari-conciliacao-empresa.csv"',
      },
    });
  }

  return NextResponse.json({ settlements: rows });
}

const informPaymentSchema = z.object({
  settlementId: z.string().uuid(),
  reconciliationReference: z.string().min(3).max(120),
  notes: z.string().max(400).optional(),
});

/**
 * POST /api/company/settlements — Company informs liquidation reference for Avellari treasury reconciliation.
 */
export async function POST(request: Request) {
  const auth = await requireCompanySession({
    allowedRoles: ["COMPANY_ADMIN", "COMPANY_FINANCE"],
  });
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const body = await request.json();
  const parsed = informPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe a referência do pagamento realizado." },
      { status: 400 }
    );
  }

  const updated = await db
    .update(settlements)
    .set({
      reconciliationReference: parsed.data.reconciliationReference.trim(),
      notes: parsed.data.notes?.trim() || "Comprovante de liquidação informado pelo pagador; aguardando conciliação final da tesouraria.",
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(settlements.id, parsed.data.settlementId),
        eq(settlements.payerCompanyId, auth.companyId)
      )
    )
    .returning();

  if (!updated[0]) {
    return NextResponse.json(
      { error: "Registro de liquidação não encontrado para esta empresa." },
      { status: 404 }
    );
  }

  await writeAuditLog({
    actorUserId: auth.session.user.id,
    actorRole: auth.session.user.role,
    entityType: "SETTLEMENT",
    entityId: updated[0].id,
    action: "COMPANY_PAYMENT_REFERENCE_SUBMITTED",
    after: { reconciliationReference: updated[0].reconciliationReference },
  });

  return NextResponse.json({ settlement: updated[0] });
}
