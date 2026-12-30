"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Volume2, VolumeX } from "lucide-react";
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  MillionaireCelebrationOverlay,
  type CelebrationLevel,
} from "@/components/celebration/MillionaireCelebrationOverlay";
import { coverage, evaluateAll, simpleBetsIn, type PrizeStatus } from "@/lib/lottery-math";
import { STATUS_PHRASES } from "@/lib/phrases";
import { unlockAudio } from "@/lib/sound";
import type { AppState, PrizeValues } from "@/lib/types";
import { CoverageMap } from "./CoverageMap";
import { Dashboard } from "./Dashboard";
import { DrawBoard } from "./DrawBoard";
import { PoolCard } from "./PoolCard";
import { Simulator } from "./Simulator";

const POLL_MS = 20_000;
const SOUND_KEY = "bolao:sound";

// Preferência de som salva no aparelho (localStorage), lida via useSyncExternalStore.
const soundListeners = new Set<() => void>();
const soundStore = {
  subscribe(cb: () => void) {
    soundListeners.add(cb);
    window.addEventListener("storage", cb);
    return () => {
      soundListeners.delete(cb);
      window.removeEventListener("storage", cb);
    };
  },
  get: () => window.localStorage.getItem(SOUND_KEY) === "1",
  set(on: boolean) {
    window.localStorage.setItem(SOUND_KEY, on ? "1" : "0");
    soundListeners.forEach((cb) => cb());
  },
};

const LEVEL_BY_STATUS: Partial<Record<PrizeStatus, CelebrationLevel>> = { quadra: 1, quina: 2, sena: 3 };

interface Celebration {
  open: boolean;
  level: CelebrationLevel;
  preview: boolean;
  amount: number | null;
  perHead: number | null;
  counts?: { sena: number; quina: number; quadra: number };
}

/** Valor oficial quando existir; senão, a estimativa configurada no admin. */
function effectivePrizes(official: PrizeValues | undefined, estimated: PrizeValues, forceEstimate: boolean) {
  const pick = (k: keyof PrizeValues) => (!forceEstimate && official && official[k] > 0 ? official[k] : estimated[k]);
  const prizes = { sena: pick("sena"), quina: pick("quina"), quadra: pick("quadra") };
  const usingEstimate = forceEstimate || !official || (["sena", "quina", "quadra"] as const).some((k) => official[k] <= 0);
  return { prizes, usingEstimate };
}

