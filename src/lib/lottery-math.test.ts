import { describe, expect, it } from "vitest";
import {
  binomial,
  coverage,
  evaluateAll,
  evaluatePool,
  parseNumbers,
  prizeCounts,
  prizeStatus,
  simpleBetsIn,
  validateNumbers,
} from "./lottery-math";
import { SEED_POOLS } from "./seed";
import type { Pool } from "./types";

describe("binomial", () => {
  it("calcula combinações básicas", () => {
    expect(binomial(6, 6)).toBe(1);
    expect(binomial(20, 6)).toBe(38760);
    expect(binomial(10, 6)).toBe(210);
    expect(binomial(60, 6)).toBe(50063860);
    expect(binomial(5, 0)).toBe(1);
  });

  it("retorna 0 quando b > a ou b < 0", () => {
    expect(binomial(3, 4)).toBe(0);
    expect(binomial(3, -1)).toBe(0);
    expect(binomial(0, 1)).toBe(0);
  });
});

describe("prizeCounts — jogo de 20 dezenas", () => {
  it("6 acertos: 1 Sena + 84 Quinas + 1.365 Quadras", () => {
    expect(prizeCounts(20, 6)).toEqual({ sena: 1, quina: 84, quadra: 1365 });
  });
  it("5 acertos: 0 Senas + 15 Quinas + 525 Quadras", () => {
    expect(prizeCounts(20, 5)).toEqual({ sena: 0, quina: 15, quadra: 525 });
  });
  it("4 acertos: 0 Senas + 0 Quinas + 120 Quadras", () => {
    expect(prizeCounts(20, 4)).toEqual({ sena: 0, quina: 0, quadra: 120 });
  });
  it("3 acertos ou menos: nada", () => {
    for (const k of [0, 1, 2, 3]) {
      expect(prizeCounts(20, k)).toEqual({ sena: 0, quina: 0, quadra: 0 });
    }
  });
});

describe("prizeCounts — jogo de 10 dezenas", () => {
  it("6 acertos: 1 Sena + 24 Quinas + 90 Quadras", () => {
    expect(prizeCounts(10, 6)).toEqual({ sena: 1, quina: 24, quadra: 90 });
  });
  it("5 acertos: 0 Senas + 5 Quinas + 50 Quadras", () => {
    expect(prizeCounts(10, 5)).toEqual({ sena: 0, quina: 5, quadra: 50 });
  });
  it("4 acertos: 0 Senas + 0 Quinas + 15 Quadras", () => {
    expect(prizeCounts(10, 4)).toEqual({ sena: 0, quina: 0, quadra: 15 });
  });
});

describe("prizeCounts — jogo simples de 6 dezenas", () => {
  it("6 acertos é só 1 Sena (sem quinas/quadras extras)", () => {
    expect(prizeCounts(6, 6)).toEqual({ sena: 1, quina: 0, quadra: 0 });
  });
  it("5 acertos é 1 Quina", () => {
    expect(prizeCounts(6, 5)).toEqual({ sena: 0, quina: 1, quadra: 0 });
  });
});

describe("prizeCounts — consistência", () => {
  it("soma de todas as faixas de acerto bate com C(n,6) jogos simples", () => {
    for (let n = 6; n <= 20; n++) {
      // Para k = 6, cada jogo simples tem entre 0 e 6 acertos; somamos as 7 faixas.
      let total = 0;
      for (let m = 0; m <= 6; m++) total += binomial(6, m) * binomial(n - 6, 6 - m);
      expect(total).toBe(simpleBetsIn(n));
    }
  });
  it("rejeita jogos inválidos", () => {
    expect(() => prizeCounts(5, 0)).toThrow();
    expect(() => prizeCounts(21, 0)).toThrow();
    expect(() => prizeCounts(10, 7)).toThrow();
  });
});

const prizes = { sena: 600_000_000, quina: 50_000, quadra: 1_000 };

