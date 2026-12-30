"use client";

import { Dices, Play, RotateCcw, Sparkles, X } from "lucide-react";
import { useState } from "react";
import { NumberPicker } from "@/components/ui/NumberPicker";
import type { CelebrationLevel } from "@/components/celebration/MillionaireCelebrationOverlay";

function randomSix(pool?: number[]): number[] {
  const source = pool && pool.length >= 6 ? [...pool] : Array.from({ length: 60 }, (_, i) => i + 1);
  for (let i = source.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [source[i], source[j]] = [source[j], source[i]];
  }
  return source.slice(0, 6).sort((a, b) => a - b);
}

export function Simulator({
  active,
  onSimulate,
  onExit,
  onPreview,
  ourNumbers,
  dreamGame,
}: {
  active: boolean;
  onSimulate: (numbers: number[]) => void;
  onExit: () => void;
  onPreview: (level: CelebrationLevel) => void;
  ourNumbers: Set<number>;
  dreamGame: number[];
}) {
  const [picked, setPicked] = useState<number[]>([]);
  return (
    <section className="card p-4 sm:p-5" aria-label="Simulador de resultado">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold text-zinc-50">
            <Sparkles className="size-5 text-fuchsia-400" /> Simulador “e se sair esses números?”
          </h2>
          <p className="mt-0.5 text-sm text-zinc-400">Marque 6 dezenas e veja o que a gente ganharia. Roda só no seu aparelho — não muda nada no bolão.</p>
        </div>
        {active && (
          <button type="button" onClick={onExit} className="btn-ghost">
            <X className="size-4" /> Sair da simulação
          </button>
        )}
      </div>

      <div className="mt-4">
        <NumberPicker selected={picked} onChange={setPicked} max={6} highlight={ourNumbers} />
        <p className="mt-2 text-xs text-zinc-500">
          {picked.length}/6 marcadas · anel dourado = dezena que está em algum jogo nosso
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn-gold" disabled={picked.length !== 6} onClick={() => onSimulate(picked)}>
          <Play className="size-4" /> Simular resultado
        </button>
        <button type="button" className="btn-ghost" onClick={() => setPicked(randomSix())}>
          <Dices className="size-4" /> Aleatório
        </button>
        <button type="button" className="btn-ghost" onClick={() => setPicked(randomSix(dreamGame))} title="Sorteia 6 dezenas de um jogo nosso">
          🤑 Me deixa sonhar
        </button>
        <button type="button" className="btn-ghost" onClick={() => setPicked([])} disabled={!picked.length}>
          <RotateCcw className="size-4" /> Limpar
        </button>
      </div>

      <div className="mt-5 rounded-xl border border-gold-500/25 bg-gold-500/5 p-3">
        <p className="text-sm font-semibold text-gold-200">💸 Testar Modo Milionário (Prévia da Resenha)</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button type="button" className="btn-ghost" onClick={() => onPreview(1)}>
            Quadra 🍻
          </button>
          <button type="button" className="btn-ghost" onClick={() => onPreview(2)}>
            Quina 🔥
          </button>
          <button type="button" className="btn-gold" onClick={() => onPreview(3)}>
            SENA 🛩️
          </button>
        </div>
      </div>
    </section>
  );
}
