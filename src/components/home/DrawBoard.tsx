"use client";

import { motion } from "framer-motion";
import { Lock, Sparkles } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Ball } from "@/components/ui/Ball";
import { BarberPole } from "@/components/ui/BarberPole";
import { pad2 } from "@/lib/lottery-math";
import type { DrawResult, Settings } from "@/lib/types";
import { Countdown } from "./Countdown";

/** Bolinhas "embaralhando" enquanto o sorteio não sai. */
function ShufflingBalls() {
  const [nums, setNums] = useState<number[]>([10, 20, 30, 40, 50, 60]);
  useEffect(() => {
    const id = window.setInterval(() => setNums((prev) => prev.map(() => 1 + Math.floor(Math.random() * 60))), 140);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div className="flex justify-center gap-2 sm:gap-3" aria-label="Aguardando sorteio">
      {nums.map((n, i) => (
        <motion.span
          key={i}
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
          className="inline-flex size-12 items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#3a3a43,#16161a_70%)] font-bold tabular-nums text-zinc-500 ring-1 ring-gold-500/20 sm:size-16 sm:text-2xl"
        >
          {pad2(n)}
        </motion.span>
      ))}
    </div>
  );
}

export function DrawBoard({
  settings,
  result,
  drawn,
  simulating,
}: {
  settings: Settings;
  result: DrawResult | null;
  drawn: number[];
  simulating: boolean;
}) {
  const contest = result?.contest ?? settings.contest;
  const slots = Array.from({ length: 6 }, (_, i) => drawn[i] ?? null);
  return (
    <header className="relative overflow-hidden border-b border-gold-500/15 bg-[linear-gradient(180deg,rgb(32_152_105/0.12),transparent)]">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-4">
        <div className="flex items-center gap-2.5">
          <BarberPole className="h-9 w-2.5" />
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-500">Bolão da</p>
            <p className="font-display text-xl leading-none tracking-wide text-zinc-100 sm:text-2xl">{settings.shopName}</p>
          </div>
        </div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-zinc-500 transition hover:bg-white/5 hover:text-gold-300"
        >
          <Lock className="size-3.5" /> Admin
        </Link>
      </div>

      <div className="mx-auto max-w-5xl px-4 pb-8 pt-6 text-center">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-mega-400">Mega da Virada · Concurso {contest}</p>
        <h1 className="mt-1 font-display text-5xl leading-none sm:text-7xl">
          <span className="gold-text">Placar Oficial</span>
        </h1>
        {result?.drawDate && !simulating && <p className="mt-1 text-sm text-zinc-400">Sorteio de {result.drawDate}</p>}

        <div className="mt-6">
          {drawn.length === 0 ? (
            <div className="space-y-5">
              <ShufflingBalls />
              <Countdown target={settings.drawDateTime} />
            </div>
          ) : (
            <div className="flex flex-wrap justify-center gap-2 sm:gap-3">
              {slots.map((n, i) => (
                <Ball key={`${i}-${n}`} n={n} size="lg" variant={n ? "drawn" : "pending"} delay={i * 0.12} />
              ))}
            </div>
          )}
        </div>

        {simulating ? (
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/40 bg-fuchsia-500/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-fuchsia-300">
            <Sparkles className="size-3.5" /> Modo simulação — só no seu celular, não altera nada
          </p>
        ) : drawn.length > 0 && drawn.length < 6 ? (
          <p className="mt-4 text-sm font-semibold text-gold-300">Acompanhando ao vivo: {drawn.length} de 6 dezenas</p>
        ) : null}
      </div>
    </header>
  );
}
