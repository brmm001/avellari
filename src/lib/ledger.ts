import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { ledgerAccounts, ledgerEntries, ledgerTransactions } from "@/db/schema";

export const LEDGER_ACCOUNT_CODES = {
  RECEIVABLES_CEDED: "1.1.01", // Asset: Direitos creditórios cedidos a liquidar (carteira parceiro)
  SETTLEMENT_CLEARING: "1.1.02", // Asset: Liquidações confirmadas em trânsito/parceiro
  COMMISSION_RECEIVABLE: "1.1.03", // Asset: Comissões Avellari a receber
  FUNDING_PARTNER_LIABILITY: "2.1.01", // Liability: Funding alocado por parceiro financeiro
  DOCTOR_DISBURSEMENT_PAYABLE: "2.1.02", // Liability: Desembolsos a pagar / liquidados ao médico
  IOF_TAX_LIABILITY: "2.1.03", // Liability: IOF e tributos retidos/repassados
  AVELLARI_COMMISSION_REV: "4.1.01", // Revenue: Receita de comissão/originação Avellari
  FUNDING_DISCOUNT_REV: "4.1.02", // Revenue: Receita de deságio do financiador
  DEFAULT_LOSS_EXPENSE: "5.1.01", // Expense: Provisão para perdas / inadimplência
} as const;

export interface LedgerEntryInput {
  accountCode: string;
  direction: "DEBIT" | "CREDIT";
  amountCents: number;
}

export function validateDoubleEntryBalance(entries: LedgerEntryInput[]): void {
  if (entries.length < 2) {
    throw new Error("Uma transação contábil exige ao menos dois lançamentos.");
  }
  let debits = 0;
  let credits = 0;
  for (const e of entries) {
    if (!Number.isInteger(e.amountCents) || e.amountCents <= 0) {
      throw new Error(
        `Valor de lançamento contábil inválido (${e.amountCents}) para conta ${e.accountCode}.`
      );
    }
    if (e.direction === "DEBIT") debits += e.amountCents;
    else credits += e.amountCents;
  }
  if (debits !== credits) {
    throw new Error(
      `Partidas dobradas desbalanceadas: débitos (${debits}) != créditos (${credits}).`
    );
  }
}

export async function postLedgerTransaction(params: {
  referenceType:
    | "DISBURSEMENT"
    | "SETTLEMENT"
    | "COMMISSION"
    | "ADJUSTMENT"
    | "REVERSAL"
    | "DEFAULT_PROVISION";
  referenceId: string;
  description: string;
  idempotencyKey: string;
  entries: LedgerEntryInput[];
  createdBy?: string | null;
  reversesTransactionId?: string | null;
}) {
  validateDoubleEntryBalance(params.entries);

  // Idempotent lookup first
  const existing = await db
    .select()
    .from(ledgerTransactions)
    .where(eq(ledgerTransactions.idempotencyKey, params.idempotencyKey))
    .limit(1);
  if (existing[0]) {
    return { transaction: existing[0], idempotentHit: true };
  }

  // Resolve account codes -> IDs
  const allAccounts = await db.select().from(ledgerAccounts);
  const byCode = new Map(allAccounts.map((a) => [a.code, a.id]));

  for (const e of params.entries) {
    if (!byCode.has(e.accountCode)) {
      throw new Error(`Conta contábil não encontrada: ${e.accountCode}`);
    }
  }

  return db.transaction(async (tx) => {
    const [createdTx] = await tx
      .insert(ledgerTransactions)
      .values({
        referenceType: params.referenceType,
        referenceId: params.referenceId,
        description: params.description,
        idempotencyKey: params.idempotencyKey,
        reversesTransactionId: params.reversesTransactionId ?? null,
        createdBy: params.createdBy ?? null,
      })
      .returning();

    await tx.insert(ledgerEntries).values(
      params.entries.map((e) => ({
        transactionId: createdTx.id,
        accountId: byCode.get(e.accountCode)!,
        direction: e.direction,
        amountCents: e.amountCents,
      }))
    );

    return { transaction: createdTx, idempotentHit: false };
  });
}

/**
 * Posts balanced double-entry entries upon confirmed partner disbursement to the doctor.
 * Debit: Receivables Ceded (nominal)
 * Credit: Funding Partner Liability (net + funding cost) — or exact breakdown:
 *   Credit Funding Partner Liability = netCents (disbursed by partner directly to doctor)
 *   Credit Funding Discount Rev = discountCents - avellariCommissionCents (if > 0)
 *   Credit Avellari Commission Rev = avellariCommissionCents
 *   Credit IOF Tax Liability = iofCents + otherFeesCents
 * Total Credits === nominalCents === Total Debits!
 */
