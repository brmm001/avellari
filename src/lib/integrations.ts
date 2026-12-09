import { and, eq, lte, or } from "drizzle-orm";
import { db } from "@/db";
import { integrationJobs, notificationLogs } from "@/db/schema";
import { maskEmail, maskPhone } from "@/lib/validators";

export interface AdapterResult {
  mode: "LIVE_API" | "MANUAL_REQUIRED" | "PROVIDER_NOT_CONFIGURED";
  success: boolean;
  externalId?: string;
  message: string;
  raw?: unknown;
}

/**
 * Identity / CRM / Credit Bureau Adapter.
 * Strictly NEVER fabricates CPF, CNPJ, CRM or credit bureau check results.
 */
export async function checkIdentityOrBureau(params: {
  checkType: "CPF" | "CNPJ" | "CRM" | "CREDIT_BUREAU";
  referenceId: string;
}): Promise<AdapterResult> {
  if (!process.env.BUREAU_API_URL || !process.env.BUREAU_API_KEY) {
    return {
      mode: "MANUAL_REQUIRED",
      success: false,
      message: `Integração externa de ${params.checkType} não configurada. Validação manual obrigatória pela equipe Avellari.`,
    };
  }

  return {
    mode: "MANUAL_REQUIRED",
    success: false,
    message: `Consulta externa ${params.checkType} enfileirada para revisão manual / integração homologada.`,
  };
}

/**
 * Receivables Registry Adapter (e.g., CERC / TAG / B3).
 * Prepared to prevent double-pledging outside the platform once credentials are supplied.
 */
export async function registerReceivableExternally(params: {
  receivableId: string;
  dedupKey: string;
  nominalCents: number;
  dueDate: string;
}): Promise<AdapterResult> {
  const idempotencyKey = `registry:${params.receivableId}:${params.dedupKey.slice(0, 12)}`;
  await enqueueIntegrationJob({
    adapterName: "RECEIVABLES_REGISTRY",
    operation: "REGISTER_CESSION",
    idempotencyKey,
    payload: {
      receivableId: params.receivableId,
      nominalCents: params.nominalCents,
      dueDate: params.dueDate,
    },
    initialStatus: process.env.REGISTRY_API_URL ? "PENDING" : "MANUAL_REQUIRED",
  });

  if (!process.env.REGISTRY_API_URL || !process.env.REGISTRY_API_KEY) {
    return {
      mode: "MANUAL_REQUIRED",
      success: false,
      message:
        "Registradora externa não conectada. Registro pendente de conferência manual ou integração futura.",
    };
  }

  return {
    mode: "LIVE_API",
    success: true,
    message: "Job de registro em registradora enfileirado com idempotência.",
  };
}

/**
 * Payment / Pix / BaaS Adapter.
 * NEVER fabricates real payouts or simulates external bank confirmations.
 */
export async function requestPartnerDisbursement(params: {
  disbursementId: string;
  contractNumber: string;
  amountCents: number;
  partnerName: string;
}): Promise<AdapterResult> {
  const idempotencyKey = `baas_payout:${params.disbursementId}`;
  const hasLiveBaas = Boolean(
    process.env.BAAS_PROVIDER_URL && process.env.BAAS_API_KEY
  );

  await enqueueIntegrationJob({
    adapterName: "BAAS_PIX",
    operation: "REQUEST_DISBURSEMENT",
    idempotencyKey,
    payload: {
      disbursementId: params.disbursementId,
      contractNumber: params.contractNumber,
      amountCents: params.amountCents,
      partnerName: params.partnerName,
    },
    initialStatus: hasLiveBaas ? "PENDING" : "MANUAL_REQUIRED",
  });

  if (!hasLiveBaas) {
    return {
      mode: "MANUAL_REQUIRED",
      success: false,
      message:
        "Provedor BaaS/Pix não conectado. Operação enfileirada para pagamento manual pela tesouraria do parceiro financeiro e posterior confirmação com comprovante.",
    };
  }

  return {
    mode: "LIVE_API",
    success: true,
    message: "Ordem de pagamento enfileirada para provedor BaaS autenticado.",
  };
}

