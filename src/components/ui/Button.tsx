"use client";

import { forwardRef } from "react";
import { audio } from "@/lib/audio";

type Variant = "primary" | "secondary" | "ghost" | "reward" | "danger";
type Size = "sm" | "md" | "lg";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: React.ReactNode;
  silent?: boolean;
}

const VARIANTS: Record<Variant, { outer: string; inner: string }> = {
  primary: { outer: "bg-holo", inner: "bg-gradient-to-b from-holo to-[#36c6e0] text-night-950 group-hover:brightness-110" },
  reward: { outer: "bg-sun", inner: "bg-gradient-to-b from-sun to-[#f5a524] text-night-950 group-hover:brightness-110" },
  secondary: { outer: "bg-line group-hover:bg-holo/70", inner: "bg-night-800 text-ink group-hover:bg-night-700" },
  ghost: { outer: "bg-transparent", inner: "bg-transparent text-muted group-hover:text-ink group-hover:bg-white/5" },
  danger: { outer: "bg-alert/60 group-hover:bg-alert", inner: "bg-night-800 text-alert group-hover:bg-alert/10" },
};

const SIZES: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5",
  md: "h-11 px-5 text-[15px] gap-2",
  lg: "h-14 px-7 text-lg gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "secondary", size = "md", icon, silent, className = "", children, onClick, onMouseEnter, ...rest },
  ref,
) {
  const v = VARIANTS[variant];
  return (
    <button
      ref={ref}
      {...rest}
      onClick={(e) => {
        if (!silent) audio.play("click");
        onClick?.(e);
      }}
      onMouseEnter={(e) => {
        if (!rest.disabled) audio.play("hover");
        onMouseEnter?.(e);
      }}
      className={`group relative chamfer-sm p-px font-display font-semibold uppercase tracking-wider transition-transform duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-40 ${v.outer} ${className}`}
    >
      <span className={`chamfer-sm flex h-full w-full items-center justify-center whitespace-nowrap transition ${v.inner} ${SIZES[size]}`}>
        {icon}
        {children}
      </span>
    </button>
  );
});