export async function postDisbursementLedger(params: {
  disbursementId: string;
  contractNumber: string;
  nominalCents: number;
  netCents: number;
  discountCents: number;
  iofCents: number;
  otherFeesCents: number;
  avellariCommissionCents: number;
  createdBy?: string | null;
}) {
  const totalCosts = params.nominalCents - params.netCents;
  const safeCommission = Math.min(params.avellariCommissionCents, params.discountCents);
  const partnerSpread = Math.max(0, totalCosts - safeCommission - params.iofCents);

  const entries: LedgerEntryInput[] = [
    {
      accountCode: LEDGER_ACCOUNT_CODES.RECEIVABLES_CEDED,
      direction: "DEBIT",
      amountCents: params.nominalCents,
    },
    {
      accountCode: LEDGER_ACCOUNT_CODES.FUNDING_PARTNER_LIABILITY,
      direction: "CREDIT",
      amountCents: params.netCents,
    },
  ];

  if (safeCommission > 0) {
    entries.push({
      accountCode: LEDGER_ACCOUNT_CODES.AVELLARI_COMMISSION_REV,
      direction: "CREDIT",
      amountCents: safeCommission,
    });
  }
  if (partnerSpread > 0) {
    entries.push({
      accountCode: LEDGER_ACCOUNT_CODES.FUNDING_DISCOUNT_REV,
      direction: "CREDIT",
      amountCents: partnerSpread,
    });
  }
  if (params.iofCents > 0) {
    entries.push({
      accountCode: LEDGER_ACCOUNT_CODES.IOF_TAX_LIABILITY,
      direction: "CREDIT",
      amountCents: params.iofCents,
    });
  }

  return postLedgerTransaction({
    referenceType: "DISBURSEMENT",
    referenceId: params.disbursementId,
    description: `Desembolso confirmado — Contrato ${params.contractNumber}`,
    idempotencyKey: `disbursement:${params.disbursementId}`,
    entries,
    createdBy: params.createdBy,
  });
}

export async function postSettlementLedger(params: {
  settlementId: string;
  contractNumber: string;
  receivedCents: number;
  createdBy?: string | null;
}) {
  return postLedgerTransaction({
    referenceType: "SETTLEMENT",
    referenceId: params.settlementId,
    description: `Liquidação conciliada pelo pagador — Contrato ${params.contractNumber}`,
    idempotencyKey: `settlement:${params.settlementId}`,
    entries: [
      {
        accountCode: LEDGER_ACCOUNT_CODES.SETTLEMENT_CLEARING,
        direction: "DEBIT",
        amountCents: params.receivedCents,
      },
      {
        accountCode: LEDGER_ACCOUNT_CODES.RECEIVABLES_CEDED,
        direction: "CREDIT",
        amountCents: params.receivedCents,
      },
    ],
    createdBy: params.createdBy,
  });
}

export async function getTrialBalance() {
  const rows = await db.execute<{
    code: string;
    name: string;
    account_type: string;
    total_debit_cents: string;
    total_credit_cents: string;
  }>(sql`
    SELECT
      a.code,
      a.name,
      a.account_type,
      COALESCE(SUM(CASE WHEN e.direction = 'DEBIT' THEN e.amount_cents ELSE 0 END), 0)::bigint AS total_debit_cents,
      COALESCE(SUM(CASE WHEN e.direction = 'CREDIT' THEN e.amount_cents ELSE 0 END), 0)::bigint AS total_credit_cents
    FROM ledger_accounts a
    LEFT JOIN ledger_entries e ON e.account_id = a.id
    GROUP BY a.id, a.code, a.name, a.account_type
    ORDER BY a.code ASC
  `);

  return rows.rows.map((r) => {
    const totalDebitCents = Number(r.total_debit_cents);
    const totalCreditCents = Number(r.total_credit_cents);
    const balanceCents =
      r.account_type === "ASSET" || r.account_type === "EXPENSE"
        ? totalDebitCents - totalCreditCents
        : totalCreditCents - totalDebitCents;
    return {
      code: r.code,
      name: r.name,
      accountType: r.account_type,
      totalDebitCents,
      totalCreditCents,
      balanceCents,
    };
  });
}
