"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

export interface FaqItem {
  question: string;
  answer: string;
}

export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[#12382F]/14 border-y border-[#12382F]/14">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question}>
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-5 text-left"
            >
              <span className="text-sm font-semibold text-[#171B1D] sm:text-base">
                {item.question}
              </span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-[#12382F] transition-transform duration-200 ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>
            {isOpen && (
              <p className="pb-5 pr-8 text-sm leading-relaxed text-[#55615D]">
                {item.answer}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function ScrollToSimulatorButton({
  label = "Simular antecipação",
  variant = "light",
}: {
  label?: string;
  variant?: "light" | "dark";
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const el = document.getElementById("simulador");
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
        window.dispatchEvent(new Event("avellari:focus-simulator"));
      }}
      className={`inline-flex items-center justify-center px-7 py-3.5 text-sm font-semibold tracking-[0.01em] transition-colors ${
        variant === "light"
          ? "bg-[#C4A875] text-[#0B241E] hover:bg-[#d2ba8d]"
          : "bg-[#12382F] text-[#FFFFFF] hover:bg-[#0B241E]"
      }`}
    >
      {label}
    </button>
  );
}
