"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);
  const targetMs = Date.parse(target);
  if (now === null || Number.isNaN(targetMs)) return <div className="h-14" />;
  const diff = targetMs - now;
  if (diff <= 0) {
    return <p className="font-display text-2xl tracking-wide text-mega-300 sm:text-3xl">O globo tá girando! Sorteio a qualquer momento 🎰</p>;
  }
  const { d, h, m, s } = parts(diff);
  const cells = [
    { v: d, l: "dias" },
    { v: h, l: "horas" },
    { v: m, l: "min" },
    { v: s, l: "seg" },
  ];
  return (
    <div className="flex justify-center gap-2 sm:gap-3" aria-live="off">
      {cells.map((c) => (
        <div key={c.l} className="min-w-14 rounded-xl border border-gold-500/25 bg-black/40 px-2 py-1.5 text-center sm:min-w-18">
          <div className="font-display text-3xl tabular-nums text-gold-300 sm:text-4xl">{String(c.v).padStart(2, "0")}</div>
          <div className="text-[10px] uppercase tracking-widest text-zinc-500">{c.l}</div>
        </div>
      ))}
    </div>
  );
}
