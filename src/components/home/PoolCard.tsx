"use client";

import { motion } from "framer-motion";
import { CalendarDays, Receipt } from "lucide-react";
import { Ball } from "@/components/ui/Ball";
import { brl, brlFromCents, isoToBr, plural } from "@/lib/format";
import { simpleBetsIn, type GameEvaluation, type PoolEvaluation, type PrizeCounts } from "@/lib/lottery-math";
import type { Pool } from "@/lib/types";

function prizeParts(c: PrizeCounts) {
  return [
    c.sena ? plural(c.sena, "Sena") : null,
    c.quina ? plural(c.quina, "Quina") : null,
    c.quadra ? plural(c.quadra, "Quadra") : null,
  ].filter(Boolean) as string[];
}

function PrizeSeal({ counts, big = false }: { counts: PrizeCounts; big?: boolean }) {
  const parts = prizeParts(counts);
  if (!parts.length) return null;
  const tone = counts.sena ? "from-gold-300 to-gold-600 text-graphite-950" : counts.quina ? "from-gold-400 to-mega-500 text-graphite-950" : "from-mega-300 to-mega-600 text-graphite-950";
  return (
    <motion.span
      initial={{ scale: 0, rotate: -12 }}
      animate={{ scale: 1, rotate: -3 }}
      transition={{ type: "spring", stiffness: 300, damping: 14 }}
      className={`inline-flex items-center gap-1 rounded-full bg-linear-to-r px-3 py-1 font-extrabold uppercase tracking-wide shadow-lg ${tone} ${big ? "text-sm" : "text-[11px]"}`}
    >
      🏆 {parts.join(" + ")}
    </motion.span>
  );
}

function GameRow({ numbers, ev, hasDraw }: { numbers: number[]; ev: GameEvaluation | undefined; hasDraw: boolean }) {
  const hits = new Set(ev?.hits ?? []);
  return (
    <div className="rounded-xl border border-graphite-700 bg-graphite-850/80 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-zinc-100">{ev?.label}</span>
          <span className="rounded-md bg-graphite-700 px-1.5 py-0.5 text-[11px] text-zinc-400">
            {numbers.length} dezenas · {simpleBetsIn(numbers.length).toLocaleString("pt-BR")} jogos simples
          </span>
        </div>
        {hasDraw && (
          <span className={`text-xs font-bold ${hits.size >= 4 ? "text-mega-300" : "text-zinc-400"}`}>
            {hits.size} acerto{hits.size === 1 ? "" : "s"}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {numbers.map((n, i) => (
          <Ball key={n} n={n} size="sm" variant={hasDraw ? (hits.has(n) ? "hit" : "muted") : "default"} delay={hits.has(n) ? i * 0.03 : 0} />
        ))}
      </div>
      {ev && ev.gross > 0 && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-graphite-700 pt-2">
          <PrizeSeal counts={ev.counts} />
          <span className="text-xs text-zinc-400">
            Bruto do jogo: <b className="text-zinc-100">{brl(ev.gross)}</b>
          </span>
        </div>
      )}
    </div>
  );
}

export function PoolCard({ pool, ev, hasDraw, index }: { pool: Pool; ev: PoolEvaluation | undefined; hasDraw: boolean; index: number }) {
  const won = (ev?.gross ?? 0) > 0;
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.08 }}
      className={`card p-4 sm:p-5 ${won ? "ring-2 ring-gold-400/60 shadow-[0_0_40px_-10px_rgb(232_194_90/0.6)]" : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-mega-400">{pool.kind || "Bolão"}</p>
          <h3 className="mt-0.5 text-lg font-bold leading-snug text-zinc-50">{pool.name}</h3>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-400">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5" /> Aposta: {isoToBr(pool.betDate)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Receipt className="size-3.5" /> Pago: {brlFromCents(pool.paidCents)}
            </span>
          </div>
          {pool.notes && <p className="mt-1 text-[11px] text-zinc-500">{pool.notes}</p>}
        </div>
        <div className="shrink-0 text-right">
          <div className="font-display text-3xl leading-none text-gold-300">
            {pool.myShares}/{pool.totalShares}
          </div>
          <div className="text-[11px] uppercase tracking-wider text-zinc-500">{pool.shareLabel ?? "nossa cota"}</div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {pool.games.map((g) => (
          <GameRow key={g.id} numbers={g.numbers} ev={ev?.games.find((e) => e.gameId === g.id)} hasDraw={hasDraw} />
        ))}
      </div>

      {ev && won && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-400/40 bg-gold-500/10 p-3">
          <PrizeSeal counts={ev.counts} big />
          <div className="text-right text-sm">
            <div className="text-zinc-400">
              Bruto: <b className="text-zinc-100">{brl(ev.gross)}</b>
            </div>
            <div className="font-bold text-gold-300">
              Nossa cota ({pool.myShares}/{pool.totalShares}): {brl(ev.ourShare)}
            </div>
          </div>
        </div>
      )}
    </motion.article>
  );
}
