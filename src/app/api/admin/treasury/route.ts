import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  contracts,
  disbursements,
  financialPartners,
  ledgerEntries,
  ledgerTransactions,
  offers,
  receivables,
  settlements,
  solicitations,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import {
  getTrialBalance,
  postDisbursementLedger,
  postSettlementLedger,
} from "@/lib/ledger";
import { writeAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const [disbRows, settRows, trialBalance, recentLedger, partners] =
    await Promise.all([
      db
        .select({
          disbursement: disbursements,
          contractNumber: contracts.contractNumber,
          protocol: solicitations.protocol,
          payerName: solicitations.payerNameInput,
          partnerName: financialPartners.name,
          bankSnapshotMasked: contracts.bankSnapshotMasked,
        })
        .from(disbursements)
        .innerJoin(contracts, eq(disbursements.contractId, contracts.id))
        .innerJoin(solicitations, eq(disbursements.solicitationId, solicitations.id))
        .innerJoin(
          financialPartners,
          eq(disbursements.financialPartnerId, financialPartners.id)
        )
        .orderBy(desc(disbursements.createdAt))
        .limit(100),
      db
        .select({
          settlement: settlements,
          contractNumber: contracts.contractNumber,
          description: receivables.description,
          payerName: receivables.payerName,
        })
        .from(settlements)
        .innerJoin(contracts, eq(settlements.contractId, contracts.id))
        .innerJoin(receivables, eq(settlements.receivableId, receivables.id))
        .orderBy(desc(settlements.expectedDate))
        .limit(100),
      getTrialBalance(),
      db
        .select({
          tx: ledgerTransactions,
          entriesCount: sql<number>`(SELECT count(*)::int FROM ledger_entries e WHERE e.transaction_id = ${ledgerTransactions.id})`,
        })
        .from(ledgerTransactions)
        .orderBy(desc(ledgerTransactions.createdAt))
        .limit(40),
      db.select().from(financialPartners),
    ]);

  // Also load entries for recent transactions
  const recentTxIds = recentLedger.map((r) => r.tx.id);
  const recentEntries =
    recentTxIds.length > 0
      ? await db.select().from(ledgerEntries).orderBy(desc(ledgerEntries.createdAt)).limit(200)
      : [];

  return NextResponse.json({
    disbursements: disbRows.map((d) => ({
      ...d.disbursement,
      contractNumber: d.contractNumber,
      protocol: d.protocol,
      payerName: d.payerName,
      partnerName: d.partnerName,
      bankSnapshotMasked: d.bankSnapshotMasked,
    })),
    settlements: settRows.map((s) => ({
      ...s.settlement,
      contractNumber: s.contractNumber,
      description: s.description,
      payerName: s.payerName,
    })),
    partners,
    trialBalance,
    recentLedger: recentLedger.map((r) => ({
      ...r.tx,
      entries: recentEntries.filter((e) => e.transactionId === r.tx.id),
    })),
  });
}

const treasuryActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("CONFIRM_DISBURSEMENT"),
    disbursementId: z.string().uuid(),
    externalReference: z
      .string()
      .min(4, "Informe o código/comprovante bancário do desembolso.")
      .max(120),
    sourceType: z
      .enum(["MANUAL_BANK_RECEIPT", "BAAS_WEBHOOK"])
      .default("MANUAL_BANK_RECEIPT"),
  }),
  z.object({
    action: z.literal("RECONCILE_SETTLEMENT"),
    settlementId: z.string().uuid(),
    receivedCents: z.number().int().positive(),
    reconciliationReference: z.string().min(3).max(120),
    notes: z.string().max(400).optional(),
  }),
  z.object({
    action: z.literal("MARK_OVERDUE"),
    settlementId: z.string().uuid(),
    status: z.enum(["OVERDUE", "DEFAULTED"]),
    notes: z.string().max(400).optional(),
  }),
]);

