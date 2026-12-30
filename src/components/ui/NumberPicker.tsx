"use client";

import { BALL_MAX, pad2 } from "@/lib/lottery-math";

/** Grade 01–60 clicável. Usada no simulador e no admin. */
export function NumberPicker({
  selected,
  onChange,
  max,
  highlight,
  compact = false,
}: {
  selected: number[];
  onChange: (next: number[]) => void;
  max: number;
  /** Dezenas para destacar com um anel (ex: as que temos nos jogos) */
  highlight?: Set<number>;
  compact?: boolean;
}) {
  const set = new Set(selected);
  const full = selected.length >= max;
  const toggle = (n: number) => {
    if (set.has(n)) onChange(selected.filter((x) => x !== n));
    else if (!full) onChange([...selected, n].sort((a, b) => a - b));
  };
  return (
    <div className="grid grid-cols-10 gap-1 sm:gap-1.5" role="group" aria-label="Seletor de dezenas">
      {Array.from({ length: BALL_MAX }, (_, i) => i + 1).map((n) => {
        const on = set.has(n);
        return (
          <button
            key={n}
            type="button"
            onClick={() => toggle(n)}
            disabled={!on && full}
            aria-pressed={on}
            className={`aspect-square rounded-full font-bold tabular-nums transition ${compact ? "text-[11px]" : "text-xs sm:text-sm"} ${
              on
                ? "bg-linear-to-b from-mega-300 to-mega-600 text-graphite-950 shadow-[0_0_12px_-2px_rgb(47_208_138/0.9)]"
                : "bg-graphite-800 text-zinc-300 hover:bg-graphite-700 disabled:opacity-35"
            } ${highlight?.has(n) && !on ? "ring-1 ring-gold-500/50" : ""}`}
          >
            {pad2(n)}
          </button>
        );
      })}
    </div>
  );
}
