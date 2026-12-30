"use client";

import { motion } from "framer-motion";
import { pad2 } from "@/lib/lottery-math";

export type BallVariant = "default" | "hit" | "drawn" | "pending" | "muted";
type Size = "xs" | "sm" | "md" | "lg";

const sizes: Record<Size, string> = {
  xs: "size-7 text-[11px]",
  sm: "size-8 text-xs sm:size-9 sm:text-sm",
  md: "size-10 text-sm sm:size-11 sm:text-base",
  lg: "size-12 text-lg sm:size-16 sm:text-2xl",
};

const variants: Record<BallVariant, string> = {
  default:
    "bg-[radial-gradient(circle_at_30%_25%,#3a3a43,#1c1c21_70%)] text-zinc-200 ring-1 ring-white/10",
  hit: "bg-[radial-gradient(circle_at_30%_25%,#fff4cf,#e8c25a_45%,#a67d12)] text-graphite-950 ring-2 ring-mega-400 animate-glow",
  drawn:
    "bg-[radial-gradient(circle_at_30%_25%,#b8f5d9,#2fd08a_40%,#157a52)] text-graphite-950 ring-2 ring-gold-300/80 shadow-[0_0_24px_-4px_rgb(47_208_138/0.9)]",
  pending: "border-2 border-dashed border-gold-500/40 bg-graphite-850 text-gold-500/60",
  muted: "bg-graphite-800 text-zinc-500 ring-1 ring-white/5",
};

export function Ball({
  n,
  variant = "default",
  size = "sm",
  delay = 0,
  label,
}: {
  n: number | null;
  variant?: BallVariant;
  size?: Size;
  delay?: number;
  label?: string;
}) {
  const isHit = variant === "hit" || variant === "drawn";
  return (
    <motion.span
      initial={isHit ? { scale: 0.4, rotate: -90, opacity: 0 } : false}
      animate={{ scale: 1, rotate: 0, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 18, delay }}
      aria-label={label ?? (n ? `Dezena ${pad2(n)}${variant === "hit" ? " (acertou)" : ""}` : "Dezena pendente")}
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold tabular-nums ${sizes[size]} ${variants[variant]}`}
    >
      {n ? pad2(n) : "?"}
    </motion.span>
  );
}
