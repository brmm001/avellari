import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { indexnowSubmissions } from "@/db/schema";
import {
  CANONICAL_HOST,
  isPrivatePath,
  isProductionIndexable,
  SITE_URL,
} from "@/lib/entity";
import { sha256Hex } from "@/lib/crypto";

export function getIndexNowKey(): string | null {
  const k = (process.env.INDEXNOW_KEY || "").trim();
  return k.length >= 8 ? k : null;
}

export function filterIndexablePublicUrls(rawUrls: string[]): string[] {
  const unique = new Set<string>();
  for (const raw of rawUrls) {
    try {
      const normalized = raw.startsWith("http")
        ? new URL(raw)
        : new URL(raw.startsWith("/") ? raw : `/${raw}`, SITE_URL);

      // Must match canonical site host, never private/api/auth, no query strings (UTMs!)
      if (normalized.host.toLowerCase() !== CANONICAL_HOST.toLowerCase()) {
        continue;
      }
      if (isPrivatePath(normalized.pathname)) {
        continue;
      }
      const cleanUrl = `${SITE_URL}${normalized.pathname === "/" ? "/" : normalized.pathname.replace(/\/+$/, "")}`;
      unique.add(cleanUrl);
    } catch {
      continue;
    }
  }
  return Array.from(unique);
}

export async function submitToIndexNow(params: {
  urls: string[];
  triggeredBy?: string | null;
  forceResubmit?: boolean;
}) {
  const cleanUrls = filterIndexablePublicUrls(params.urls);
  if (cleanUrls.length === 0) {
    return {
      ok: false,
      status: "REJECTED",
      message: "Nenhuma URL pública canônica válida fornecida para IndexNow.",
    };
  }

  if (!isProductionIndexable()) {
    return {
      ok: false,
      status: "SKIPPED_PREVIEW",
      message:
        "Envio ao IndexNow bloqueado fora de produção para evitar indexação de preview/homologação.",
    };
  }

  const key = getIndexNowKey();
  const urlHash = sha256Hex([...cleanUrls].sort().join("|"));

  // Deduplication check against recent successful submission of identical URL set
  if (!params.forceResubmit) {
    const existing = await db
      .select()
      .from(indexnowSubmissions)
      .where(eq(indexnowSubmissions.urlHash, urlHash))
      .orderBy(desc(indexnowSubmissions.createdAt))
      .limit(1);
    if (
      existing[0] &&
      existing[0].status === "SUBMITTED" &&
      Date.now() - existing[0].createdAt.getTime() < 3_600_000
    ) {
      return {
        ok: true,
        deduplicated: true,
        status: "DEDUPLICATED",
        submissionId: existing[0].id,
        message: "Lote idêntico já submetido recentemente (deduplicado).",
      };
    }
  }

  const endpoint = "https://api.indexnow.org/indexnow";

  if (!key) {
    const [row] = await db
      .insert(indexnowSubmissions)
      .values({
        urlListJson: cleanUrls,
        urlHash,
        endpoint,
        status: "SKIPPED_NO_KEY",
        attempts: 0,
        responseBody:
          "INDEXNOW_KEY não configurada nas variáveis de ambiente. Lote registrado na fila para envio após configuração.",
        triggeredBy: params.triggeredBy ?? null,
      })
      .returning();

    return {
      ok: false,
      status: "SKIPPED_NO_KEY",
      submissionId: row.id,
      message:
        "INDEXNOW_KEY não configurada. URLs registradas na fila administrativa.",
    };
  }

  const payload = {
    host: CANONICAL_HOST,
    key,
    keyLocation: `${SITE_URL}/${key}.txt`,
    urlList: cleanUrls,
  };

  let httpStatus: number | null = null;
  let responseBody = "";
  let status: "SUBMITTED" | "FAILED" = "FAILED";

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(payload),
    });
    httpStatus = res.status;
    responseBody = (await res.text()).slice(0, 500);
    // IndexNow returns 200 OK or 202 Accepted on valid submission
    if (res.status === 200 || res.status === 202) {
      status = "SUBMITTED";
    }
  } catch (err) {
    responseBody = err instanceof Error ? err.message : "Erro de rede IndexNow";
  }

  const [created] = await db
    .insert(indexnowSubmissions)
    .values({
      urlListJson: cleanUrls,
      urlHash,
      endpoint,
      httpStatus,
      status,
      attempts: 1,
      responseBody: responseBody || `HTTP ${httpStatus}`,
      indexationStatus: "NOT_VERIFIED", // Never confuse submission with confirmed indexing!
      triggeredBy: params.triggeredBy ?? null,
      submittedAt: status === "SUBMITTED" ? new Date() : null,
    })
    .returning();

  return {
    ok: status === "SUBMITTED",
    status,
    httpStatus,
    submissionId: created.id,
    urlsCount: cleanUrls.length,
    message:
      status === "SUBMITTED"
        ? `Notificação IndexNow recebida (HTTP ${httpStatus}). A confirmação efetiva de indexação deve ser acompanhada no Bing Webmaster Tools.`
        : `Falha ao notificar IndexNow (HTTP ${httpStatus ?? "erro"}): ${responseBody}`,
  };
}
