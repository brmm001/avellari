import React from "react";
import Link from "next/link";
import { AvellariLogo } from "./AvellariLogo";

export function Footer() {
  return (
    <footer className="border-t border-[#12382F]/15 bg-[#0B241E] text-[#F4F1EA]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-3">
            <AvellariLogo variant="light" size="lg" showTagline />
            <p className="mt-5 text-sm leading-relaxed text-[#F4F1EA]/80">
              Seu trabalho. Seu dinheiro. Seu tempo.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#F4F1EA]/55">
              A Avellari atua como plataforma tecnológica de originação e
              formalização de antecipação de recebíveis médicos junto a
              parceiros financeiros e adquirentes autorizados, sem custódia de
              recursos de terceiros.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
              Antecipação Médica
            </h3>
            <ul className="mt-4 space-y-2 text-xs text-[#F4F1EA]/80">
              <li><Link href="/como-funciona" className="hover:text-[#FFFFFF]">Como funciona</Link></li>
              <li><Link href="/simulador" className="hover:text-[#FFFFFF]">Simulador online</Link></li>
              <li><Link href="/antecipacao-de-honorarios-medicos" className="hover:text-[#FFFFFF]">Antecipação de honorários</Link></li>
              <li><Link href="/antecipacao-de-recebiveis-medicos" className="hover:text-[#FFFFFF]">Recebíveis médicos</Link></li>
              <li><Link href="/antecipacao-de-nota-fiscal-medica" className="hover:text-[#FFFFFF]">Nota fiscal médica (NFSe)</Link></li>
              <li><Link href="/antecipacao-para-medicos-pj" className="hover:text-[#FFFFFF]">Para médicos PJ</Link></li>
              <li><Link href="/antecipacao-para-medicos-autonomos" className="hover:text-[#FFFFFF]">Para médicos autônomos</Link></li>
              <li><Link href="/antecipacao-para-empresas-medicas" className="hover:text-[#FFFFFF]">Para empresas médicas</Link></li>
              <li><Link href="/para-hospitais" className="hover:text-[#FFFFFF]">Para hospitais</Link></li>
              <li><Link href="/para-gestoras-de-plantoes" className="hover:text-[#FFFFFF]">Para gestoras de plantões</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
              Conhecimento e Ferramentas
            </h3>
            <ul className="mt-4 space-y-2 text-xs text-[#F4F1EA]/80">
              <li><Link href="/ferramentas" className="hover:text-[#FFFFFF]">Ferramentas gratuitas (10)</Link></li>
              <li><Link href="/insights" className="hover:text-[#FFFFFF]">Avellari Insights</Link></li>
              <li><Link href="/glossario" className="hover:text-[#FFFFFF]">Glossário financeiro médico</Link></li>
              <li><Link href="/pesquisas" className="hover:text-[#FFFFFF]">Avellari Research</Link></li>
              <li><Link href="/taxas-e-condicoes" className="hover:text-[#FFFFFF]">Taxas e condições</Link></li>
              <li><Link href="/documentos-necessarios" className="hover:text-[#FFFFFF]">Documentos necessários</Link></li>
              <li><Link href="/perguntas-frequentes" className="hover:text-[#FFFFFF]">Perguntas frequentes</Link></li>
              <li><Link href="/regioes" className="hover:text-[#FFFFFF]">Atuação regional</Link></li>
              <li><Link href="/rss.xml" className="hover:text-[#FFFFFF]">Feed RSS</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
              Institucional e Acessos
            </h3>
            <ul className="mt-4 space-y-2 text-xs text-[#F4F1EA]/80">
              <li><Link href="/sobre" className="hover:text-[#FFFFFF]">Sobre a Avellari</Link></li>
              <li><Link href="/transparencia" className="hover:text-[#FFFFFF]">Transparência</Link></li>
              <li><Link href="/seguranca" className="hover:text-[#FFFFFF]">Segurança e LGPD</Link></li>
              <li><Link href="/equipe-editorial" className="hover:text-[#FFFFFF]">Equipe editorial</Link></li>
              <li><Link href="/politica-editorial" className="hover:text-[#FFFFFF]">Política editorial</Link></li>
              <li><Link href="/imprensa" className="hover:text-[#FFFFFF]">Imprensa / Press kit</Link></li>
              <li><Link href="/contato" className="hover:text-[#FFFFFF]">Contato</Link></li>
              <li><Link href="/politica-de-privacidade" className="hover:text-[#FFFFFF]">Política de Privacidade</Link></li>
              <li><Link href="/termos-de-uso" className="hover:text-[#FFFFFF]">Termos de Uso</Link></li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 border-t border-[#F4F1EA]/12 pt-3 text-[11px] text-[#C4A875]">
              <Link href="/acompanhar" className="hover:underline">Acompanhar</Link>
              <Link href="/medico" className="hover:underline">Painel Médico</Link>
              <Link href="/empresas" className="hover:underline">Painel Empresas</Link>
              <Link href="/admin" className="hover:underline">Área Interna</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#F4F1EA]/12 pt-6 text-[11px] text-[#F4F1EA]/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} avellari. Nunca solicitamos dados clínicos ou prontuários de pacientes.</p>
          <p>Entrou. Simulou. Solicitou.</p>
        </div>
      </div>
    </footer>
  );
}
