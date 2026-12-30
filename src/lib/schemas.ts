import { z } from "zod";
import { BALL_MAX, BALL_MIN, MAX_GAME_NUMBERS, MIN_GAME_NUMBERS } from "./lottery-math";

// Mensagens de validação em português.
z.config(z.locales.pt());

const ball = z.number().int().min(BALL_MIN).max(BALL_MAX);

const uniqueSorted = (arr: number[]) => [...new Set(arr)].sort((a, b) => a - b);

export const gameInputSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1).max(60),
  numbers: z
    .array(ball)
    .refine((a) => new Set(a).size === a.length, "Dezenas repetidas no jogo")
    .refine(
      (a) => a.length >= MIN_GAME_NUMBERS && a.length <= MAX_GAME_NUMBERS,
      `Cada jogo precisa de ${MIN_GAME_NUMBERS} a ${MAX_GAME_NUMBERS} dezenas`,
    )
    .transform(uniqueSorted),
});

export const poolInputSchema = z
  .object({
    name: z.string().trim().min(1, "Informe o nome do bolão").max(120),
    kind: z.string().trim().max(80).default(""),
    betDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
      .nullable()
      .or(z.literal("").transform(() => null))
      .default(null),
    myShares: z.number().int().min(1),
    totalShares: z.number().int().min(1),
    shareLabel: z.string().trim().max(60).nullable().default(null),
    paidCents: z.number().int().min(0),
    notes: z.string().trim().max(300).nullable().default(null),
    sortOrder: z.number().int().default(0),
    games: z.array(gameInputSchema).min(1, "Adicione pelo menos um jogo").max(50),
  })
  .refine((p) => p.myShares <= p.totalShares, {
    message: "Cotas compradas não podem passar do total de cotas",
    path: ["myShares"],
  });

export type PoolInput = z.infer<typeof poolInputSchema>;

const money = z.number().min(0).max(1e12);

export const prizeValuesSchema = z.object({ sena: money, quina: money, quadra: money });

export const resultInputSchema = z.object({
  contest: z.number().int().min(1),
  numbers: z
    .array(ball)
    .max(6)
    .refine((a) => new Set(a).size === a.length, "Dezenas repetidas no resultado"),
  prizes: prizeValuesSchema,
  drawDate: z.string().max(40).nullable().default(null),
  source: z.string().max(200).nullable().default(null),
});

export type ResultInput = z.infer<typeof resultInputSchema>;

const assetUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((s) => s === "" || s.startsWith("/") || /^https?:\/\//i.test(s), "Use um caminho /memes/... ou uma URL http(s)");

export const settingsInputSchema = z.object({
  shopName: z.string().trim().min(1).max(80),
  participants: z.number().int().min(1).max(10000),
  contest: z.number().int().min(1),
  drawDateTime: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Data/hora inválida"),
  estimatedPrizes: prizeValuesSchema,
  memes: z.object({
    vorcaro: assetUrl,
    danca1: assetUrl,
    danca2: assetUrl,
    nota200: assetUrl,
    dolar: assetUrl,
    chaChing: assetUrl,
    sound: assetUrl,
  }),
});

export function zodMessage(err: z.ZodError): string {
  return err.issues.map((i) => (i.path.length ? `${i.path.join(".")}: ${i.message}` : i.message)).join(" · ");
}
