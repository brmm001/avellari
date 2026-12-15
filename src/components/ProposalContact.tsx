"use client";

import { useId, useRef, useState } from "react";
import { emitPublicAttributionEvent } from "@/lib/attribution";
import { proposalContactSchema } from "@/lib/proposal-contact";

export function ProposalContact({ utm, onContinue }: {
  utm: { utmSource?: string; utmMedium?: string; utmCampaign?: string };
  onContinue: (fullName: string, whatsapp: string) => void;
}) {
  const id = useId();
  const busy = useRef(false);
  const [state, setState] = useState<"closed" | "open" | "sending" | "sent">("closed");
  const [error, setError] = useState("");
  const [fullName, setFullName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [consent, setConsent] = useState(false);
  const action = "w-full bg-[#12382F] px-4 py-3 text-sm font-semibold text-white disabled:opacity-60";
  const input = "mt-1 w-full border border-[#12382F]/30 px-3 py-2 text-base";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy.current) return;
    const tags = Object.fromEntries(Object.entries(utm).filter(([key, value]) =>
      ["utmSource", "utmMedium", "utmCampaign"].includes(key) &&
      value && /^[a-zA-Z0-9_.~ -]{1,100}$/.test(value)
    ));
    const parsed = proposalContactSchema.safeParse({ ...tags, fullName, whatsapp, consent });
    if (!parsed.success) {
      setError("Confira seu nome, o celular com DDD e a autorização de contato.");
      return;
    }
    busy.current = true;
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/propostas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const result = await res.json();
      if (!res.ok || !result.ok) {
        setError(res.status === 429 ? "Aguarde alguns minutos antes de tentar novamente." : "Não conseguimos registrar seu contato. Tente novamente.");
        setState("open");
        return;
      }
      setState("sent");
      setWhatsapp(parsed.data.whatsapp);
      if (result.created) emitPublicAttributionEvent("proposal_requested");
    } catch {
      setError("Não conseguimos registrar seu contato. Confira a conexão e tente novamente.");
      setState("open");
    } finally {
      busy.current = false;
    }
  }

  return <div className="mt-3">
    {state === "closed" ? (
      <button type="button" className={action} onClick={() => {
        setState("open");
        emitPublicAttributionEvent("proposal_contact_opened");
      }}>Quero receber uma proposta</button>
    ) : state === "sent" ? (
      <div className="border border-[#12382F]/20 p-3 text-sm">
        <p role="status">Contato recebido. A Avellari poderá falar com você pelo WhatsApp. Isso ainda não é uma solicitação de antecipação.</p>
        <button type="button" className="mt-2 underline" onClick={() => onContinue(fullName.trim(), whatsapp)}>Continuar para a solicitação completa</button>
      </div>
    ) : (
      <form onSubmit={submit} data-clarity-mask="true" className="space-y-3 border border-[#12382F]/20 p-3 text-sm">
        <p>Deixe seu contato. Não precisa informar CNPJ nem anexar comprovantes agora.</p>
        <label htmlFor={id + "-name"} className="block">Nome
          <input autoFocus required maxLength={100} autoComplete="name" id={id + "-name"} className={input} value={fullName} onChange={(e) => setFullName(e.target.value)} disabled={state === "sending"} />
        </label>
        <label htmlFor={id + "-whatsapp"} className="block">WhatsApp com DDD
          <input type="tel" required maxLength={24} autoComplete="tel" id={id + "-whatsapp"} className={input} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} disabled={state === "sending"} />
        </label>
        <label className="flex items-start gap-2 text-xs">
          <input type="checkbox" checked={consent} required onChange={(e) => setConsent(e.target.checked)} disabled={state === "sending"} />
          <span>Autorizo a Avellari a me contatar pelo WhatsApp sobre esta proposta. <a href="/politica-de-privacidade" target="_blank" rel="noopener noreferrer" className="underline">Política de Privacidade</a></span>
        </label>
        {error && <p role="alert" className="text-red-800">{error}</p>}
        <button type="submit" className={action} disabled={state === "sending"}>{state === "sending" ? "Enviando…" : "Pedir proposta"}</button>
      </form>
    )}
  </div>;
}
