import { describe, expect, it } from "vitest";
import { fetchMegaSena, normalizeResult } from "./caixa";

const caixaShape = {
  numero: 3100,
  dataApuracao: "31/12/2026",
  listaDezenas: ["04", "15", "23", "37", "42", "58"],
  acumulado: false,
  listaRateioPremio: [
    { descricaoFaixa: "6 acertos", faixa: 1, numeroDeGanhadores: 3, valorPremio: 200000000.5 },
    { descricaoFaixa: "5 acertos", faixa: 2, numeroDeGanhadores: 1000, valorPremio: 45000.1 },
    { descricaoFaixa: "4 acertos", faixa: 3, numeroDeGanhadores: 90000, valorPremio: 1100.25 },
  ],
};

const herokuShape = {
  loteria: "megasena",
  concurso: 3100,
  data: "31/12/2026",
  dezenas: ["58", "04", "15", "23", "37", "42"],
  acumulou: false,
  premiacoes: [
    { descricao: "6 acertos", faixa: 1, ganhadores: 3, valorPremio: 200000000.5 },
    { descricao: "5 acertos", faixa: 2, ganhadores: 1000, valorPremio: 45000.1 },
    { descricao: "4 acertos", faixa: 3, ganhadores: 90000, valorPremio: 1100.25 },
  ],
};

describe("normalizeResult", () => {
  it("entende o formato oficial da Caixa", () => {
    const r = normalizeResult(caixaShape, "caixa")!;
    expect(r.contest).toBe(3100);
    expect(r.numbers).toEqual([4, 15, 23, 37, 42, 58]);
    expect(r.prizes).toEqual({ sena: 200000000.5, quina: 45000.1, quadra: 1100.25 });
    expect(r.winners.quina).toBe(1000);
  });

  it("entende o formato do espelho herokuapp e ordena as dezenas", () => {
    const r = normalizeResult(herokuShape, "heroku")!;
    expect(r.numbers).toEqual([4, 15, 23, 37, 42, 58]);
    expect(r.prizes.quadra).toBe(1100.25);
  });

  it("retorna null quando o concurso ainda não foi sorteado", () => {
    expect(normalizeResult({ numero: 3100, listaDezenas: [] }, "caixa")).toBeNull();
  });
});

describe("fetchMegaSena", () => {
  it("cai para o próximo espelho quando a Caixa falha", async () => {
    const calls: string[] = [];
    const fake = (async (url: string) => {
      calls.push(url);
      if (url.includes("caixa.gov.br")) return new Response("busy", { status: 503 });
      return Response.json(caixaShape);
    }) as unknown as typeof fetch;
    const { result, attempts } = await fetchMegaSena(3100, fake);
    expect(result?.source).toBe("api.guidi.dev.br");
    expect(attempts[0]).toMatchObject({ ok: false, error: "HTTP 503" });
    expect(calls).toHaveLength(2);
  });

  it("rejeita resposta de outro concurso", async () => {
    const fake = (async () => Response.json({ ...caixaShape, numero: 3099 })) as unknown as typeof fetch;
    const { result, attempts } = await fetchMegaSena(3100, fake);
    expect(result).toBeNull();
    expect(attempts.every((a) => !a.ok)).toBe(true);
  });
});
