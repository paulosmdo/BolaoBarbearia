/**
 * Busca o resultado da Mega-Sena na API oficial da Caixa, com fallback para espelhos públicos.
 * Roda só no servidor (evita CORS). A normalização aceita os dois formatos conhecidos.
 */
import type { PrizeValues } from "./types";

export interface FetchedResult {
  contest: number;
  numbers: number[];
  prizes: PrizeValues;
  winners: { sena: number; quina: number; quadra: number };
  drawDate: string | null;
  accumulated: boolean;
  source: string;
}

export interface SourceAttempt {
  source: string;
  url: string;
  ok: boolean;
  error?: string;
}

interface Source {
  name: string;
  url: (contest: number | null) => string;
}

export const SOURCES: Source[] = [
  {
    name: "Caixa (oficial)",
    url: (c) => `https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena/${c ?? ""}`,
  },
  {
    name: "api.guidi.dev.br",
    url: (c) => `https://api.guidi.dev.br/loteria/megasena/${c ?? "ultimo"}`,
  },
  {
    name: "loteriascaixa-api (herokuapp)",
    url: (c) => `https://loteriascaixa-api.herokuapp.com/api/megasena/${c ?? "latest"}`,
  },
];

type Json = Record<string, unknown>;

const toNumber = (v: unknown): number => {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    // Aceita "1.234,56" e "1234.56"
    const s = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v;
    const n = Number(s.replace(/[^\d.-]/g, ""));
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
};

function tierFrom(entry: Json): 6 | 5 | 4 | null {
  const desc = String(entry.descricaoFaixa ?? entry.descricao ?? entry.faixaDescricao ?? "");
  const m = desc.match(/([456])\s*acerto/i) ?? desc.match(/(sena|quina|quadra)/i);
  if (m) {
    const t = m[1].toLowerCase();
    if (t === "6" || t === "sena") return 6;
    if (t === "5" || t === "quina") return 5;
    if (t === "4" || t === "quadra") return 4;
  }
  const faixa = Number(entry.faixa);
  if (faixa === 1) return 6;
  if (faixa === 2) return 5;
  if (faixa === 3) return 4;
  return null;
}

/** Converte a resposta de qualquer uma das APIs para o nosso formato. Retorna null se não houver dezenas. */
export function normalizeResult(json: unknown, source: string): FetchedResult | null {
  if (!json || typeof json !== "object") return null;
  const j = json as Json;
  const rawNumbers = (j.listaDezenas ?? j.dezenas ?? j.dezenasSorteadasOrdemSorteio ?? []) as unknown[];
  const numbers = rawNumbers.map((n) => Number.parseInt(String(n), 10)).filter((n) => n >= 1 && n <= 60);
  if (numbers.length !== 6) return null;

  const contest = Number(j.numero ?? j.concurso);
  const tiers = (j.listaRateioPremio ?? j.premiacoes ?? []) as Json[];
  const prizes: PrizeValues = { sena: 0, quina: 0, quadra: 0 };
  const winners = { sena: 0, quina: 0, quadra: 0 };
  for (const t of tiers) {
    const tier = tierFrom(t);
    if (!tier) continue;
    const key = tier === 6 ? "sena" : tier === 5 ? "quina" : "quadra";
    prizes[key] = toNumber(t.valorPremio ?? t.premio ?? t.valor);
    winners[key] = toNumber(t.numeroDeGanhadores ?? t.ganhadores ?? t.quantidadeGanhadores);
  }

  return {
    contest: Number.isFinite(contest) ? contest : 0,
    numbers: [...numbers].sort((a, b) => a - b),
    prizes,
    winners,
    drawDate: (j.dataApuracao ?? j.data ?? null) as string | null,
    accumulated: Boolean(j.acumulado ?? j.acumulou ?? false),
    source,
  };
}

export async function fetchMegaSena(
  contest: number | null,
  fetchImpl: typeof fetch = fetch,
): Promise<{ result: FetchedResult | null; attempts: SourceAttempt[] }> {
  const attempts: SourceAttempt[] = [];
  for (const src of SOURCES) {
    const url = src.url(contest);
    try {
      const res = await fetchImpl(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "Mozilla/5.0 (compatible; BolaoBarbearia/1.0)",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = normalizeResult(await res.json(), src.name);
      if (!result) throw new Error("Resposta sem as 6 dezenas (concurso ainda não sorteado?)");
      if (contest && result.contest && result.contest !== contest) {
        throw new Error(`Retornou o concurso ${result.contest} em vez do ${contest}`);
      }
      attempts.push({ source: src.name, url, ok: true });
      return { result, attempts };
    } catch (err) {
      attempts.push({ source: src.name, url, ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  }
  return { result: null, attempts };
}