export async function POST(request: Request) {
  const auth = await requireAdminSession({
    allowedRoles: ["ADMIN", "TREASURY"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const body = await request.json();
  const parsed = treasuryActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Dados de tesouraria inválidos." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const now = new Date();

  if (data.action === "CONFIRM_DISBURSEMENT") {
    const disbRows = await db
      .select()
      .from(disbursements)
      .where(eq(disbursements.id, data.disbursementId))
      .limit(1);
    const disb = disbRows[0];
    if (!disb) {
      return NextResponse.json(
        { error: "Desembolso não encontrado." },
        { status: 404 }
      );
    }
    if (disb.status === "CONFIRMED") {
      return NextResponse.json(
        { error: "Este desembolso já foi confirmado anteriormente." },
        { status: 409 }
      );
    }

    const [ctrRows, offerRows] = await Promise.all([
      db.select().from(contracts).where(eq(contracts.id, disb.contractId)).limit(1),
      db
        .select()
        .from(offers)
        .where(eq(offers.solicitationId, disb.solicitationId))
        .limit(10),
    ]);
    const ctr = ctrRows[0];
    const acceptedOffer = offerRows.find((o) => o.id === ctr?.offerId);
    if (!ctr || !acceptedOffer) {
      return NextResponse.json(
        { error: "Contrato ou oferta aceita não encontrados." },
        { status: 404 }
      );
    }

    await db.transaction(async (tx) => {
      await tx
        .update(disbursements)
        .set({
          status: "CONFIRMED",
          sourceType: data.sourceType,
          externalReference: data.externalReference.trim(),
          confirmedByUserId: auth.session.user.id,
          confirmedAt: now,
        })
        .where(eq(disbursements.id, disb.id));

      await tx
        .update(contracts)
        .set({ status: "DISBURSED" })
        .where(eq(contracts.id, ctr.id));

      await tx
        .update(solicitations)
        .set({ status: "PAID", updatedAt: now })
        .where(eq(solicitations.id, disb.solicitationId));

      await tx
        .update(receivables)
        .set({ status: "PAID_TO_DOCTOR", updatedAt: now })
        .where(eq(receivables.solicitationId, disb.solicitationId));

      await tx
        .update(financialPartners)
        .set({
          allocatedCents: sql`${financialPartners.allocatedCents} + ${acceptedOffer.netCents}`,
          updatedAt: now,
        })
        .where(eq(financialPartners.id, disb.financialPartnerId));
    });

    const ledgerRes = await postDisbursementLedger({
      disbursementId: disb.id,
      contractNumber: ctr.contractNumber,
      nominalCents: acceptedOffer.nominalCents,
      netCents: acceptedOffer.netCents,
      discountCents: acceptedOffer.discountCents,
      iofCents: acceptedOffer.iofCents,
      otherFeesCents: acceptedOffer.otherFeesCents,
      avellariCommissionCents: acceptedOffer.avellariCommissionCents,
      createdBy: auth.session.user.id,
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "DISBURSEMENT",
      entityId: disb.id,
      action: "DISBURSEMENT_CONFIRMED",
      after: {
        externalReference: data.externalReference,
        ledgerTransactionId: ledgerRes.transaction.id,
      },
    });

    return NextResponse.json({
      ok: true,
      ledgerTransactionId: ledgerRes.transaction.id,
    });
  }

  if (data.action === "RECONCILE_SETTLEMENT") {
    const settRows = await db
      .select()
      .from(settlements)
      .where(eq(settlements.id, data.settlementId))
      .limit(1);
    const sett = settRows[0];
    if (!sett) {
      return NextResponse.json(
        { error: "Liquidação não encontrada." },
        { status: 404 }
      );
    }
    if (sett.status === "SETTLED") {
      return NextResponse.json(
        { error: "Esta liquidação já foi conciliada integralmente." },
        { status: 409 }
      );
    }

    const ctrRows = await db
      .select()
      .from(contracts)
      .where(eq(contracts.id, sett.contractId))
      .limit(1);
    const ctr = ctrRows[0];
    if (!ctr) {
      return NextResponse.json({ error: "Contrato não encontrado." }, { status: 404 });
    }

    const totalReceived = sett.receivedCents + data.receivedCents;
    const isFullySettled = totalReceived >= sett.expectedCents;

    await db.transaction(async (tx) => {
      await tx
        .update(settlements)
        .set({
          receivedCents: totalReceived,
          status: isFullySettled ? "SETTLED" : "PARTIAL",
          settledAt: isFullySettled ? now : sett.settledAt,
          reconciliationReference: data.reconciliationReference.trim(),
          reconciledByUserId: auth.session.user.id,
          notes: data.notes?.trim() || sett.notes,
          updatedAt: now,
        })
        .where(eq(settlements.id, sett.id));

      if (isFullySettled) {
        await tx
          .update(receivables)
          .set({ status: "SETTLED", updatedAt: now })
          .where(eq(receivables.id, sett.receivableId));

        // Check if all settlements for this contract are now SETTLED
        const siblings = await tx
          .select()
          .from(settlements)
          .where(eq(settlements.contractId, ctr.id));
        const allSettled = siblings.every((s) =>
          s.id === sett.id ? true : s.status === "SETTLED"
        );
        if (allSettled) {
          await tx
            .update(contracts)
            .set({ status: "SETTLED" })
            .where(eq(contracts.id, ctr.id));
          await tx
            .update(solicitations)
            .set({ status: "SETTLED", updatedAt: now })
            .where(eq(solicitations.id, ctr.solicitationId));
        }
      }
    });

    const ledgerRes = await postSettlementLedger({
      settlementId: `${sett.id}:${data.reconciliationReference.trim()}`,
      contractNumber: ctr.contractNumber,
      receivedCents: data.receivedCents,
      createdBy: auth.session.user.id,
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "SETTLEMENT",
      entityId: sett.id,
      action: "SETTLEMENT_RECONCILED",
      after: {
        receivedCents: data.receivedCents,
        totalReceived,
        status: isFullySettled ? "SETTLED" : "PARTIAL",
        ledgerTransactionId: ledgerRes.transaction.id,
      },
    });

    return NextResponse.json({
      ok: true,
      fullySettled: isFullySettled,
      ledgerTransactionId: ledgerRes.transaction.id,
    });
  }

  if (data.action === "MARK_OVERDUE") {
    await db
      .update(settlements)
      .set({
        status: data.status,
        notes: data.notes?.trim() || "Marcado em gestão de cobrança.",
        updatedAt: now,
      })
      .where(eq(settlements.id, data.settlementId));

    if (data.status === "DEFAULTED") {
      const s = (
        await db
          .select()
          .from(settlements)
          .where(eq(settlements.id, data.settlementId))
          .limit(1)
      )[0];
      if (s) {
        await db
          .update(receivables)
          .set({ status: "DEFAULTED", updatedAt: now })
          .where(eq(receivables.id, s.receivableId));
      }
    }

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      actorRole: auth.session.user.role,
      entityType: "SETTLEMENT",
      entityId: data.settlementId,
      action: `MARKED_${data.status}`,
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
