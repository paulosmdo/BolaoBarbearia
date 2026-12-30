"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BarberPole } from "@/components/ui/BarberPole";
import { MemeImage } from "@/components/ui/MemeImage";
import { brl, plural } from "@/lib/format";
import type { PrizeCounts } from "@/lib/lottery-math";
import { VORCARO_QUOTES } from "@/lib/phrases";
import { chaChing, fanfare, playFile, playOnce, startBeat } from "@/lib/sound";
import type { MemeAssets } from "@/lib/types";
import {
  DancerFallback,
  DollarFallback,
  GoldClipper,
  GoldScissors,
  MagnataFallback,
  Nota200Fallback,
  PixelShades,
} from "./fallbacks";

export type CelebrationLevel = 1 | 2 | 3;

export interface CelebrationProps {
  open: boolean;
  level: CelebrationLevel;
  onClose: () => void;
  memes: MemeAssets;
  /** Valor da nossa cota (R$). null = não mostrar */
  amount: number | null;
  perHead?: number | null;
  counts?: PrizeCounts;
  soundOn: boolean;
  onToggleSound: () => void;
  /** Disparado pelo botão de teste / simulador */
  preview?: boolean;
}

const TITLES: Record<CelebrationLevel, { title: string; emoji: string; subtitle: string }> = {
  1: { title: "DEU QUADRA!", emoji: "🍻", subtitle: "Churrasco, cerveja gelada e degradê do ano inteiro garantidos!" },
  2: { title: "É QUINA NA CONTA!", emoji: "🔥💸", subtitle: "Barbeiro já tá olhando Hilux e cobrando o dobro no pezinho!" },
  3: { title: "APOCALIPSE MILIONÁRIO", emoji: "🛩️💰", subtitle: "FECHA A BARBEARIA, LIGA PRO VORCARO E PREPARA O JATINHO! 🛩️🥂💰" },
};

const BPM = 130;
const GOLD = ["#fff4cf", "#f5d98a", "#e8c25a", "#d4a62c", "#2fd08a", "#ffffff"];

export function MillionaireCelebrationOverlay(props: CelebrationProps) {
  return <AnimatePresence>{props.open && <OverlayContent key={`lvl-${props.level}`} {...props} />}</AnimatePresence>;
}

