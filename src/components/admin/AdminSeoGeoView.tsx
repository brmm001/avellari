"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
} from "lucide-react";
import { formatBRL } from "@/lib/validators";

export interface SeoGeoPayload {
  environment: {
    siteUrl: string;
    productionIndexable: boolean;
    indexNowConfigured: boolean;
  };
  overview: {
    externalIntegrations: Array<{
      name: string;
      configured: boolean;
      statusLabel: string;
    }>;
    funnel: {
      simulations: number;
      solicitations: number;
      contractedCount: number;
      contractedNetCents: number;
    };
    channelStats: Array<{ channel: string; sessions: number; events: number }>;
    aiReferrerStats: Array<{ aiReferrer: string; sessions: number }>;
    topLandingPages: Array<{ path: string; sessions: number }>;
  };
  indexation: {
    publicUrlsCount: number;
    staticPublicUrls: Array<{
      path: string;
      title: string;
      sitemapCategory: string;
      lastmod: string;
    }>;
    orphanUrls: string[];
    privateLeakCount: number;
    redirects: Array<{
      id: string;
      sourcePath: string;
      destinationPath: string;
      statusCode: number;
      isActive: boolean;
      notes: string | null;
      createdAt: string;
    }>;
    indexNowLogs: Array<{
      id: string;
      urlListJson: string[];
      status: string;
      httpStatus: number | null;
      responseBody: string | null;
      indexationStatus: string;
      createdAt: string;
    }>;
  };
  technical: {
    auditHistory: Array<{
      id: string;
      cadence: string;
      status: string;
      issuesCount: number;
      summaryJson: Record<string, unknown>;
      createdAt: string;
    }>;
    orphanCount: number;
    duplicateTitleCount: number;
  };
  geo: {
    prompts: Array<{
      id: string;
      promptText: string;
      category: string;
      intentType: string;
      targetUrl: string;
    }>;
    observations: Array<{
      id: string;
      promptId: string;
      platform: string;
      modelName: string | null;
      avellariMentioned: boolean;
      avellariCitedWithUrl: boolean;
      citedUrl: string | null;
      competitorsMentionedJson: string[];
      collectionMode: string;
      notes: string | null;
      observedAt: string;
    }>;
    summary: {
      promptsCount: number;
      observationsCount: number;
      mentionRatePct: number | null;
      citationRatePct: number | null;
    };
  };
  editorial: {
    articles: Array<{
      id: string;
      slug: string;
      title: string;
      summary: string;
      category: string;
      clusterKey: string;
      status: string;
      authorName: string;
      reviewerName: string | null;
      publishedAt: string | null;
      updatedAt: string;
    }>;
    staticInsightsCount: number;
    clusterCoverage: Array<{
      key: string;
      label: string;
      targetCount: number;
      publishedCount: number;
    }>;
    studies: Array<{
      id: string;
      slug: string;
      title: string;
      status: string;
      periodLabel: string;
      sampleSize: number | null;
    }>;
  };
  competitors: Array<{
    id: string;
    name: string;
    domain: string | null;
    positioning: string;
    onboardingFlow: string | null;
    publicRatesNotes: string | null;
    freeToolsNotes: string | null;
    authorityNotes: string | null;
    aiPresenceNotes: string | null;
  }>;
  authorityMentions: Array<{
    id: string;
    sourceName: string;
    sourceCategory: string;
    url: string | null;
    isSponsored: boolean;
    notes: string | null;
    createdAt: string;
  }>;
}

type SubTab =
  | "visao-geral"
  | "indexacao"
  | "seo-tecnico"
  | "geo"
  | "editorial"
  | "concorrentes";

const SUB_TABS: Array<{ key: SubTab; label: string }> = [
  { key: "visao-geral", label: "Visão geral" },
  { key: "indexacao", label: "Indexação & IndexNow" },
  { key: "seo-tecnico", label: "SEO técnico" },
  { key: "geo", label: "GEO (Respostas de IA)" },
  { key: "editorial", label: "CMS & Inteligência editorial" },
  { key: "concorrentes", label: "Concorrentes & Autoridade" },
];

const PIPELINE_STEPS = [
  "RESEARCH",
  "DRAFT",
  "FACT_CHECK",
  "SPECIALIST_REVIEW",
  "APPROVED",
  "PUBLISHED",
] as const;

const PIPELINE_LABELS: Record<string, string> = {
  RESEARCH: "Pesquisa",
  DRAFT: "Rascunho",
  FACT_CHECK: "Verif. factual",
  SPECIALIST_REVIEW: "Rev. especializada",
  APPROVED: "Aprovado",
  PUBLISHED: "Publicado",
  ARCHIVED: "Arquivado",
};

