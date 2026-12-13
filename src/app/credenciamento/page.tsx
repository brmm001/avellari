"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";

export default function Credenciamento() {
  const [busy,setBusy] = useState(false);
  const [ok,setOk] = useState(false);
  const [error,setError] = useState("");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if(busy) return;
    const data = new FormData(e.currentTarget);
    const query = new URLSearchParams(window.location.search);
    const tag = (key:string)=>query.get(key)?.slice(0,100);
    setBusy(true); setError("");
    try {
      const r = await fetch("/api/credenciamento",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({...Object.fromEntries(data),consent:data.has("consent"),
          utm_source:tag("utm_source"),utm_medium:tag("utm_medium"),utm_campaign:tag("utm_campaign")})
      });
      if (r.ok && (await r.json()).ok) setOk(true);
      else if(r.status===400) setError("Confira o nome da empresa, o responsável e o celular com DDD.");
      else if(r.status===429) setError("Muitas tentativas. Aguarde dez minutos.");
      else throw new Error();
    } catch {setError("Não foi possível confirmar o envio. Tente novamente ou use a página de contato.");}
    finally {setBusy(false);}
  }
  const field="block w-full mt-1 p-3 bg-white border border-[#12382F]/35 rounded text-base";
  return <><Header/><main className="max-w-6xl mx-auto px-5 py-8 lg:py-16 grid lg:grid-cols-2 gap-8 lg:gap-16 text-[#12382F]">
    <section className="lg:pt-8">
      <p className="uppercase text-xs tracking-widest">Gestoras de plantões · Hospitais · Clínicas</p>
      <h1 className="font-editorial text-4xl lg:text-6xl mt-4">Seu médico quer receber antes. Sua empresa pode manter a data de pagamento.</h1>
      <p className="mt-5 text-lg">A empresa confirma os plantões realizados. Cada médico decide se quer solicitar a antecipação e avalia o custo antes de aceitar.</p>
      <p className="mt-4">Na primeira conversa, avaliamos o calendário de repasses e a possibilidade de começar por planilha, sem integrar sistemas.</p>
      <p className="mt-4 text-sm">Credenciamento e operações sujeitos à análise e às condições contratuais. Não envie dados de médicos ou pacientes nesta etapa.</p>
    </section>
    <section data-clarity-mask="true" className="bg-white border border-[#12382F]/15 p-6 lg:p-9">
      {ok ? <div role="status"><h2 className="font-editorial text-3xl">Pedido recebido</h2><p className="mt-3">Sua solicitação foi registrada para contato comercial pelo WhatsApp. O acesso ao painel depende da aprovação do cadastro.</p></div> :
      <form onSubmit={send} className="space-y-4 text-sm">
        <h2 className="font-editorial text-3xl">Solicitar credenciamento</h2>
        <label className="block">Empresa<input className={field} autoComplete="organization" name="empresa" required minLength={2} maxLength={100}/></label>
        <label className="block">Seu nome<input className={field} name="responsavel" autoComplete="name" required minLength={2} maxLength={100}/></label>
        <label className="block">WhatsApp com DDD<input className={field} name="whatsapp" type="tel" autoComplete="tel" placeholder="(41) 90000-0000" required maxLength={24}/></label>
        <label className="block">Quantos médicos recebem pela empresa? (opcional)<select name="equipe" className={field}>
          <option value="">Selecione</option>{["1–20","21–50","51–100","101–300","301+"].map(v=><option key={v}>{v}</option>)}
        </select></label>
        <label className="block"><input type="checkbox" required name="consent"/> Solicito contato da Avellari pelo WhatsApp sobre o credenciamento. <Link className="underline" href="/politica-de-privacidade" target="_blank">Privacidade</Link></label>
        <button disabled={busy} className="w-full p-4 bg-[#12382F] text-white font-semibold disabled:opacity-60">{busy?"Enviando…":"Quero credenciar minha empresa"}</button>
        {error && <p role="alert">{error} <Link className="underline" href="/contato">Contato</Link></p>}
      </form>}
      <Link href="/empresas" className="block text-sm mt-5 underline">Já sou parceiro · Acessar painel</Link>
    </section>
  </main><Footer/></>;
}