function rand(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function OverlayContent({ level, onClose, memes, amount, perHead, counts, soundOn, onToggleSound, preview }: CelebrationProps) {
  const reduce = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [beat, setBeat] = useState(0);
  const [quote, setQuote] = useState(0);
  const [shown, setShown] = useState(0);
  const [photoLoaded, setPhotoLoaded] = useState(false);

  // Notas e objetos voadores: gerados uma vez por abertura.
  const [notes] = useState(() => {
    const count = reduce ? 8 : [18, 30, 48][level - 1];
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      left: rand(-5, 95),
      width: rand(70, 130),
      duration: rand(3.2, 7),
      delay: rand(-7, 0),
      spinX: rand(180, 720) * (Math.random() > 0.5 ? 1 : -1),
      spinY: rand(180, 900),
      spinZ: rand(-60, 60),
      dollar: Math.random() < 0.3,
    }));
  });
  const [flyers] = useState(() =>
    Array.from({ length: reduce ? 2 : level * 3 }, (_, i) => ({
      id: i,
      kind: i % 2 === 0 ? "scissors" : "clipper",
      top: rand(5, 80),
      duration: rand(3, 6) / (level === 3 ? 1.6 : 1),
      delay: rand(0, 4),
      reverse: Math.random() > 0.5,
    })),
  );

  // Batida visual (pulso/neon).
  useEffect(() => {
    const id = window.setInterval(() => setBeat((b) => b + 1), 60000 / BPM);
    return () => window.clearInterval(id);
  }, []);

  // Frases do magnata.
  useEffect(() => {
    const id = window.setInterval(() => setQuote((q) => (q + 1) % VORCARO_QUOTES.length), 2600);
    return () => window.clearInterval(id);
  }, []);

  // Contador do valor subindo.
  useEffect(() => {
    if (amount === null) return;
    const controls = animate(0, amount, { duration: level === 3 ? 3.2 : 2, ease: "easeOut", onUpdate: setShown });
    return () => controls.stop();
  }, [amount, level]);

  // Confete dourado.
  useEffect(() => {
    if (!canvasRef.current) return;
    const shoot = confetti.create(canvasRef.current, { resize: true, useWorker: true });
    let shapes: confetti.Shape[] | undefined;
    try {
      if (level >= 2) shapes = [confetti.shapeFromText({ text: "💸", scalar: 2 }), confetti.shapeFromText({ text: "💰", scalar: 2 })];
    } catch {
      shapes = undefined;
    }
    void shoot({ particleCount: reduce ? 60 : 120 * level, spread: 100, startVelocity: 55, origin: { y: 0.6 }, colors: GOLD });
    const id = window.setInterval(
      () => {
        void shoot({ particleCount: 30 * level, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, colors: GOLD });
        void shoot({ particleCount: 30 * level, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, colors: GOLD });
        if (shapes) void shoot({ particleCount: 6 * level, spread: 160, origin: { y: 0.3 }, shapes, scalar: 2, gravity: 0.6 });
      },
      reduce ? 2500 : [1300, 750, 320][level - 1],
    );
    return () => {
      window.clearInterval(id);
      shoot.reset();
    };
  }, [level, reduce]);

  // Som: caixa registradora + fanfarra + batidão (ou arquivo mp3, se existir).
  useEffect(() => {
    if (!soundOn) return;
    let stopBeat: (() => void) | null = null;
    let el: HTMLAudioElement | null = null;
    let cancelled = false;
    void playOnce(memes.chaChing).then((ok) => ok || cancelled || chaChing());
    const t1 = window.setTimeout(() => fanfare(level), 350);
    const t2 = window.setTimeout(async () => {
      el = await playFile(memes.sound);
      if (cancelled) {
        el?.pause();
        return;
      }
      if (!el) stopBeat = startBeat(BPM);
    }, 1300);
    return () => {
      cancelled = true;
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      stopBeat?.();
      el?.pause();
    };
  }, [soundOn, level, memes.sound, memes.chaChing]);

  // ESC fecha, trava o scroll e fecha sozinho nos níveis menores.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const auto = level < 3 ? window.setTimeout(onClose, level === 1 ? 12000 : 18000) : undefined;
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
      window.clearTimeout(auto);
    };
  }, [level, onClose]);

  const pulse = beat % 2 === 0;
  const { title, emoji, subtitle } = TITLES[level];
  const countsText = useMemo(() => {
    if (!counts) return null;
    const parts = [
      counts.sena ? plural(counts.sena, "Sena") : null,
      counts.quina ? plural(counts.quina, "Quina") : null,
      counts.quadra ? plural(counts.quadra, "Quadra") : null,
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  }, [counts]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.35 } }}
    >
      {/* Fundo balada */}
      <motion.div
        className="absolute inset-0 bg-black/90"
        animate={level === 3 && !reduce ? { filter: ["hue-rotate(0deg)", "hue-rotate(360deg)"] } : undefined}
        transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
      >
        <div
          className="absolute inset-0 transition-opacity duration-150"
          style={{
            opacity: pulse ? 1 : 0.45,
            background:
              level === 1
                ? "radial-gradient(circle at 50% 45%, rgb(232 194 90 / 0.35), transparent 60%)"
                : "radial-gradient(circle at 20% 80%, rgb(255 0 170 / 0.35), transparent 45%), radial-gradient(circle at 80% 80%, rgb(0 200 255 / 0.3), transparent 45%), radial-gradient(circle at 50% 40%, rgb(232 194 90 / 0.4), transparent 55%)",
          }}
        />
      </motion.div>

      {/* Barber poles nas laterais */}
      {level >= 2 && (
        <>
          <BarberPole turbo className="absolute left-1 top-[10%] h-[80%] w-3 sm:left-3 sm:w-5" />
          <BarberPole turbo className="absolute right-1 top-[10%] h-[80%] w-3 sm:right-3 sm:w-5" />
        </>
      )}

      {/* Chuva de dinheiro em 3D */}
      <div className="pointer-events-none absolute inset-0 isolate z-0" style={{ perspective: 900 }}>
        {notes.map((n) => (
          <motion.div
            key={n.id}
            className="absolute top-0"
            style={{ left: `${n.left}%`, width: n.width, transformStyle: "preserve-3d" }}
            initial={{ y: "-25vh", rotateX: 0, rotateY: 0, rotateZ: n.spinZ }}
            animate={{ y: "115vh", rotateX: n.spinX, rotateY: n.spinY, rotateZ: n.spinZ * -1 }}
            transition={{ duration: n.duration, delay: n.delay, repeat: Infinity, ease: "linear" }}
          >
            {n.dollar ? (
              <MemeImage src={memes.dolar} alt="" className="w-full drop-shadow-lg" fallback={<DollarFallback className="w-full drop-shadow-lg" />} />
            ) : (
              <MemeImage src={memes.nota200} alt="" className="w-full drop-shadow-lg" fallback={<Nota200Fallback className="w-full drop-shadow-lg" />} />
            )}
          </motion.div>
        ))}
      </div>

      {/* Tesouras e máquinas de ouro voando */}
      <div className="pointer-events-none absolute inset-0">
        {flyers.map((f) => (
          <motion.div
            key={f.id}
            className="absolute w-12 sm:w-16"
            style={{ top: `${f.top}%` }}
            initial={{ x: f.reverse ? "110vw" : "-20vw", rotate: 0 }}
            animate={{ x: f.reverse ? "-20vw" : "110vw", rotate: f.reverse ? -720 : 720, y: [0, -60, 0, 40, 0] }}
            transition={{ duration: f.duration, delay: f.delay, repeat: Infinity, ease: "linear" }}
          >
            {f.kind === "scissors" ? <GoldScissors className="w-full" /> : <GoldClipper className="mx-auto w-2/3" />}
          </motion.div>
        ))}
      </div>

      {/* Dançarinas nos cantos */}
      {level >= 2 && (
        <>
          <Dancer side="left" src={memes.danca1} hue={320} pulse={pulse} />
          <Dancer side="right" src={memes.danca2} hue={190} pulse={pulse} />
        </>
      )}

      {/* O magnata patrocinador */}
      <motion.div
        className={`pointer-events-none absolute left-2 top-14 sm:left-8 sm:top-10 ${level === 3 ? "w-32 sm:w-56" : "w-24 sm:w-40"}`}
        initial={{ x: "-160%", rotate: -25 }}
        animate={{ x: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 70, damping: 11, delay: 0.3 }}
      >
        <motion.div animate={{ y: [0, -14, 0], rotate: [-2, 2, -2] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}>
          <div className="relative">
            <MemeImage
              src={memes.vorcaro}
              alt="Vorcaro, patrocinador master da resenha"
              className="aspect-[4/5] w-full rounded-2xl object-cover object-top drop-shadow-[0_10px_30px_rgb(232_194_90/0.5)]"
              fallback={<MagnataFallback className="aspect-[4/5] w-full" />}
              onLoad={() => setPhotoLoaded(true)}
            />
            {photoLoaded && (
              <motion.div
                className="absolute left-[36.4%] top-[30.9%] w-[30%] rotate-[5deg]"
                initial={{ y: -260, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 1.4, duration: 1.1, ease: "easeIn" }}
              >
                <PixelShades className="w-full" />
              </motion.div>
            )}
          </div>
          <AnimatePresence mode="wait">
            <motion.p
              key={quote}
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-2 rounded-xl bg-white px-2 py-1 text-center text-[10px] font-extrabold uppercase leading-tight text-graphite-950 shadow-lg sm:text-xs"
            >
              “{VORCARO_QUOTES[quote]}”
            </motion.p>
          </AnimatePresence>
        </motion.div>
      </motion.div>

      {/* Conteúdo central */}
      <motion.div
        className="relative z-30 flex h-full flex-col items-center justify-center px-6 text-center"
        animate={level === 3 && !reduce ? { x: [0, -5, 5, -3, 3, 0] } : undefined}
        transition={{ duration: 0.45, repeat: Infinity, repeatDelay: 0.6 }}
      >
        {preview && (
          <span className="mb-3 rounded-full border border-gold-400/50 bg-black/60 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-gold-300">
            Prévia da resenha · simulação
          </span>
        )}
        <motion.h2
          className={`font-display leading-none drop-shadow-[0_4px_0_rgb(0_0_0/0.6)] ${level === 3 ? "text-6xl sm:text-8xl" : "text-5xl sm:text-7xl"}`}
          animate={{ scale: pulse ? 1.06 : 1 }}
          transition={{ duration: 0.12 }}
        >
          <span className="gold-text">{title}</span> <span className="whitespace-nowrap">{emoji}</span>
        </motion.h2>
        <p className="mt-3 max-w-xl text-base font-bold text-white drop-shadow sm:text-xl">{subtitle}</p>
        {countsText && <p className="mt-3 text-sm font-semibold text-mega-300 sm:text-base">{countsText}</p>}
        {amount !== null && (
          <div className="mt-5 rounded-2xl border border-gold-400/40 bg-black/70 px-6 py-4 backdrop-blur">
            <p className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Nossa parte nas cotas</p>
            <p className="font-display text-4xl tabular-nums text-gold-300 sm:text-6xl">{brl(shown)}</p>
            {perHead != null && perHead > 0 && <p className="mt-1 text-sm text-zinc-300">{brl(perHead)} por cabeça</p>}
          </div>
        )}
        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onToggleSound} className="btn-ghost">
            {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            {soundOn ? "Silenciar" : "Ativar som"}
          </button>
          <button type="button" onClick={onClose} className="btn-gold">
            <X className="size-4" /> Voltar pra cadeira
          </button>
        </div>
      </motion.div>

      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-20 h-full w-full" />
    </motion.div>
  );
}