describe("evaluatePool — cálculo financeiro", () => {
  const pool: Pool = {
    id: "p",
    name: "Teste",
    kind: "Bolão 20 dezenas",
    betDate: null,
    myShares: 1,
    totalShares: 100,
    shareLabel: null,
    paidCents: 0,
    notes: null,
    sortOrder: 0,
    games: [{ id: "g", label: "Jogo 1", numbers: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] }],
  };

  it("Sena em 20 dezenas: bruto = 1×Sena + 84×Quina + 1365×Quadra; cota = bruto/100", () => {
    const ev = evaluatePool(pool, [1, 2, 3, 4, 5, 6], prizes);
    const gross = 600_000_000 + 84 * 50_000 + 1365 * 1_000;
    expect(ev.gross).toBe(gross);
    expect(ev.ourShare).toBeCloseTo(gross / 100, 6);
  });

  it("Quadra em 20 dezenas: 120 quadras", () => {
    const ev = evaluatePool(pool, [1, 2, 3, 4, 40, 50], prizes);
    expect(ev.counts).toEqual({ sena: 0, quina: 0, quadra: 120 });
    expect(ev.ourShare).toBeCloseTo((120 * 1_000) / 100, 6);
  });
});

describe("evaluateAll — bolões reais do seed", () => {
  it("tem 6 jogos e o status inicial é aguardando", () => {
    const ev = evaluateAll(SEED_POOLS, [], prizes, 10);
    expect(ev.totalGames).toBe(6);
    expect(ev.status).toBe("waiting");
    expect(ev.ourShare).toBe(0);
  });

  it("simula Sena no Bolão 1 e soma todos os jogos", () => {
    const drawn = [2, 4, 6, 10, 15, 17]; // todas no Bolão 1
    const ev = evaluateAll(SEED_POOLS, drawn, prizes, 10);
    expect(ev.status).toBe("sena");
    const b1 = ev.pools[0];
    expect(b1.counts).toEqual({ sena: 1, quina: 84, quadra: 1365 });
    expect(ev.counts.sena).toBe(1);
    expect(ev.perHead).toBeCloseTo(ev.ourShare / 10, 6);
  });

  it("status parcial enquanto o sorteio está em andamento", () => {
    expect(prizeStatus({ sena: 0, quina: 0, quadra: 0 }, 3)).toBe("live");
    expect(prizeStatus({ sena: 0, quina: 0, quadra: 0 }, 6)).toBe("none");
  });
});

describe("coverage", () => {
  it("conta dezenas únicas e repetidas dos bolões do seed", () => {
    const c = coverage(SEED_POOLS);
    expect(c.unique).toBeGreaterThan(40);
    expect(c.unique).toBeLessThanOrEqual(60);
    expect(c.frequency[17]).toBe(3); // Bolão 1, Bolão 2 e Jogo A
    expect(c.frequency[43]).toBe(2); // Jogos A e B
    expect(c.frequency[1]).toBe(1); // só no Jogo B
  });
});

describe("parse/validate", () => {
  it("aceita texto colado com espaços, vírgulas e zeros à esquerda", () => {
    expect(parseNumbers("02 04, 06;10\n15-17")).toEqual([2, 4, 6, 10, 15, 17]);
  });
  it("detecta duplicadas, fora do intervalo e quantidade", () => {
    const v = validateNumbers([1, 1, 61, 5]);
    expect(v.ok).toBe(false);
    expect(v.errors.join(" ")).toMatch(/repetidas/);
    expect(v.errors.join(" ")).toMatch(/Fora do intervalo/);
    expect(v.errors.join(" ")).toMatch(/de 6 a 20/);
  });
  it("ordena e aprova um jogo válido", () => {
    const v = validateNumbers([10, 3, 7, 1, 60, 22]);
    expect(v).toEqual({ ok: true, errors: [], numbers: [1, 3, 7, 10, 22, 60] });
  });
  it("sorteio exige exatamente 6", () => {
    expect(validateNumbers([1, 2, 3], { min: 6, max: 6 }).ok).toBe(false);
  });
});
