import type { Pool, Settings } from "./types";

/** Bolões do Concurso 3100 (Mega da Virada). IDs fixos tornam o seed idempotente. */
export const SEED_POOLS: Pool[] = [
  {
    id: "seed-bolao-1",
    name: "Bolão de 20 Dezenas — Casa da Sorte (Natal/RN)",
    kind: "Bolão 20 dezenas",
    betDate: "2026-11-03",
    myShares: 1,
    totalShares: 100,
    shareLabel: "Cota 86/100",
    paidCents: 313956,
    notes: "Valor da cota: R$ 2.325,60 + Tarifa: R$ 813,96",
    sortOrder: 1,
    games: [
      {
        id: "seed-bolao-1-jogo-1",
        label: "Jogo 1",
        numbers: [2, 4, 6, 10, 15, 17, 19, 21, 23, 28, 30, 32, 37, 39, 44, 46, 48, 51, 53, 55],
      },
    ],
  },
  {
    id: "seed-bolao-2",
    name: "Bolão de 20 Dezenas — Loterias Caixa Online",
    kind: "Bolão 20 dezenas",
    betDate: "2026-11-04",
    myShares: 1,
    totalShares: 100,
    shareLabel: null,
    paidCents: 313956,
    notes: null,
    sortOrder: 2,
    games: [
      {
        id: "seed-bolao-2-jogo-1",
        label: "Jogo 1",
        numbers: [2, 5, 6, 7, 9, 11, 12, 13, 15, 17, 20, 22, 27, 33, 38, 47, 55, 57, 58, 60],
      },
    ],
  },
  {
    id: "seed-bolao-3",
    name: "Bolão Caixa Combinada 10",
    kind: "Bolão Combinada 10 (4 jogos)",
    betDate: "2026-12-30",
    myShares: 1,
    totalShares: 80,
    shareLabel: "Cota 80/80",
    paidCents: 6300,
    notes: null,
    sortOrder: 3,
    games: [
      { id: "seed-bolao-3-jogo-a", label: "Jogo A", numbers: [3, 11, 14, 17, 25, 32, 39, 43, 51, 56] },
      { id: "seed-bolao-3-jogo-b", label: "Jogo B", numbers: [1, 5, 13, 21, 26, 37, 40, 43, 46, 54] },
      { id: "seed-bolao-3-jogo-c", label: "Jogo C", numbers: [4, 9, 16, 20, 31, 33, 49, 53, 57, 60] },
      { id: "seed-bolao-3-jogo-d", label: "Jogo D", numbers: [8, 10, 12, 15, 21, 27, 31, 42, 51, 57] },
    ],
  },
];

export const DEFAULT_SETTINGS: Settings = {
  shopName: "Barbearia dos Futuros Milionários",
  participants: 1,
  contest: 3100,
  // Mega da Virada: 31/12 às 20h (horário de Brasília). Ajustável no /admin.
  drawDateTime: "2026-12-31T20:00:00-03:00",
  estimatedPrizes: { sena: 600_000_000, quina: 50_000, quadra: 1_000 },
  memes: {
    vorcaro: "/memes/vorcaro.png",
    danca1: "/memes/danca-1.gif",
    danca2: "/memes/danca-2.gif",
    nota200: "/memes/nota-200.png",
    dolar: "/memes/dolar.png",
    chaChing: "/sounds/caixa-registradora.mp3",
    sound: "/sounds/celebracao.mp3",
  },
};