function Dancer({ side, src, hue, pulse }: { side: "left" | "right"; src: string; hue: number; pulse: boolean }) {
  const color = `hsl(${hue} 100% 60%)`;
  return (
    <motion.div
      className={`pointer-events-none absolute bottom-2 h-40 w-24 sm:bottom-4 sm:h-72 sm:w-44 ${side === "left" ? "left-4 sm:left-10" : "right-4 sm:right-10"}`}
      initial={{ y: "120%" }}
      animate={{ y: 0, scale: pulse ? 1.07 : 1, rotate: pulse ? (side === "left" ? -3 : 3) : 0 }}
      transition={{ y: { type: "spring", stiffness: 90, damping: 12, delay: 0.6 }, default: { duration: 0.12 } }}
    >
      <MemeImage
        src={src}
        alt="Dançarina da resenha"
        className="h-full w-full rounded-2xl object-cover"
        fallback={<DancerFallback hue={hue} mirror={side === "right"} className="h-full w-full" />}
      />
      <div
        className="absolute inset-0 rounded-2xl transition-shadow duration-150"
        style={{ boxShadow: pulse ? `0 0 30px 6px ${color}, inset 0 0 20px ${color}` : `0 0 12px 2px ${color}` }}
      />
    </motion.div>
  );
}