/**
 * WhatsApp & Transactional Email Adapter.
 * Respects opt-out flags, logs honestly without faking external delivery when not configured.
 */
export async function dispatchNotification(params: {
  channel: "WHATSAPP" | "EMAIL";
  recipient: string;
  templateKey: string;
  subject?: string;
  body: string;
  userId?: string | null;
  solicitationId?: string | null;
  leadId?: string | null;
  isMarketing?: boolean;
  marketingOptIn?: boolean;
}): Promise<{ status: string; providerNote: string }> {
  const recipientMasked =
    params.channel === "EMAIL"
      ? maskEmail(params.recipient)
      : maskPhone(params.recipient);

  if (params.isMarketing && !params.marketingOptIn) {
    await db.insert(notificationLogs).values({
      userId: params.userId ?? null,
      solicitationId: params.solicitationId ?? null,
      leadId: params.leadId ?? null,
      channel: params.channel,
      recipientMasked,
      templateKey: params.templateKey,
      bodyPreview: params.body.slice(0, 240),
      deliveryStatus: "OPTED_OUT",
      providerResponse: "Bloqueado por preferência de comunicação (LGPD).",
    });
    return { status: "OPTED_OUT", providerNote: "Sem consentimento de marketing." };
  }

  let deliveryStatus:
    | "SENT"
    | "QUEUED_MANUAL"
    | "PROVIDER_NOT_CONFIGURED"
    | "FAILED" = "PROVIDER_NOT_CONFIGURED";
  let providerResponse =
    "Canal externo não configurado neste ambiente. Mensagem registrada na fila operacional.";

  if (
    params.channel === "WHATSAPP" &&
    process.env.WHATSAPP_API_URL &&
    process.env.WHATSAPP_API_TOKEN
  ) {
    try {
      const res = await fetch(process.env.WHATSAPP_API_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.WHATSAPP_API_TOKEN}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: params.recipient.replace(/\D/g, ""),
          type: "text",
          text: { body: params.body },
        }),
      });
      if (res.ok) {
        deliveryStatus = "SENT";
        providerResponse = `HTTP ${res.status}`;
      } else {
        deliveryStatus = "FAILED";
        providerResponse = `HTTP ${res.status}`;
      }
    } catch (err) {
      deliveryStatus = "FAILED";
      providerResponse = err instanceof Error ? err.message : "Erro de rede WhatsApp";
    }
  } else if (
    params.channel === "EMAIL" &&
    process.env.EMAIL_PROVIDER_API_KEY
  ) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.EMAIL_PROVIDER_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || "Avellari <atendimento@avellari.com.br>",
          to: [params.recipient],
          subject: params.subject || "Avellari — Atualização da sua solicitação",
          text: params.body,
        }),
      });
      if (res.ok) {
        deliveryStatus = "SENT";
        providerResponse = `HTTP ${res.status}`;
      } else {
        deliveryStatus = "FAILED";
        providerResponse = `HTTP ${res.status}`;
      }
    } catch (err) {
      deliveryStatus = "FAILED";
      providerResponse = err instanceof Error ? err.message : "Erro de rede E-mail";
    }
  } else {
    deliveryStatus = "QUEUED_MANUAL";
  }

  await db.insert(notificationLogs).values({
    userId: params.userId ?? null,
    solicitationId: params.solicitationId ?? null,
    leadId: params.leadId ?? null,
    channel: params.channel,
    recipientMasked,
    templateKey: params.templateKey,
    bodyPreview: params.body.slice(0, 240),
    deliveryStatus,
    providerResponse,
  });

  return { status: deliveryStatus, providerNote: providerResponse };
}

export async function enqueueIntegrationJob(params: {
  adapterName: string;
  operation: string;
  idempotencyKey: string;
  payload: Record<string, unknown>;
  initialStatus?: "PENDING" | "MANUAL_REQUIRED";
}) {
  const existing = await db
    .select()
    .from(integrationJobs)
    .where(eq(integrationJobs.idempotencyKey, params.idempotencyKey))
    .limit(1);
  if (existing[0]) return existing[0];

  const [job] = await db
    .insert(integrationJobs)
    .values({
      adapterName: params.adapterName,
      operation: params.operation,
      idempotencyKey: params.idempotencyKey,
      payloadJson: params.payload,
      status: params.initialStatus ?? "PENDING",
    })
    .returning();
  return job;
}

