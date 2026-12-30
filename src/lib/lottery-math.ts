/**
 * Matemática da Mega-Sena para cartelas com mais de 6 dezenas (desdobramento oficial).
 *
 * Um volante com n dezenas equivale a C(n, 6) jogos simples. Se k das dezenas marcadas
 * saírem no sorteio, a quantidade de prêmios da faixa m (6 = Sena, 5 = Quina, 4 = Quadra) é:
 *
 *   QtdPrêmios(n, k, m) = C(k, m) × C(n − k, 6 − m)
 *
 * Todas as funções deste arquivo são puras (sem I/O) para facilitar os testes.
 */
import type { Pool, PrizeValues } from "./types";

export const BALL_MIN = 1;
export const BALL_MAX = 60;
export const DRAW_SIZE = 6;
export const MIN_GAME_NUMBERS = 6;
export const MAX_GAME_NUMBERS = 20;

export interface PrizeCounts {
  sena: number;
  quina: number;
  quadra: number;
}

export type PrizeStatus = "waiting" | "live" | "none" | "quadra" | "quina" | "sena";

/** Coeficiente binomial C(a, b). Retorna 0 quando b < 0 ou b > a. */
export function binomial(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    throw new Error(`binomial exige inteiros (recebeu ${a}, ${b})`);
  }
  if (b < 0 || a < 0 || b > a) return 0;
  const k = Math.min(b, a - b);
  let result = 1;
  for (let i = 1; i <= k; i++) {
    // Multiplica antes de dividir: o resultado parcial é sempre inteiro.
    result = (result * (a - k + i)) / i;
  }
  return Math.round(result);
}

/** Quantidade de prêmios de uma faixa: C(k, m) × C(n − k, 6 − m). */
export function prizesForTier(n: number, k: number, m: number): number {
  return binomial(k, m) * binomial(n - k, DRAW_SIZE - m);
}

/** Senas, Quinas e Quadras de um volante com n dezenas e k acertos. */
export function prizeCounts(n: number, k: number): PrizeCounts {
  if (n < MIN_GAME_NUMBERS || n > MAX_GAME_NUMBERS) {
    throw new Error(`Um jogo precisa ter entre ${MIN_GAME_NUMBERS} e ${MAX_GAME_NUMBERS} dezenas (recebeu ${n})`);
  }
  if (k < 0 || k > Math.min(n, DRAW_SIZE)) {
    throw new Error(`Acertos inválidos: ${k} (máximo ${Math.min(n, DRAW_SIZE)})`);
  }
  return {
    sena: prizesForTier(n, k, 6),
    quina: prizesForTier(n, k, 5),
    quadra: prizesForTier(n, k, 4),
  };
}

/** Quantos jogos simples de 6 dezenas um volante de n dezenas contém. */
export function simpleBetsIn(n: number): number {
  return binomial(n, DRAW_SIZE);
}

export function addCounts(a: PrizeCounts, b: PrizeCounts): PrizeCounts {
  return { sena: a.sena + b.sena, quina: a.quina + b.quina, quadra: a.quadra + b.quadra };
}

export const ZERO_COUNTS: PrizeCounts = { sena: 0, quina: 0, quadra: 0 };

export function grossPrize(counts: PrizeCounts, prizes: PrizeValues): number {
  return counts.sena * prizes.sena + counts.quina * prizes.quina + counts.quadra * prizes.quadra;
}

export function hitNumbers(numbers: number[], drawn: number[]): number[] {
  const drawnSet = new Set(drawn);
  return numbers.filter((n) => drawnSet.has(n));
}

export interface GameEvaluation {
  gameId: string;
  label: string;
  size: number;
  hits: number[];
  counts: PrizeCounts;
  gross: number;
}

export function evaluateGame(
  game: { id: string; label: string; numbers: number[] },
  drawn: number[],
  prizes: PrizeValues,
): GameEvaluation {
  const hits = hitNumbers(game.numbers, drawn);
  const counts = prizeCounts(game.numbers.length, hits.length);
  return {
    gameId: game.id,
    label: game.label,
    size: game.numbers.length,
    hits,
    counts,
    gross: grossPrize(counts, prizes),
  };
}

export interface PoolEvaluation {
  poolId: string;
  games: GameEvaluation[];
  counts: PrizeCounts;
  gross: number;
  /** Prêmio bruto × (minhasCotas / totalCotas) */
  ourShare: number;
}

export function shareFraction(myShares: number, totalShares: number): number {
  if (totalShares <= 0) return 0;
  return myShares / totalShares;
}

