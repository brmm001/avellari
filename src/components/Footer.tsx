import React from "react";
import Link from "next/link";
import { AvellariLogo } from "./AvellariLogo";

export function Footer() {
  return (
    <footer className="border-t border-[#12382F]/15 bg-[#0B241E] text-[#F4F1EA]">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <AvellariLogo variant="light" size="lg" showTagline />
            <p className="mt-5 text-sm leading-relaxed text-[#F4F1EA]/75">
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
              Soluções
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#F4F1EA]/80">
              <li>
                <Link
                  href="/antecipacao-de-plantoes-medicos"
                  className="hover:text-[#FFFFFF]"
                >
                  Antecipação de plantões médicos
                </Link>
              </li>
              <li>
                <Link
                  href="/antecipacao-de-honorarios-medicos"
                  className="hover:text-[#FFFFFF]"
                >
                  Antecipação de honorários médicos
                </Link>
              </li>
              <li>
                <Link
                  href="/antecipacao-de-nota-fiscal-medica"
                  className="hover:text-[#FFFFFF]"
                >
                  Antecipação de nota fiscal médica
                </Link>
              </li>
              <li>
                <Link
                  href="/antecipacao-de-recebiveis-medicos-pj"
                  className="hover:text-[#FFFFFF]"
                >
                  Recebíveis para médicos PJ
                </Link>
              </li>
              <li>
                <Link
                  href="/antecipacao-para-empresas-medicas"
                  className="hover:text-[#FFFFFF]"
                >
                  Para empresas médicas
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
              Acessos
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#F4F1EA]/80">
              <li>
                <Link href="/acompanhar" className="hover:text-[#FFFFFF]">
                  Acompanhar solicitação
                </Link>
              </li>
              <li>
                <Link href="/medico" className="hover:text-[#FFFFFF]">
                  Painel do médico
                </Link>
              </li>
              <li>
                <Link href="/empresas" className="hover:text-[#FFFFFF]">
                  Painel das empresas
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#FFFFFF]">
                  Área interna
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#C4A875]">
              Transparência e LGPD
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-[#F4F1EA]/80">
              <li>
                <Link
                  href="/politica-de-privacidade"
                  className="hover:text-[#FFFFFF]"
                >
                  Política de Privacidade (LGPD)
                </Link>
              </li>
              <li>
                <Link href="/termos-de-uso" className="hover:text-[#FFFFFF]">
                  Termos de Uso e Condições
                </Link>
              </li>
            </ul>
            <p className="mt-4 text-[11px] leading-relaxed text-[#F4F1EA]/50">
              Nunca solicitamos dados clínicos ou prontuários de pacientes.
              Todas as operações estão sujeitas à análise do recebível,
              confirmação do pagador e aprovação do parceiro financeiro.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-[#F4F1EA]/12 pt-6 text-[11px] text-[#F4F1EA]/50 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} avellari. Todos os direitos reservados.</p>
          <p>Entrou. Simulou. Solicitou.</p>
        </div>
      </div>
    </footer>
  );
}
