const brlFmt = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const intFmt = new Intl.NumberFormat("pt-BR");

export const brl = (value: number) => brlFmt.format(value);
export const brlFromCents = (cents: number) => brlFmt.format(cents / 100);
export const int = (value: number) => intFmt.format(value);

/** "1 Quina" / "84 Quinas" */
export function plural(n: number, singular: string, pluralForm = `${singular}s`): string {
  return `${int(n)} ${n === 1 ? singular : pluralForm}`;
}

/** "2026-11-03" → "03/11/2026" */
export function isoToBr(iso: string | null): string {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

/** Converte "3.139,56" ou "3139.56" em número. */
export function parseMoney(text: string): number {
  const t = text.trim();
  if (!t) return 0;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(normalized.replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

/** 3139.56 → "3.139,56" (para inputs) */
export function moneyInput(value: number): string {
  return value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
