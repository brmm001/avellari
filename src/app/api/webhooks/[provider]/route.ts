import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import {
  contracts,
  disbursements,
  offers,
  receivables,
  solicitations,
  webhookEvents,
} from "@/db/schema";
import { verifyWebhookSignature } from "@/lib/crypto";
import { postDisbursementLedger } from "@/lib/ledger";
import { writeAuditLog } from "@/lib/audit";

/**
 * POST /api/webhooks/[provider]
 * Authenticated HMAC-SHA256 webhook receiver with strict idempotency.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const rawBody = await request.text();
  const signature = request.headers.get("x-avellari-signature") || "";
  const signatureValid = verifyWebhookSignature(rawBody, signature);

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  const eventId = String(payload.eventId || payload.id || "");
  if (!eventId) {
    return NextResponse.json({ error: "eventId obrigatório." }, { status: 400 });
  }

  const idempotencyKey = `${provider}:${eventId}`;
  const existing = await db
    .select()
    .from(webhookEvents)
    .where(eq(webhookEvents.idempotencyKey, idempotencyKey))
    .limit(1);

  if (existing[0]) {
    return NextResponse.json({
      ok: true,
      idempotent: true,
      status: existing[0].processedStatus,
    });
  }

  const [eventRow] = await db
    .insert(webhookEvents)
    .values({
      provider,
      eventId,
      idempotencyKey,
      signatureValid,
      payloadJson: payload,
      processedStatus: signatureValid ? "RECEIVED" : "FAILED",
      errorMessage: signatureValid ? null : "Assinatura HMAC inválida.",
    })
    .returning();

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Assinatura do webhook inválida." },
      { status: 401 }
    );
  }

  try {
    // Handle authenticated BaaS disbursement confirmation event
    if (
      provider === "baas" &&
      payload.eventType === "DISBURSEMENT_CONFIRMED" &&
      typeof payload.disbursementId === "string"
    ) {
      const disbRows = await db
        .select()
        .from(disbursements)
        .where(eq(disbursements.id, payload.disbursementId))
        .limit(1);
      const disb = disbRows[0];

      if (disb && disb.status !== "CONFIRMED") {
        const [ctrRows, offerRows] = await Promise.all([
          db
            .select()
            .from(contracts)
            .where(eq(contracts.id, disb.contractId))
            .limit(1),
          db
            .select()
            .from(offers)
            .where(eq(offers.solicitationId, disb.solicitationId))
            .limit(1),
        ]);
        const ctr = ctrRows[0];
        const off = offerRows[0];

        if (ctr && off) {
          const now = new Date();
          await db.transaction(async (tx) => {
            await tx
              .update(disbursements)
              .set({
                status: "CONFIRMED",
                sourceType: "BAAS_WEBHOOK",
                externalReference: String(payload.bankReference || eventId),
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
          });

          await postDisbursementLedger({
            disbursementId: disb.id,
            contractNumber: ctr.contractNumber,
            nominalCents: off.nominalCents,
            netCents: off.netCents,
            discountCents: off.discountCents,
            iofCents: off.iofCents,
            otherFeesCents: off.otherFeesCents,
            avellariCommissionCents: off.avellariCommissionCents,
          });
        }
      }
    }

    await db
      .update(webhookEvents)
      .set({ processedStatus: "PROCESSED", processedAt: new Date() })
      .where(eq(webhookEvents.id, eventRow.id));

    await writeAuditLog({
      actorRole: "WEBHOOK",
      entityType: "WEBHOOK_EVENT",
      entityId: eventRow.id,
      action: `WEBHOOK_${provider.toUpperCase()}_PROCESSED`,
      after: { eventId },
    });

    return NextResponse.json({ ok: true, processed: true });
  } catch (err) {
    await db
      .update(webhookEvents)
      .set({
        processedStatus: "FAILED",
        errorMessage: err instanceof Error ? err.message : "Erro ao processar webhook",
      })
      .where(eq(webhookEvents.id, eventRow.id));
    return NextResponse.json(
      { error: "Falha ao processar evento." },
      { status: 500 }
    );
  }
}
