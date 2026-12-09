import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  auditLogs,
  integrationJobs,
  lgpdRequests,
  solicitations,
  webhookEvents,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/auth";
import { getTrialBalance } from "@/lib/ledger";
import {
  getIntegrationStatusSummary,
  processRetryableIntegrationJobs,
} from "@/lib/integrations";

export async function GET(request: Request) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("export") === "solicitations-csv") {
    const rows = await db
      .select()
      .from(solicitations)
      .orderBy(desc(solicitations.createdAt))
      .limit(500);
    const header =
      "protocolo,status,pagador,tipo,valor_solicitado_brl,liquido_estimado_brl,vencimento,risco,utm_source,criado_em\n";
    const body = rows
      .map((r) =>
        [
          r.protocol,
          r.status,
          `"${r.payerNameInput.replace(/"/g, '""')}"`,
          r.personType,
          (r.requestedAmountCents / 100).toFixed(2),
          (r.estimatedNetCents / 100).toFixed(2),
          r.expectedPaymentDate,
          r.riskLevel,
          r.utmSource || "",
          r.createdAt.toISOString(),
        ].join(",")
      )
      .join("\n");
    return new NextResponse(header + body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="avellari-relatorio-solicitacoes.csv"',
      },
    });
  }

  if (searchParams.get("export") === "trial-balance-csv") {
    const tb = await getTrialBalance();
    const header = "codigo,conta,tipo,debitos_brl,creditos_brl,saldo_brl\n";
    const body = tb
      .map((r) =>
        [
          r.code,
          `"${r.name}"`,
          r.accountType,
          (r.totalDebitCents / 100).toFixed(2),
          (r.totalCreditCents / 100).toFixed(2),
          (r.balanceCents / 100).toFixed(2),
        ].join(",")
      )
      .join("\n");
    return new NextResponse(header + body, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="avellari-balancete-razao.csv"',
      },
    });
  }

  const [logs, lgpdList, jobs, webhooks, integrationSummary, trialBalance] =
    await Promise.all([
      db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(150),
      db
        .select()
        .from(lgpdRequests)
        .orderBy(desc(lgpdRequests.createdAt))
        .limit(50),
      db
        .select()
        .from(integrationJobs)
        .orderBy(desc(integrationJobs.createdAt))
        .limit(80),
      db
        .select()
        .from(webhookEvents)
        .orderBy(desc(webhookEvents.receivedAt))
        .limit(50),
      getIntegrationStatusSummary(),
      getTrialBalance(),
    ]);

  return NextResponse.json({
    auditLogs: logs,
    lgpdRequests: lgpdList,
    integrationJobs: jobs,
    webhookEvents: webhooks,
    integrations: integrationSummary,
    trialBalance,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminSession({
    allowedRoles: ["ADMIN", "COMPLIANCE"],
  });
  if (!auth.ok) {
    return NextResponse.json(
      { error: auth.error, code: auth.code },
      { status: auth.status }
    );
  }

  const body = await request.json();
  if (body.action === "PROCESS_JOBS") {
    const result = await processRetryableIntegrationJobs();
    return NextResponse.json({ ok: true, result });
  }
  if (body.action === "RESOLVE_LGPD" && typeof body.requestId === "string") {
    await db
      .update(lgpdRequests)
      .set({
        status: body.status || "COMPLETED",
        notes: body.notes || null,
        resolvedBy: auth.session.user.id,
        resolvedAt: new Date(),
      })
      .where(eq(lgpdRequests.id, body.requestId));
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Ação inválida." }, { status: 400 });
}
