import React from "react";

interface AvellariLogoProps {
  variant?: "dark" | "light";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export function AvellariLogo({
  variant = "dark",
  size = "md",
  showTagline = false,
}: AvellariLogoProps) {
  const textColor = variant === "light" ? "text-[#F4F1EA]" : "text-[#12382F]";
  const taglineColor =
    variant === "light" ? "text-[#C4A875]" : "text-[#55615D]";
  const sizeClass =
    size === "sm"
      ? "text-[1.45rem]"
      : size === "lg"
        ? "text-[2.25rem]"
        : "text-[1.75rem]";

  return (
    <span className="inline-flex flex-col select-none">
      <span
        className={`font-editorial font-semibold lowercase leading-none tracking-[0.06em] ${sizeClass} ${textColor} inline-flex items-baseline gap-[0.14em]`}
      >
        <span>avellari</span>
        <span
          aria-hidden="true"
          className="inline-block h-[5px] w-[5px] rounded-full bg-[#C4A875] mb-[2px]"
        />
      </span>
      {showTagline && (
        <span
          className={`text-[10px] uppercase tracking-[0.2em] mt-1 font-medium ${taglineColor}`}
        >
          Inteligência financeira para médicos
        </span>
      )}
    </span>
  );
}
