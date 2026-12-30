"use client";

import { motion } from "framer-motion";
import { Crown, Grid3x3, Target, Ticket, Trophy, Users, Wallet } from "lucide-react";
import type { ReactNode } from "react";
import { brl, int } from "@/lib/format";
import type { OverallEvaluation } from "@/lib/lottery-math";
import { STATUS_LABEL, STATUS_PHRASES } from "@/lib/phrases";

const statusStyle = {
  waiting: "border-gold-500/30 bg-gold-500/5 text-gold-200",
  live: "border-sky-400/30 bg-sky-500/5 text-sky-200",
  none: "border-zinc-500/30 bg-zinc-500/5 text-zinc-300",
  quadra: "border-mega-400/40 bg-mega-500/10 text-mega-300",
  quina: "border-gold-400/50 bg-gold-500/10 text-gold-200",
  sena: "border-gold-300 bg-linear-to-r from-gold-500/25 via-mega-500/20 to-gold-500/25 text-white",
} as const;

function Stat({ icon, label, value, hint, accent = false }: { icon: ReactNode; label: string; value: ReactNode; hint?: ReactNode; accent?: boolean }) {
  return (
    <div className={`card p-4 ${accent ? "ring-1 ring-gold-400/40" : ""}`}>
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        <span className="text-gold-400">{icon}</span>
        {label}
      </div>
      <div className="mt-1.5 font-display text-3xl leading-none tabular-nums text-zinc-50 sm:text-4xl">{value}</div>
      {hint && <div className="mt-1 text-xs text-zinc-500">{hint}</div>}
    </div>
  );
}

function PrizeTier({ label, count, active }: { label: string; count: number; active: boolean }) {
  return (
    <div className={`rounded-xl border px-3 py-2.5 text-center ${active ? "border-mega-400/60 bg-mega-500/15" : "border-graphite-600 bg-graphite-850"}`}>
      <div className={`font-display text-3xl tabular-nums leading-none ${active ? "text-mega-300" : "text-zinc-500"}`}>{int(count)}</div>
      <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{label}</div>
    </div>
  );
}

export function Dashboard({
  ev,
  coverageUnique,
  simpleBets,
  totalPaidCents,
  participants,
  usingEstimate,
  simulating,
}: {
  ev: OverallEvaluation;
  coverageUnique: number;
  simpleBets: number;
  totalPaidCents: number;
  participants: number;
  usingEstimate: boolean;
  simulating: boolean;
}) {
  const hasDraw = ev.drawnCount > 0;
  return (
    <section className="mx-auto max-w-5xl px-4" aria-label="Painel de premiação">
      <motion.div
        key={ev.status}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`-mt-4 rounded-2xl border px-4 py-4 text-center shadow-xl backdrop-blur sm:px-6 ${statusStyle[ev.status]}`}
        role="status"
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.25em] opacity-70">{STATUS_LABEL[ev.status]}</p>
        <p className={`mt-1 font-semibold ${ev.status === "sena" ? "text-lg sm:text-2xl" : "text-base sm:text-lg"}`}>{STATUS_PHRASES[ev.status]}</p>
      </motion.div>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat icon={<Ticket className="size-4" />} label="Total de jogos" value={ev.totalGames} hint={`${int(simpleBets)} apostas simples`} />
        <Stat
          icon={<Grid3x3 className="size-4" />}
          label="Cobertura"
          value={
            <>
              {coverageUnique}
              <span className="text-xl text-zinc-500">/60</span>
            </>
          }
          hint={`${Math.round((coverageUnique / 60) * 100)}% do volante`}
        />
        <Stat
          icon={<Target className="size-4" />}
          label="Total de acertos"
          value={hasDraw ? ev.totalHits : "—"}
          hint={hasDraw ? `Melhor jogo: ${ev.bestHits} acerto${ev.bestHits === 1 ? "" : "s"}` : "Aguardando dezenas"}
        />
        <Stat icon={<Wallet className="size-4" />} label="Investimento" value={brl(totalPaidCents / 100)} hint="Soma das nossas cotas" />
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1.2fr]">
        <div className="card p-4">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Trophy className="size-4 text-gold-400" /> Prêmios ganhos (todos os jogos)
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <PrizeTier label="Senas" count={ev.counts.sena} active={ev.counts.sena > 0} />
            <PrizeTier label="Quinas" count={ev.counts.quina} active={ev.counts.quina > 0} />
            <PrizeTier label="Quadras" count={ev.counts.quadra} active={ev.counts.quadra > 0} />
          </div>
        </div>
        <div className={`card relative overflow-hidden p-4 ${ev.ourShare > 0 ? "ring-2 ring-gold-400/60" : ""}`}>
          {ev.ourShare > 0 && <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-gold-400/20 blur-3xl" />}
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
            <Crown className="size-4 text-gold-400" /> Prêmio estimado da nossa cota
          </div>
          <div className={`mt-2 font-display text-4xl leading-none tabular-nums sm:text-5xl ${ev.ourShare > 0 ? "gold-text" : "text-zinc-500"}`}>
            {brl(ev.ourShare)}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400">
            <span>Bruto dos bolões: {brl(ev.gross)}</span>
            {participants > 1 && (
              <span className="inline-flex items-center gap-1 font-semibold text-mega-300">
                <Users className="size-3.5" /> {brl(ev.perHead ?? 0)} por cabeça ({participants} pessoas)
              </span>
            )}
          </div>
          {hasDraw && usingEstimate && (
            <p className="mt-2 text-[11px] text-zinc-500">
              {simulating ? "Simulação com valores estimados de prêmio." : "Rateio oficial ainda não informado: usando valores estimados."}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
