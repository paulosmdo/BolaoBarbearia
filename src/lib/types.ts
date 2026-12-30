export interface Game {
  id: string;
  label: string;
  numbers: number[];
}

export interface Pool {
  id: string;
  name: string;
  kind: string;
  /** Data da aposta em ISO (YYYY-MM-DD) */
  betDate: string | null;
  myShares: number;
  totalShares: number;
  /** Identificação da cota impressa no recibo (ex: "Cota 86/100") */
  shareLabel: string | null;
  /** Valor pago em centavos */
  paidCents: number;
  notes: string | null;
  sortOrder: number;
  games: Game[];
}

export interface PrizeValues {
  sena: number;
  quina: number;
  quadra: number;
}

export interface DrawResult {
  contest: number;
  /** 0 a 6 dezenas: menos de 6 = sorteio em andamento (acompanhando ao vivo) */
  numbers: number[];
  /** Valores pagos por ganhador (R$). 0 = ainda não informado / sem ganhador */
  prizes: PrizeValues;
  drawDate: string | null;
  source: string | null;
  updatedAt: string;
}

export interface MemeAssets {
  vorcaro: string;
  danca1: string;
  danca2: string;
  nota200: string;
  dolar: string;
  /** Efeito curto de caixa registradora */
  chaChing: string;
  /** Música em loop da festa */
  sound: string;
}

export interface Settings {
  shopName: string;
  participants: number;
  contest: number;
  /** Data/hora do sorteio em ISO com fuso (para a contagem regressiva) */
  drawDateTime: string;
  /** Valores estimados usados enquanto o rateio oficial não sai (e no simulador) */
  estimatedPrizes: PrizeValues;
  memes: MemeAssets;
}

export interface AppState {
  pools: Pool[];
  result: DrawResult | null;
  settings: Settings;
}