export function HomeClient({ initialState }: { initialState: AppState }) {
  const [state, setState] = useState(initialState);
  const [sim, setSim] = useState<number[] | null>(null);
  const soundOn = useSyncExternalStore(soundStore.subscribe, soundStore.get, () => false);
  const [toast, setToast] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<Celebration>({ open: false, level: 1, preview: false, amount: null, perHead: null });

  const { pools, result, settings } = state;
  const drawn = useMemo(() => sim ?? result?.numbers ?? [], [sim, result]);
  const { prizes, usingEstimate } = useMemo(
    () => effectivePrizes(result?.prizes, settings.estimatedPrizes, sim !== null),
    [result, settings.estimatedPrizes, sim],
  );

  const ev = useMemo(() => evaluateAll(pools, drawn, prizes, settings.participants), [pools, drawn, prizes, settings.participants]);
  const cov = useMemo(() => coverage(pools), [pools]);
  const simpleBets = useMemo(() => pools.reduce((acc, p) => acc + p.games.reduce((a, g) => a + simpleBetsIn(g.numbers.length), 0), 0), [pools]);
  const totalPaid = pools.reduce((acc, p) => acc + p.paidCents, 0);
  const ourNumbers = useMemo(() => new Set(pools.flatMap((p) => p.games.flatMap((g) => g.numbers))), [pools]);
  const dreamGame = pools[0]?.games[0]?.numbers ?? [];

  const toggleSound = useCallback(() => {
    const next = !soundStore.get();
    if (next) unlockAudio();
    soundStore.set(next);
  }, []);

  // Atualiza sozinho (o admin pode estar lançando as dezenas ao vivo).
  useEffect(() => {
    let stopped = false;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/state", { cache: "no-store" });
        if (res.ok && !stopped) setState((await res.json()) as AppState);
      } catch {
        /* sem internet no meio da virada: tenta de novo depois */
      }
    };
    const id = window.setInterval(refresh, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      stopped = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  // Celebração automática quando o resultado real dá prêmio (uma vez por resultado, por sessão).
  const realEv = sim ? null : ev;
  useEffect(() => {
    if (!realEv || !result) return;
    const level = LEVEL_BY_STATUS[realEv.status];
    if (!level) return;
    const signature = `celebrated:${result.contest}:${result.numbers.join("-")}:${level}`;
    if (window.sessionStorage.getItem(signature)) return;
    const { ourShare, perHead, counts } = realEv;
    // Pequeno atraso para as bolinhas acenderem antes da festa começar.
    const id = window.setTimeout(() => {
      window.sessionStorage.setItem(signature, "1");
      setCelebration({ open: true, level, preview: false, amount: ourShare, perHead, counts });
    }, 1200);
    return () => window.clearTimeout(id);
  }, [realEv, result]);

  const closeCelebration = useCallback(() => setCelebration((c) => ({ ...c, open: false })), []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 4500);
  };

  const simulate = (numbers: number[]) => {
    setSim(numbers);
    window.scrollTo({ top: 0, behavior: "smooth" });
    const simEv = evaluateAll(pools, numbers, effectivePrizes(undefined, settings.estimatedPrizes, true).prizes, settings.participants);
    const level = LEVEL_BY_STATUS[simEv.status];
    if (level) {
      window.setTimeout(
        () => setCelebration({ open: true, level, preview: true, amount: simEv.ourShare, perHead: simEv.perHead, counts: simEv.counts }),
        900,
      );
    } else {
      showToast(STATUS_PHRASES.none);
    }
  };

  /** Prévia de cada nível usando o primeiro jogo como "e se". */
  const preview = (level: CelebrationLevel) => {
    if (soundOn) unlockAudio();
    if (!dreamGame.length) {
      setCelebration({ open: true, level, preview: true, amount: null, perHead: null });
      return;
    }
    const hits = level === 3 ? 6 : level === 2 ? 5 : 4;
    const outside = Array.from({ length: 60 }, (_, i) => i + 1).filter((n) => !dreamGame.includes(n));
    const fake = [...dreamGame.slice(0, hits), ...outside.slice(0, 6 - hits)];
    const p = evaluateAll(pools, fake, effectivePrizes(undefined, settings.estimatedPrizes, true).prizes, settings.participants);
    setCelebration({ open: true, level, preview: true, amount: p.ourShare, perHead: p.perHead, counts: p.counts });
  };

  return (
    <>
      <DrawBoard settings={settings} result={result} drawn={drawn} simulating={sim !== null} />

      <main className="pb-24">
        <Dashboard
          ev={ev}
          coverageUnique={cov.unique}
          simpleBets={simpleBets}
          totalPaidCents={totalPaid}
          participants={settings.participants}
          usingEstimate={usingEstimate}
          simulating={sim !== null}
        />

        <div className="mx-auto mt-4 flex max-w-5xl justify-center px-4">
          <motion.button
            type="button"
            whileTap={{ scale: 0.95 }}
            onClick={() => preview(3)}
            className="btn-gold w-full py-3 text-base sm:w-auto sm:px-8"
          >
            💸 Testar Modo Milionário (Prévia da Resenha)
          </motion.button>
        </div>

        <section className="mx-auto mt-10 max-w-5xl px-4" aria-label="Nossos jogos">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="font-display text-4xl leading-none tracking-wide">
              <span className="gold-text">Nossos Jogos</span>
            </h2>
            <p className="text-xs text-zinc-500">
              {pools.length} bolões · {ev.totalGames} jogos
            </p>
          </div>
          <div className="space-y-4">
            {pools.map((pool, i) => (
              <PoolCard key={pool.id} pool={pool} ev={ev.pools.find((p) => p.poolId === pool.id)} hasDraw={drawn.length > 0} index={i} />
            ))}
            {pools.length === 0 && (
              <p className="card p-6 text-center text-zinc-400">Nenhum bolão cadastrado ainda. Bora lá no /admin cadastrar!</p>
            )}
          </div>
        </section>

        <div className="mx-auto mt-6 max-w-5xl space-y-4 px-4">
          <CoverageMap frequency={cov.frequency} max={cov.max} unique={cov.unique} drawn={drawn} />
          <Simulator
            active={sim !== null}
            onSimulate={simulate}
            onExit={() => setSim(null)}
            onPreview={preview}
            ourNumbers={ourNumbers}
            dreamGame={dreamGame}
          />
        </div>

        <footer className="mx-auto mt-10 max-w-5xl px-4 text-center text-xs text-zinc-600">
          Valores estimados. Confira sempre o resultado oficial e o rateio no site da Caixa. Jogue com responsabilidade. 💈
        </footer>
      </main>

      <button
        type="button"
        onClick={toggleSound}
        className="fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-gold-500/40 bg-graphite-900/90 px-4 py-2.5 text-sm font-semibold text-gold-200 shadow-xl backdrop-blur"
        aria-pressed={soundOn}
      >
        {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        {soundOn ? "Som ligado" : "Ativar som"}
      </button>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            className="fixed inset-x-4 bottom-20 z-50 mx-auto max-w-md rounded-2xl border border-zinc-600 bg-graphite-800 p-4 text-center text-sm font-semibold text-zinc-100 shadow-2xl"
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>

      <MillionaireCelebrationOverlay
        open={celebration.open}
        level={celebration.level}
        preview={celebration.preview}
        amount={celebration.amount}
        perHead={settings.participants > 1 ? celebration.perHead : null}
        counts={celebration.counts}
        memes={settings.memes}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        onClose={closeCelebration}
      />
    </>
  );
}
