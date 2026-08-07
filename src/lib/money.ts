export type Currency = "USD" | "IQD";

/** The lab settles in dinars and books dollar prices at a fixed house rate. */
export const USD_TO_IQD = 1480;

export const CURRENCIES: Currency[] = ["IQD", "USD"];

export function toIqd(value: number, currency: Currency): number {
  return currency === "USD" ? value * USD_TO_IQD : value;
}

export function fromIqd(value: number, currency: Currency): number {
  return currency === "USD" ? value / USD_TO_IQD : value;
}

/**
 * Dinars are quoted whole and dollars to two places, and the numerals stay
 * Latin in both languages so a printed slip reads the same either way.
 */
export function formatAmount(value: number, currency: Currency): string {
  const digits = currency === "USD" ? 2 : 0;
  const body = new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
  return `${body} ${currency}`;
}

/** Same as formatAmount but without the code, for tight table cells. */
export function formatFigure(value: number, currency: Currency): string {
  const digits = currency === "USD" ? 2 : 0;
  return new Intl.NumberFormat("en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

export function parseAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) && value >= 0 ? value : null;
}