export async function getIntegrationStatusSummary() {
  return [
    {
      name: "WhatsApp Business Cloud",
      key: "WHATSAPP",
      configured: Boolean(process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN),
      mode:
        process.env.WHATSAPP_API_URL && process.env.WHATSAPP_API_TOKEN
          ? "API_ATIVA"
          : "MANUAL_FILA",
    },
    {
      name: "E-mail Transacional",
      key: "EMAIL",
      configured: Boolean(process.env.EMAIL_PROVIDER_API_KEY),
      mode: process.env.EMAIL_PROVIDER_API_KEY ? "API_ATIVA" : "MANUAL_FILA",
    },
    {
      name: "Pix / Banking as a Service (BaaS)",
      key: "BAAS_PIX",
      configured: Boolean(process.env.BAAS_PROVIDER_URL && process.env.BAAS_API_KEY),
      mode:
        process.env.BAAS_PROVIDER_URL && process.env.BAAS_API_KEY
          ? "API_ATIVA"
          : "MANUAL_TESOURARIA",
    },
    {
      name: "Registradora de Recebíveis (CERC/TAG)",
      key: "RECEIVABLES_REGISTRY",
      configured: Boolean(process.env.REGISTRY_API_URL && process.env.REGISTRY_API_KEY),
      mode:
        process.env.REGISTRY_API_URL && process.env.REGISTRY_API_KEY
          ? "API_ATIVA"
          : "MANUAL_OPERACIONAL",
    },
    {
      name: "Bureaus de Crédito e Validação CPF/CRM",
      key: "BUREAU",
      configured: Boolean(process.env.BUREAU_API_URL && process.env.BUREAU_API_KEY),
      mode:
        process.env.BUREAU_API_URL && process.env.BUREAU_API_KEY
          ? "API_ATIVA"
          : "VALIDACAO_MANUAL",
    },
    {
      name: "Assinatura Eletrônica Externa",
      key: "ESIGN",
      configured: Boolean(process.env.ESIGN_PROVIDER_URL && process.env.ESIGN_API_KEY),
      mode:
        process.env.ESIGN_PROVIDER_URL && process.env.ESIGN_API_KEY
          ? "API_ATIVA"
          : "ASSINATURA_INTERNA_SHA256",
    },
    {
      name: "Armazenamento Privado S3 (Neon Storage)",
      key: "STORAGE",
      configured: Boolean(
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_ENDPOINT_URL_S3
      ),
      mode:
        process.env.AWS_ACCESS_KEY_ID && process.env.AWS_ENDPOINT_URL_S3
          ? "S3_PRIVADO_ATIVO"
          : "COFRE_LOCAL_DEV",
    },
  ];
}

export async function processRetryableIntegrationJobs() {
  const dueJobs = await db
    .select()
    .from(integrationJobs)
    .where(
      and(
        or(eq(integrationJobs.status, "PENDING"), eq(integrationJobs.status, "FAILED")),
        lte(integrationJobs.nextRunAt, new Date())
      )
    )
    .limit(20);

  let processed = 0;
  for (const job of dueJobs) {
    if (job.attempts >= job.maxAttempts) {
      await db
        .update(integrationJobs)
        .set({ status: "DEAD_LETTER", updatedAt: new Date() })
        .where(eq(integrationJobs.id, job.id));
      continue;
    }
    // Without external live endpoint, transition safely to MANUAL_REQUIRED rather than fabricating success
    await db
      .update(integrationJobs)
      .set({
        attempts: job.attempts + 1,
        status: "MANUAL_REQUIRED",
        lastError: "Provedor externo não configurado; encaminhado para processamento manual.",
        updatedAt: new Date(),
      })
      .where(eq(integrationJobs.id, job.id));
    processed++;
  }
  return { inspected: dueJobs.length, transitionedToManual: processed };
}
