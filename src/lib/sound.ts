/**
 * Efeitos sonoros sintetizados com Web Audio API (nenhum arquivo obrigatório).
 * Se existir /public/sounds/celebracao.mp3 (ou URL configurada no admin), ele toca no lugar do batidão.
 */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx ??= new Ctor();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Chamar dentro de um clique para liberar o áudio no celular. */
export function unlockAudio() {
  audio();
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = "triangle", gain = 0.2) {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, a.currentTime + start);
  g.gain.setValueAtTime(0.0001, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, a.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  osc.connect(g).connect(a.destination);
  osc.start(a.currentTime + start);
  osc.stop(a.currentTime + start + dur + 0.05);
}

function noise(start: number, dur: number, gain = 0.15, highpass = 6000) {
  const a = audio();
  if (!a) return;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buffer = a.createBuffer(1, len, a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource();
  src.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value = highpass;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(a.currentTime + start);
}

function kick(start: number, gain = 0.6) {
  const a = audio();
  if (!a) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  const t = a.currentTime + start;
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + 0.3);
}

/** Caixa registradora: "cha-ching!" */
export function chaChing() {
  noise(0, 0.08, 0.25, 3000);
  tone(2093, 0.06, 0.25, "square", 0.08);
  tone(2637, 0.12, 0.5, "triangle", 0.18);
  tone(3136, 0.12, 0.6, "sine", 0.12);
}

/** Fanfarra ascendente; quanto maior o nível, mais longa. */
export function fanfare(level: 1 | 2 | 3) {
  const notes = [523, 659, 784, 1047, 1319, 1568];
  const count = level === 3 ? 6 : level === 2 ? 5 : 4;
  notes.slice(0, count).forEach((f, i) => {
    tone(f, i * 0.11, 0.22, "sawtooth", 0.06);
    tone(f / 2, i * 0.11, 0.22, "square", 0.04);
  });
  const end = count * 0.11;
  [1047, 1319, 1568].forEach((f) => tone(f, end, 0.9, "triangle", 0.09));
}

/**
 * Batidão estilo baile (tresillo 3-3-2) em loop. Retorna função para parar.
 * onBeat é chamado a cada colcheia (para sincronizar o visual).
 */
export function startBeat(bpm = 130, onBeat?: (step: number) => void): () => void {
  const a = audio();
  if (!a) return () => {};
  const stepMs = 60000 / bpm / 2; // colcheias
  const kicks = new Set([0, 3, 6, 8, 11, 14]);
  const claps = new Set([4, 12]);
  let step = 0;
  const id = window.setInterval(() => {
    const s = step % 16;
    if (kicks.has(s)) kick(0);
    if (claps.has(s)) noise(0, 0.12, 0.22, 1500);
    if (s % 2 === 1) noise(0, 0.03, 0.05, 8000);
    onBeat?.(s);
    step++;
  }, stepMs);
  return () => window.clearInterval(id);
}

/** Toca um efeito curto uma vez. Retorna false se o arquivo não existir/não tocar. */
export async function playOnce(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const el = new Audio(url);
    el.volume = 0.9;
    await el.play();
    return true;
  } catch {
    return false;
  }
}

/** Tenta tocar o arquivo; se não existir, retorna null para cair no sintetizador. */
export async function playFile(url: string): Promise<HTMLAudioElement | null> {
  if (!url) return null;
  try {
    const el = new Audio(url);
    el.loop = true;
    el.volume = 0.8;
    await el.play();
    return el;
  } catch {
    return null;
  }
}