const GEO_PLATFORMS = [
  { value: "CHATGPT_SEARCH", label: "ChatGPT Search" },
  { value: "GOOGLE_AI_OVERVIEWS", label: "Google AI Overviews" },
  { value: "GOOGLE_AI_MODE", label: "Google AI Mode" },
  { value: "COPILOT", label: "Microsoft Copilot" },
  { value: "PERPLEXITY", label: "Perplexity" },
  { value: "CLAUDE", label: "Claude" },
  { value: "GEMINI", label: "Gemini" },
] as const;

export function AdminSeoGeoView({
  data,
  onReload,
}: {
  data: SeoGeoPayload | null;
  onReload: () => Promise<void> | void;
}) {
  const [tab, setTab] = useState<SubTab>("visao-geral");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // IndexNow form
  const [indexNowInput, setIndexNowInput] = useState("/\n/como-funciona\n/simulador");
  // Redirect form
  const [redirFrom, setRedirFrom] = useState("");
  const [redirTo, setRedirTo] = useState("");
  const [redirNotes, setRedirNotes] = useState("");
  // GEO observation form
  const [promptSearch, setPromptSearch] = useState("");
  const [obsPromptId, setObsPromptId] = useState("");
  const [obsPlatform, setObsPlatform] = useState<string>("CHATGPT_SEARCH");
  const [obsModel, setObsModel] = useState("");
  const [obsMentioned, setObsMentioned] = useState(false);
  const [obsCited, setObsCited] = useState(false);
  const [obsCitedUrl, setObsCitedUrl] = useState("");
  const [obsCompetitors, setObsCompetitors] = useState("");
  const [obsNotes, setObsNotes] = useState("");
  // New Article form
  const [artSlug, setArtSlug] = useState("");
  const [artTitle, setArtTitle] = useState("");
  const [artSummary, setArtSummary] = useState("");
  const [artCategory, setArtCategory] = useState("Antecipação de plantões");
  const [artCluster, setArtCluster] = useState("antecipacao-medica");
  const [artAuthor, setArtAuthor] = useState("Equipe Editorial Avellari");
  const [artContent, setArtContent] = useState("");
  // External Authority mention form
  const [authSourceName, setAuthSourceName] = useState("");
  const [authCategory, setAuthCategory] = useState("MEDICAL_ACCOUNTING");
  const [authUrl, setAuthUrl] = useState("");
  const [authSponsored, setAuthSponsored] = useState(false);
  const [authNotes, setAuthNotes] = useState("");

  async function postAction(payload: Record<string, unknown>, successMsg: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/seo-geo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback(`Erro: ${json.error || "Falha na operação."}`);
        return false;
      }
      setFeedback(successMsg);
      await onReload();
      return true;
    } catch {
      setFeedback("Erro de conexão ao comunicar com a API administrativa.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    return (
      <div className="flex items-center gap-2 py-12 text-xs text-[#55615D]">
        <Loader2 className="h-4 w-4 animate-spin text-[#12382F]" />
        Carregando módulo de Aquisição, SEO e GEO...
      </div>
    );
  }

  const promptMap = new Map(data.geo.prompts.map((p) => [p.id, p]));
  const filteredPrompts = data.geo.prompts.filter(
    (p) =>
      !promptSearch.trim() ||
      p.promptText.toLowerCase().includes(promptSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(promptSearch.toLowerCase())
  );

  return (
    <div className="space-y-5 text-xs">
      {/* Environment Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border border-[#12382F]/15 bg-[#FFFFFF] p-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5 font-semibold text-[#12382F]">
            <Globe className="h-4 w-4 text-[#C4A875]" />
            Domínio canônico: {data.environment.siteUrl}
          </span>
          <span
            className={`px-2 py-0.5 text-[11px] font-semibold ${
              data.environment.productionIndexable
                ? "bg-[#12382F]/10 text-[#12382F]"
                : "bg-amber-100 text-amber-900"
            }`}
          >
            {data.environment.productionIndexable
              ? "Indexação de produção ativa"
              : "Ambiente protegido com noindex (preview/dev)"}
          </span>
          <span className="text-[#55615D]">
            {data.indexation.publicUrlsCount} URLs públicas canônicas ·{" "}
            {data.indexation.privateLeakCount} vazamentos privados
          </span>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            postAction(
              { action: "RUN_TECHNICAL_AUDIT" },
              "Auditoria técnica executada e registrada no histórico."
            )
          }
          className="flex items-center gap-1.5 bg-[#12382F] px-3 py-1.5 font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5 text-[#C4A875]" />
          Executar auditoria técnica
        </button>
      </div>

      {feedback && (
        <div className="border-l-2 border-[#C4A875] bg-[#FFFFFF] px-4 py-2.5 text-xs font-medium text-[#12382F]">
          {feedback}
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#12382F]/15">
        {SUB_TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-3.5 py-2 font-semibold transition-colors ${
              tab === t.key
                ? "border-b-2 border-[#12382F] bg-[#FFFFFF] text-[#12382F]"
                : "text-[#55615D] hover:text-[#12382F]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ================================================================= */}
      {/* TAB 1 — VISÃO GERAL                                               */}
      {/* ================================================================= */}
      {tab === "visao-geral" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Simulações (funil interno)
              </span>
              <p className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                {data.overview.funnel.simulations}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Solicitações enviadas
              </span>
              <p className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                {data.overview.funnel.solicitations}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Operações contratadas
              </span>
              <p className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                {data.overview.funnel.contractedCount}
              </p>
              <p className="mt-0.5 text-[11px] text-[#55615D]">
                Vol. líq.: {formatBRL(data.overview.funnel.contractedNetCents)}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] uppercase tracking-[0.12em] text-[#55615D]">
                Visitantes vindos de IAs
              </span>
              <p className="font-editorial mt-1 text-3xl font-semibold text-[#12382F]">
                {data.overview.aiReferrerStats.reduce((s, r) => s + r.sessions, 0)}
              </p>
              <p className="mt-0.5 text-[11px] text-[#55615D]">
                Atribuição própria (sem PII)
              </p>
            </div>
          </div>

          {/* Search Console / External APIs Status */}
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Status das integrações externas de SEO & Analytics
              </h2>
              <p className="mt-1 text-[11px] text-[#55615D]">
                Métricas externas (impressões, cliques, CTR e posição média) são
                exibidas apenas quando a respectiva API está conectada — nunca
                estimadas ou simuladas.
              </p>
              <div className="mt-3 divide-y divide-[#12382F]/10">
                {data.overview.externalIntegrations.map((int) => (
                  <div
                    key={int.name}
                    className="flex items-center justify-between py-2.5"
                  >
                    <span className="font-medium text-[#171B1D]">{int.name}</span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold ${
                        int.configured
                          ? "bg-[#12382F]/10 text-[#12382F]"
                          : "bg-[#F4F1EA] text-[#55615D]"
                      }`}
                    >
                      {int.statusLabel}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Sessões por canal de aquisição (atribuição própria)
              </h2>
              {data.overview.channelStats.length === 0 ? (
                <p className="mt-4 text-[#55615D]">
                  Nenhuma sessão pública registrada ainda neste ambiente.
                </p>
              ) : (
                <div className="mt-3 divide-y divide-[#12382F]/10">
                  {data.overview.channelStats.map((c) => (
                    <div
                      key={c.channel}
                      className="flex items-center justify-between py-2 tabular-nums"
                    >
                      <span className="font-medium text-[#171B1D]">{c.channel}</span>
                      <span>
                        <strong>{c.sessions}</strong> sessões · {c.events} eventos
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {data.overview.aiReferrerStats.length > 0 && (
                <div className="mt-5 border-t border-[#12382F]/10 pt-3">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C4A875]">
                    Referenciadores de IA detectados
                  </h3>
                  <div className="mt-2 space-y-1">
                    {data.overview.aiReferrerStats.map((ai) => (
                      <div key={ai.aiReferrer} className="flex justify-between">
                        <span>{ai.aiReferrer}</span>
                        <strong>{ai.sessions} sessões</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Principais landing pages (atribuição própria)
            </h2>
            {data.overview.topLandingPages.length === 0 ? (
              <p className="mt-3 text-[#55615D]">
                Aguardando eventos públicos de visualização (`page_view`).
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {data.overview.topLandingPages.map((lp) => (
                  <div
                    key={lp.path}
                    className="flex justify-between border border-[#12382F]/10 bg-[#F4F1EA]/50 px-3 py-2"
                  >
                    <span className="truncate font-mono text-[11px]">{lp.path}</span>
                    <strong className="ml-2 tabular-nums">{lp.sessions}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2 — INDEXAÇÃO & INDEXNOW                                      */}
      {/* ================================================================= */}
      {tab === "indexacao" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">URLs públicas canônicas</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.indexation.publicUrlsCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Páginas órfãs detectadas</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.indexation.orphanUrls.length}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Vazamentos privados no sitemap</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.indexation.privateLeakCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Redirecionamentos ativos</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.indexation.redirects.length}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* IndexNow manual submission */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Envio ao protocolo IndexNow
              </h2>
              <p className="text-[11px] text-[#55615D]">
                Informe uma URL relativa ou absoluta por linha (somente URLs
                públicas canônicas). URLs privadas ou duplicadas são descartadas
                automaticamente. O protocolo notifica o recebimento, distinto da
                confirmação posterior de indexação.
              </p>
              <textarea
                rows={4}
                value={indexNowInput}
                onChange={(e) => setIndexNowInput(e.target.value)}
                className="w-full border border-[#12382F]/20 p-2.5 font-mono text-[11px]"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const urls = indexNowInput
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (urls.length === 0) return;
                  postAction(
                    { action: "SUBMIT_INDEXNOW", urls, forceResubmit: false },
                    `Solicitação IndexNow processada para ${urls.length} URL(s).`
                  );
                }}
                className="flex items-center gap-1.5 bg-[#12382F] px-4 py-2 font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5 text-[#C4A875]" />
                Notificar IndexNow
              </button>

              <div className="pt-2">
                <h3 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#55615D]">
                  Histórico recente de envios
                </h3>
                {data.indexation.indexNowLogs.length === 0 ? (
                  <p className="mt-2 text-[#55615D]">Nenhum envio registrado ainda.</p>
                ) : (
                  <div className="mt-2 max-h-56 overflow-y-auto divide-y divide-[#12382F]/10">
                    {data.indexation.indexNowLogs.map((log) => (
                      <div key={log.id} className="py-2">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#12382F]">
                            {log.status} {log.httpStatus ? `(HTTP ${log.httpStatus})` : ""}
                          </span>
                          <span className="text-[10px] text-[#55615D]">
                            {new Date(log.createdAt).toLocaleString("pt-BR")}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[#55615D]">
                          {(log.urlListJson || []).length} URL(s) · Confirmação de indexação:{" "}
                          {log.indexationStatus === "CONFIRMED_EXTERNAL"
                            ? "Confirmada"
                            : "Não verificada (distinta do envio)"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Redirect Manager */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Redirecionamentos gerenciados (308 / 301)
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={redirFrom}
                  onChange={(e) => setRedirFrom(e.target.value)}
                  placeholder="Origem (ex: /antigo)"
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={redirTo}
                  onChange={(e) => setRedirTo(e.target.value)}
                  placeholder="Destino (ex: /como-funciona)"
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                />
              </div>
              <input
                type="text"
                value={redirNotes}
                onChange={(e) => setRedirNotes(e.target.value)}
                placeholder="Motivo editorial ou consolidação de URL"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy || !redirFrom.startsWith("/") || !redirTo.startsWith("/")}
                onClick={async () => {
                  const ok = await postAction(
                    {
                      action: "CREATE_REDIRECT",
                      sourcePath: redirFrom,
                      destinationPath: redirTo,
                      statusCode: 308,
                      notes: redirNotes || undefined,
                    },
                    "Redirecionamento 308 registrado."
                  );
                  if (ok) {
                    setRedirFrom("");
                    setRedirTo("");
                    setRedirNotes("");
                  }
                }}
                className="flex items-center gap-1.5 border border-[#12382F] px-3.5 py-1.5 font-semibold text-[#12382F] hover:bg-[#F4F1EA] disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Registrar redirecionamento
              </button>

              <div className="divide-y divide-[#12382F]/10 pt-2">
                {data.indexation.redirects.map((r) => (
                  <div key={r.id} className="py-2">
                    <p className="font-mono text-[11px] text-[#12382F]">
                      {r.statusCode} · {r.sourcePath} → {r.destinationPath}
                    </p>
                    {r.notes && (
                      <p className="text-[11px] text-[#55615D]">{r.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Public URLs Inventory */}
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Inventário de URLs públicas indexáveis ({data.indexation.staticPublicUrls.length})
            </h2>
            <div className="mt-3 max-h-72 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[#12382F]/12 bg-[#F4F1EA] text-[#55615D]">
                  <tr>
                    <th className="p-2">URL</th>
                    <th className="p-2">Título</th>
                    <th className="p-2">Categoria</th>
                    <th className="p-2">lastmod real</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12382F]/10">
                  {data.indexation.staticPublicUrls.map((u) => (
                    <tr key={u.path}>
                      <td className="p-2 font-mono text-[#12382F]">{u.path}</td>
                      <td className="p-2">{u.title}</td>
                      <td className="p-2 uppercase text-[#55615D]">{u.sitemapCategory}</td>
                      <td className="p-2 tabular-nums text-[#55615D]">
                        {u.lastmod}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3 — SEO TÉCNICO                                               */}
      {/* ================================================================= */}
      {tab === "seo-tecnico" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Páginas órfãs</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.technical.orphanCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Títulos duplicados</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.technical.duplicateTitleCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Auditorias registradas</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.technical.auditHistory.length}
              </p>
            </div>
          </div>

          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Histórico de auditorias técnicas (manual e cron)
            </h2>
            {data.technical.auditHistory.length === 0 ? (
              <p className="mt-3 text-[#55615D]">
                Nenhuma auditoria executada ainda. Clique em &ldquo;Executar auditoria técnica&rdquo; acima.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="border-b border-[#12382F]/12 bg-[#F4F1EA] text-[#55615D]">
                    <tr>
                      <th className="p-2">Data</th>
                      <th className="p-2">Cadência</th>
                      <th className="p-2">Status</th>
                      <th className="p-2">Achados</th>
                      <th className="p-2">Resumo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#12382F]/10">
                    {data.technical.auditHistory.map((run) => (
                      <tr key={run.id}>
                        <td className="p-2 tabular-nums">
                          {new Date(run.createdAt).toLocaleString("pt-BR")}
                        </td>
                        <td className="p-2 font-semibold">{run.cadence}</td>
                        <td className="p-2">
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              run.status === "OK" ? "text-[#12382F]" : "text-amber-800"
                            }`}
                          >
                            {run.status === "OK" ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <ShieldAlert className="h-3.5 w-3.5" />
                            )}
                            {run.status}
                          </span>
                        </td>
                        <td className="p-2 tabular-nums">{run.issuesCount}</td>
                        <td className="p-2 font-mono text-[10px] text-[#55615D]">
                          {JSON.stringify(run.summaryJson)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4 — GEO (MONITORAMENTO DE RESPOSTAS DE IA)                    */}
      {/* ================================================================= */}
      {tab === "geo" && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Perguntas monitoradas</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.geo.summary.promptsCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Observações registradas</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.geo.summary.observationsCount}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Taxa de menção (real)</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.geo.summary.mentionRatePct !== null
                  ? `${data.geo.summary.mentionRatePct}%`
                  : "Sem dados"}
              </p>
            </div>
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-4">
              <span className="text-[11px] text-[#55615D]">Citação com link (URL)</span>
              <p className="font-editorial mt-1 text-2xl font-semibold text-[#12382F]">
                {data.geo.summary.citationRatePct !== null
                  ? `${data.geo.summary.citationRatePct}%`
                  : "Sem dados"}
              </p>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Register new GEO observation */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-3">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Registrar observação em plataforma de IA
              </h2>
              <p className="text-[11px] text-[#55615D]">
                Registre consultas realizadas legitimamente em interfaces ou APIs
                autorizadas, diferenciando menção simples de citação com URL.
              </p>
              <select
                value={obsPromptId}
                onChange={(e) => setObsPromptId(e.target.value)}
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              >
                <option value="">Selecione uma das {data.geo.prompts.length} perguntas...</option>
                {data.geo.prompts.map((p) => (
                  <option key={p.id} value={p.id}>
                    [{p.category}] {p.promptText}
                  </option>
                ))}
              </select>

              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={obsPlatform}
                  onChange={(e) => setObsPlatform(e.target.value)}
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                >
                  {GEO_PLATFORMS.map((pl) => (
                    <option key={pl.value} value={pl.value}>
                      {pl.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={obsModel}
                  onChange={(e) => setObsModel(e.target.value)}
                  placeholder="Modelo (quando conhecido)"
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap gap-4 py-1">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={obsMentioned}
                    onChange={(e) => setObsMentioned(e.target.checked)}
                    className="accent-[#12382F]"
                  />
                  Avellari mencionada
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={obsCited}
                    onChange={(e) => setObsCited(e.target.checked)}
                    className="accent-[#12382F]"
                  />
                  Citada com link (URL)
                </label>
              </div>

              <input
                type="text"
                value={obsCitedUrl}
                onChange={(e) => setObsCitedUrl(e.target.value)}
                placeholder="URL citada (se aplicável)"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                value={obsCompetitors}
                onChange={(e) => setObsCompetitors(e.target.value)}
                placeholder="Concorrentes citados (separados por vírgula)"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={obsNotes}
                onChange={(e) => setObsNotes(e.target.value)}
                placeholder="Contexto, busca web ativa, observações..."
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />

              <button
                type="button"
                disabled={busy || !obsPromptId}
                onClick={async () => {
                  const ok = await postAction(
                    {
                      action: "ADD_GEO_OBSERVATION",
                      promptId: obsPromptId,
                      platform: obsPlatform,
                      modelName: obsModel || null,
                      avellariMentioned: obsMentioned,
                      avellariCitedWithUrl: obsCited,
                      citedUrl: obsCitedUrl || null,
                      competitorsMentioned: obsCompetitors
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                      sources: [],
                      notes: obsNotes || null,
                    },
                    "Observação de GEO registrada."
                  );
                  if (ok) {
                    setObsCitedUrl("");
                    setObsCompetitors("");
                    setObsNotes("");
                  }
                }}
                className="bg-[#12382F] px-4 py-2 font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-40"
              >
                Registrar observação GEO
              </button>
            </div>

            {/* Recent GEO Observations */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Observações recentes
              </h2>
              {data.geo.observations.length === 0 ? (
                <p className="mt-4 text-[#55615D]">
                  Nenhuma observação de IA registrada ainda. Utilize o formulário
                  ao lado para iniciar a série histórica real.
                </p>
              ) : (
                <div className="mt-3 max-h-80 overflow-y-auto divide-y divide-[#12382F]/10">
                  {data.geo.observations.map((o) => {
                    const pr = promptMap.get(o.promptId);
                    return (
                      <div key={o.id} className="py-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#12382F]">
                            {o.platform}
                            {o.modelName ? ` · ${o.modelName}` : ""}
                          </span>
                          <span className="text-[10px] text-[#55615D]">
                            {new Date(o.observedAt).toLocaleDateString("pt-BR")}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#171B1D]">
                          {pr?.promptText || o.promptId}
                        </p>
                        <p className="mt-1 text-[11px] text-[#55615D]">
                          Menção: <strong>{o.avellariMentioned ? "Sim" : "Não"}</strong> ·
                          Link: <strong>{o.avellariCitedWithUrl ? "Sim" : "Não"}</strong>
                          {o.competitorsMentionedJson.length > 0 &&
                            ` · Concorrentes: ${o.competitorsMentionedJson.join(", ")}`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* 50 Monitored Prompts Library */}
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Biblioteca de perguntas monitoradas ({filteredPrompts.length})
              </h2>
              <input
                type="text"
                value={promptSearch}
                onChange={(e) => setPromptSearch(e.target.value)}
                placeholder="Filtrar pergunta ou categoria..."
                className="border border-[#12382F]/20 px-3 py-1.5 text-xs"
              />
            </div>
            <div className="mt-3 max-h-72 overflow-y-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[#12382F]/12 bg-[#F4F1EA] text-[#55615D]">
                  <tr>
                    <th className="p-2">Pergunta</th>
                    <th className="p-2">Categoria</th>
                    <th className="p-2">Intenção</th>
                    <th className="p-2">Página alvo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12382F]/10">
                  {filteredPrompts.map((p) => (
                    <tr key={p.id}>
                      <td className="p-2 text-[#171B1D]">{p.promptText}</td>
                      <td className="p-2 text-[#55615D]">{p.category}</td>
                      <td className="p-2 font-semibold text-[#12382F]">
                        {p.intentType}
                      </td>
                      <td className="p-2 font-mono text-[#55615D]">{p.targetUrl}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5 — CMS & INTELIGÊNCIA EDITORIAL                              */}
      {/* ================================================================= */}
      {tab === "editorial" && (
        <div className="space-y-5">
          {/* Cluster coverage */}
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Cobertura dos 5 clusters de conteúdo (Insights estáticos + CMS publicado)
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {data.editorial.clusterCoverage.map((cl) => {
                const pct = Math.min(
                  100,
                  Math.round((cl.publishedCount / cl.targetCount) * 100)
                );
                return (
                  <div
                    key={cl.key}
                    className="border border-[#12382F]/12 bg-[#F4F1EA]/50 p-3"
                  >
                    <p className="text-[11px] font-semibold text-[#12382F]">
                      {cl.label}
                    </p>
                    <p className="mt-1 tabular-nums text-xs text-[#55615D]">
                      {cl.publishedCount} de {cl.targetCount} artigos ({pct}%)
                    </p>
                    <div className="mt-2 h-1.5 w-full bg-[#12382F]/12">
                      <div
                        className="h-full bg-[#12382F]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {/* Create new editorial draft */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2.5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Novo artigo no CMS (inicia como Rascunho)
              </h2>
              <p className="text-[11px] text-[#55615D]">
                Conteúdos financeiros, tributários ou jurídicos exigem revisão
                antes de avançar para &ldquo;Publicado&rdquo;. Ao publicar, o
                IndexNow é notificado automaticamente.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={artSlug}
                  onChange={(e) =>
                    setArtSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]/g, "-")
                        .replace(/-+/g, "-")
                    )
                  }
                  placeholder="slug-do-artigo"
                  className="border border-[#12382F]/20 px-2.5 py-2 font-mono text-xs"
                />
                <select
                  value={artCluster}
                  onChange={(e) => setArtCluster(e.target.value)}
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                >
                  {data.editorial.clusterCoverage.map((cl) => (
                    <option key={cl.key} value={cl.key}>
                      {cl.label}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={artTitle}
                onChange={(e) => setArtTitle(e.target.value)}
                placeholder="Título do artigo"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <input
                type="text"
                value={artSummary}
                onChange={(e) => setArtSummary(e.target.value)}
                placeholder="Resumo direto (resposta objetiva para AEO/GEO)"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value)}
                  placeholder="Categoria"
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                />
                <input
                  type="text"
                  value={artAuthor}
                  onChange={(e) => setArtAuthor(e.target.value)}
                  placeholder="Autor real"
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                />
              </div>
              <textarea
                rows={4}
                value={artContent}
                onChange={(e) => setArtContent(e.target.value)}
                placeholder="Conteúdo em Markdown (mín. 50 caracteres)..."
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy || !artSlug || !artTitle || artContent.length < 50}
                onClick={async () => {
                  const ok = await postAction(
                    {
                      action: "CREATE_ARTICLE",
                      slug: artSlug,
                      title: artTitle,
                      summary: artSummary,
                      category: artCategory,
                      clusterKey: artCluster,
                      authorName: artAuthor,
                      contentMarkdown: artContent,
                    },
                    `Artigo "${artTitle}" criado como rascunho no CMS.`
                  );
                  if (ok) {
                    setArtSlug("");
                    setArtTitle("");
                    setArtSummary("");
                    setArtContent("");
                  }
                }}
                className="bg-[#12382F] px-4 py-2 font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-40"
              >
                Salvar rascunho no CMS
              </button>
            </div>

            {/* Editorial Pipeline */}
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Pipeline editorial ({data.editorial.articles.length} artigos no CMS)
              </h2>
              {data.editorial.articles.length === 0 ? (
                <p className="mt-4 text-[#55615D]">
                  Atualmente há {data.editorial.staticInsightsCount} guias
                  fundacionais publicados em código e 0 artigos adicionais no CMS.
                </p>
              ) : (
                <div className="mt-3 max-h-96 overflow-y-auto divide-y divide-[#12382F]/10">
                  {data.editorial.articles.map((art) => {
                    const idx = PIPELINE_STEPS.indexOf(
                      art.status as (typeof PIPELINE_STEPS)[number]
                    );
                    const nextStep =
                      idx >= 0 && idx < PIPELINE_STEPS.length - 1
                        ? PIPELINE_STEPS[idx + 1]
                        : null;
                    return (
                      <div key={art.id} className="py-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#12382F]">
                            {art.title}
                          </span>
                          <span className="bg-[#F4F1EA] px-2 py-0.5 text-[10px] font-semibold text-[#12382F]">
                            {PIPELINE_LABELS[art.status] || art.status}
                          </span>
                        </div>
                        <p className="font-mono text-[10px] text-[#55615D]">
                          /insights/{art.slug} · Autor: {art.authorName}
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {nextStep && (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() =>
                                postAction(
                                  {
                                    action: "CHANGE_ARTICLE_STATUS",
                                    articleId: art.id,
                                    status: nextStep,
                                  },
                                  `Artigo avançado para "${PIPELINE_LABELS[nextStep]}".`
                                )
                              }
                              className="border border-[#12382F] px-2.5 py-1 text-[11px] font-semibold text-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
                            >
                              Avançar → {PIPELINE_LABELS[nextStep]}
                            </button>
                          )}
                          {art.status === "PUBLISHED" && (
                            <a
                              href={`/insights/${art.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-[#12382F] underline"
                            >
                              Ver publicado
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 6 — CONCORRENTES & AUTORIDADE EXTERNA                         */}
      {/* ================================================================= */}
      {tab === "concorrentes" && (
        <div className="space-y-5">
          <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
            <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
              Inteligência competitiva (perfis mapeados)
            </h2>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="border-b border-[#12382F]/12 bg-[#F4F1EA] text-[#55615D]">
                  <tr>
                    <th className="p-2.5">Plataforma</th>
                    <th className="p-2.5">Domínio</th>
                    <th className="p-2.5">Posicionamento observado</th>
                    <th className="p-2.5">Taxas públicas</th>
                    <th className="p-2.5">Observações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#12382F]/10">
                  {data.competitors.map((c) => (
                    <tr key={c.id}>
                      <td className="p-2.5 font-semibold text-[#12382F]">{c.name}</td>
                      <td className="p-2.5 font-mono text-[#55615D]">{c.domain || "—"}</td>
                      <td className="p-2.5">{c.positioning}</td>
                      <td className="p-2.5 text-[#55615D]">
                        {c.publicRatesNotes || "Sob análise / não divulgada"}
                      </td>
                      <td className="p-2.5 text-[#55615D]">
                        {c.onboardingFlow || c.authorityNotes || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5 space-y-2.5">
              <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                Registrar referência / menção externa de autoridade
              </h2>
              <input
                type="text"
                value={authSourceName}
                onChange={(e) => setAuthSourceName(e.target.value)}
                placeholder="Veículo, contabilidade médica, associação ou podcast"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={authCategory}
                  onChange={(e) => setAuthCategory(e.target.value)}
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                >
                  <option value="MEDICAL_ACCOUNTING">Contabilidade médica</option>
                  <option value="HOSPITAL">Hospital / Gestora parceira</option>
                  <option value="ASSOCIATION">Associação profissional</option>
                  <option value="PRESS">Imprensa / Jornalismo</option>
                  <option value="PORTAL">Portal de medicina</option>
                  <option value="UNIVERSITY">Universidade / Pesquisa</option>
                  <option value="PODCAST">Podcast</option>
                  <option value="SOCIAL">Redes sociais</option>
                </select>
                <input
                  type="text"
                  value={authUrl}
                  onChange={(e) => setAuthUrl(e.target.value)}
                  placeholder="URL pública da menção (opcional)"
                  className="border border-[#12382F]/20 px-2.5 py-2 text-xs"
                />
              </div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={authSponsored}
                  onChange={(e) => setAuthSponsored(e.target.checked)}
                  className="accent-[#12382F]"
                />
                Conteúdo patrocinado (sinalizar rel=&ldquo;sponsored&rdquo;)
              </label>
              <input
                type="text"
                value={authNotes}
                onChange={(e) => setAuthNotes(e.target.value)}
                placeholder="Contexto editorial ou parceria"
                className="w-full border border-[#12382F]/20 px-2.5 py-2 text-xs"
              />
              <button
                type="button"
                disabled={busy || authSourceName.trim().length < 2}
                onClick={async () => {
                  const ok = await postAction(
                    {
                      action: "ADD_AUTHORITY_MENTION",
                      sourceName: authSourceName,
                      sourceCategory: authCategory,
                      url: authUrl || null,
                      isSponsored: authSponsored,
                      notes: authNotes || null,
                    },
                    "Referência externa registrada."
                  );
                  if (ok) {
                    setAuthSourceName("");
                    setAuthUrl("");
                    setAuthSponsored(false);
                    setAuthNotes("");
                  }
                }}
                className="bg-[#12382F] px-4 py-2 font-semibold text-[#FFFFFF] hover:bg-[#0B241E] disabled:opacity-40"
              >
                Registrar referência
              </button>
            </div>

            <div className="border border-[#12382F]/14 bg-[#FFFFFF] p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold uppercase tracking-[0.12em] text-[#12382F]">
                  Referências acompanhadas ({data.authorityMentions.length})
                </h2>
                <button
                  type="button"
                  onClick={() => onReload()}
                  className="flex items-center gap-1 text-[11px] text-[#12382F] hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  Atualizar
                </button>
              </div>
              {data.authorityMentions.length === 0 ? (
                <p className="mt-4 text-[#55615D]">
                  Nenhuma menção externa registrada ainda.
                </p>
              ) : (
                <div className="mt-3 max-h-64 overflow-y-auto divide-y divide-[#12382F]/10">
                  {data.authorityMentions.map((m) => (
                    <div key={m.id} className="py-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#12382F]">
                          {m.sourceName}
                        </span>
                        <span className="text-[10px] text-[#55615D]">
                          {m.sourceCategory}
                          {m.isSponsored ? " · PATROCINADO" : " · ORGÂNICO"}
                        </span>
                      </div>
                      {m.notes && (
                        <p className="text-[11px] text-[#55615D]">{m.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