export function evaluatePool(pool: Pool, drawn: number[], prizes: PrizeValues): PoolEvaluation {
  const games = pool.games.map((g) => evaluateGame(g, drawn, prizes));
  const counts = games.reduce((acc, g) => addCounts(acc, g.counts), ZERO_COUNTS);
  const gross = games.reduce((acc, g) => acc + g.gross, 0);
  return {
    poolId: pool.id,
    games,
    counts,
    gross,
    ourShare: gross * shareFraction(pool.myShares, pool.totalShares),
  };
}

export interface OverallEvaluation {
  pools: PoolEvaluation[];
  counts: PrizeCounts;
  totalGames: number;
  totalHits: number;
  bestHits: number;
  gross: number;
  ourShare: number;
  perHead: number | null;
  status: PrizeStatus;
  drawnCount: number;
}

export function prizeStatus(counts: PrizeCounts, drawnCount: number): PrizeStatus {
  if (drawnCount === 0) return "waiting";
  if (counts.sena > 0) return "sena";
  if (counts.quina > 0) return "quina";
  if (counts.quadra > 0) return "quadra";
  if (drawnCount < DRAW_SIZE) return "live";
  return "none";
}

export function evaluateAll(
  pools: Pool[],
  drawn: number[],
  prizes: PrizeValues,
  participants = 0,
): OverallEvaluation {
  const poolEvals = pools.map((p) => evaluatePool(p, drawn, prizes));
  const allGames = poolEvals.flatMap((p) => p.games);
  const counts = poolEvals.reduce((acc, p) => addCounts(acc, p.counts), ZERO_COUNTS);
  const ourShare = poolEvals.reduce((acc, p) => acc + p.ourShare, 0);
  return {
    pools: poolEvals,
    counts,
    totalGames: allGames.length,
    totalHits: allGames.reduce((acc, g) => acc + g.hits.length, 0),
    bestHits: allGames.reduce((acc, g) => Math.max(acc, g.hits.length), 0),
    gross: poolEvals.reduce((acc, p) => acc + p.gross, 0),
    ourShare,
    perHead: participants > 0 ? ourShare / participants : null,
    status: prizeStatus(counts, drawn.length),
    drawnCount: drawn.length,
  };
}

/** Quantas vezes cada dezena (1..60) aparece somando todos os jogos. */
export function coverage(pools: Pool[]): { frequency: number[]; unique: number; max: number } {
  const frequency = new Array<number>(BALL_MAX + 1).fill(0);
  for (const pool of pools) {
    for (const game of pool.games) {
      for (const n of game.numbers) {
        if (n >= BALL_MIN && n <= BALL_MAX) frequency[n]++;
      }
    }
  }
  const counted = frequency.slice(BALL_MIN);
  return {
    frequency,
    unique: counted.filter((c) => c > 0).length,
    max: Math.max(0, ...counted),
  };
}

/** Extrai números de um texto colado: "02 04, 06;10" → [2, 4, 6, 10] */
export function parseNumbers(text: string): number[] {
  return text
    .split(/[^0-9]+/)
    .filter(Boolean)
    .map((s) => Number.parseInt(s, 10));
}

export interface NumberValidation {
  ok: boolean;
  errors: string[];
  numbers: number[];
}

/** Valida dezenas de um jogo (ou do sorteio, com min = max = 6). Retorna ordenado. */
export function validateNumbers(
  input: number[],
  { min = MIN_GAME_NUMBERS, max = MAX_GAME_NUMBERS }: { min?: number; max?: number } = {},
): NumberValidation {
  const errors: string[] = [];
  const outOfRange = input.filter((n) => !Number.isInteger(n) || n < BALL_MIN || n > BALL_MAX);
  if (outOfRange.length) {
    errors.push(`Fora do intervalo 01–60: ${outOfRange.join(", ")}`);
  }
  const seen = new Set<number>();
  const dupes = new Set<number>();
  for (const n of input) {
    if (seen.has(n)) dupes.add(n);
    seen.add(n);
  }
  if (dupes.size) {
    errors.push(`Dezenas repetidas: ${[...dupes].map(pad2).join(", ")}`);
  }
  const uniqueValid = [...seen].filter((n) => Number.isInteger(n) && n >= BALL_MIN && n <= BALL_MAX);
  if (uniqueValid.length < min || uniqueValid.length > max) {
    errors.push(
      min === max
        ? `Informe exatamente ${min} dezenas (tem ${uniqueValid.length})`
        : `Informe de ${min} a ${max} dezenas (tem ${uniqueValid.length})`,
    );
  }
  return { ok: errors.length === 0, errors, numbers: uniqueValid.sort((a, b) => a - b) };
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
