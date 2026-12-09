"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { AvellariLogo } from "./AvellariLogo";

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#12382F]/12 bg-[#F4F1EA]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:h-16 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Avellari — Página inicial">
          <AvellariLogo size="md" />
        </Link>

        {/* Exact 4-link minimal navigation per specification */}
        <nav
          aria-label="Navegação principal"
          className="hidden items-center gap-8 md:flex"
        >
          <Link
            href="/#como-funciona"
            className="text-[13px] font-medium tracking-[0.01em] text-[#171B1D]/80 transition-colors hover:text-[#12382F]"
          >
            Como funciona
          </Link>
          <Link
            href="/#para-empresas"
            className="text-[13px] font-medium tracking-[0.01em] text-[#171B1D]/80 transition-colors hover:text-[#12382F]"
          >
            Para empresas
          </Link>
          <Link
            href="/#faq"
            className="text-[13px] font-medium tracking-[0.01em] text-[#171B1D]/80 transition-colors hover:text-[#12382F]"
          >
            Perguntas frequentes
          </Link>
          <Link
            href="/acompanhar"
            className="border border-[#12382F]/25 px-4 py-1.5 text-[13px] font-medium text-[#12382F] transition-colors hover:border-[#12382F] hover:bg-[#12382F] hover:text-[#FFFFFF]"
          >
            Acompanhar solicitação
          </Link>
        </nav>

        <div className="flex items-center gap-3 md:hidden">
          <Link
            href="/acompanhar"
            className="text-xs font-medium text-[#12382F] underline underline-offset-4"
          >
            Acompanhar
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Fechar menu" : "Abrir menu"}
            className="p-1.5 text-[#12382F]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[#12382F]/12 bg-[#FFFFFF] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              href="/#como-funciona"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-sm font-medium text-[#171B1D]"
            >
              Como funciona
            </Link>
            <Link
              href="/#para-empresas"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-sm font-medium text-[#171B1D]"
            >
              Para empresas
            </Link>
            <Link
              href="/#faq"
              onClick={() => setMobileOpen(false)}
              className="py-1.5 text-sm font-medium text-[#171B1D]"
            >
              Perguntas frequentes
            </Link>
            <Link
              href="/acompanhar"
              onClick={() => setMobileOpen(false)}
              className="mt-1 border border-[#12382F] bg-[#12382F] px-4 py-2.5 text-center text-sm font-medium text-[#FFFFFF]"
            >
              Acompanhar solicitação
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
