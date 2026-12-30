"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Flame } from "lucide-react";
import { useState } from "react";
import { BALL_MAX, pad2 } from "@/lib/lottery-math";

/** Mapa de calor 01–60: quantas vezes cada dezena aparece nos nossos jogos. */
export function CoverageMap({ frequency, max, unique, drawn }: { frequency: number[]; max: number; unique: number; drawn: number[] }) {
  const [open, setOpen] = useState(false);
  const drawnSet = new Set(drawn);
  const color = (count: number) => {
    if (count === 0) return "bg-graphite-850 text-zinc-600";
    const t = max <= 1 ? 1 : (count - 1) / (max - 1);
    if (t < 0.34) return "bg-mega-600/40 text-mega-100";
    if (t < 0.67) return "bg-mega-500/70 text-white";
    return "bg-gold-500 text-graphite-950";
  };
  return (
    <section className="card overflow-hidden">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 p-4 text-left" aria-expanded={open}>
        <span className="flex items-center gap-2">
          <Flame className="size-5 text-gold-400" />
          <span>
            <span className="block font-bold text-zinc-100">Mapa de calor do volante</span>
            <span className="block text-xs text-zinc-400">
              Cobrimos {unique} de 60 dezenas · {60 - unique} ficaram de fora
            </span>
          </span>
        </span>
        <ChevronDown className={`size-5 text-zinc-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden">
            <div className="px-4 pb-4">
              <div className="grid grid-cols-10 gap-1 sm:gap-1.5">
                {Array.from({ length: BALL_MAX }, (_, i) => i + 1).map((n) => (
                  <div
                    key={n}
                    title={`${pad2(n)}: em ${frequency[n]} jogo(s)`}
                    className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-xs font-bold tabular-nums sm:text-sm ${color(frequency[n])} ${
                      drawnSet.has(n) ? "ring-2 ring-white" : ""
                    }`}
                  >
                    {pad2(n)}
                    {frequency[n] > 0 && <span className="text-[9px] font-semibold opacity-80">×{frequency[n]}</span>}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                <Legend className="bg-graphite-850" label="fora" />
                <Legend className="bg-mega-600/40" label="1 jogo" />
                <Legend className="bg-mega-500/70" label="vários" />
                <Legend className="bg-gold-500" label={`mais repetida (×${max})`} />
                {drawn.length > 0 && <Legend className="bg-transparent ring-2 ring-white" label="sorteada" />}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className={`size-3 rounded ${className}`} /> {label}
    </span>
  );
}
