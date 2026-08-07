/**
 * Code 39 barcode geometry.
 *
 * Code 39 rather than Code 128: it is self-checking, needs no checksum, and is
 * what most hospital scanners in the field are already configured for. PMP
 * numbers are upper-case letters and digits, which it encodes directly.
 *
 * Each symbol is nine elements — five bars and four spaces, alternating,
 * starting and ending on a bar — of which exactly three are wide. `n` is one
 * narrow unit, `w` is a wide one.
 */
const SYMBOLS: Record<string, string> = {
  "0": "nnnwwnwnn",
  "1": "wnnwnnnnw",
  "2": "nnwwnnnnw",
  "3": "wnwwnnnnn",
  "4": "nnnwwnnnw",
  "5": "wnnwwnnnn",
  "6": "nnwwwnnnn",
  "7": "nnnwnnwnw",
  "8": "wnnwnnwnn",
  "9": "nnwwnnwnn",
  A: "wnnnnwnnw",
  B: "nnwnnwnnw",
  C: "wnwnnwnnn",
  D: "nnnnwwnnw",
  E: "wnnnwwnnn",
  F: "nnwnwwnnn",
  G: "nnnnnwwnw",
  H: "wnnnnwwnn",
  I: "nnwnnwwnn",
  J: "nnnnwwwnn",
  K: "wnnnnnnww",
  L: "nnwnnnnww",
  M: "wnwnnnnwn",
  N: "nnnnwnnww",
  O: "wnnnwnnwn",
  P: "nnwnwnnwn",
  Q: "nnnnnnwww",
  R: "wnnnnnwwn",
  S: "nnwnnnwwn",
  T: "nnnnwnwwn",
  U: "wwnnnnnnw",
  V: "nwwnnnnnw",
  W: "wwwnnnnnn",
  X: "nwnnwnnnw",
  Y: "wwnnwnnnn",
  Z: "nwwnwnnnn",
  "-": "nwnnnnwnw",
  ".": "wwnnnnwnn",
  " ": "nwwnnnwnn",
  $: "nwnwnwnnn",
  "/": "nwnwnnnwn",
  "+": "nwnnnwnwn",
  "%": "nnnwnwnwn",
  "*": "nwnnwnwnn",
};

/** Wide-to-narrow ratio. 2.5 keeps the symbol readable at label sizes. */
const WIDE = 2.5;
/** A narrow space separates one symbol from the next. */
const GAP = 1;

export type BarcodeBar = {
  /** Left edge, in narrow units from the start of the symbol. */
  x: number;
  width: number;
};

export type Barcode = {
  bars: BarcodeBar[];
  /** Full width in narrow units, for the SVG viewBox. */
  units: number;
  /** What was actually encoded, after cleaning. */
  encoded: string;
  /** True when characters had to be dropped to make the value encodable. */
  adjusted: boolean;
};

/**
 * Cleans a value to what Code 39 can carry: upper case, and anything outside
 * the symbol set replaced with a hyphen rather than dropped, so the printed
 * bars and the printed text never disagree about the length.
 */
export function toCode39(value: string): string {
  return value
    .toUpperCase()
    .split("")
    .map((char) => (char === "*" ? "-" : char in SYMBOLS ? char : "-"))
    .join("");
}

export function encodeCode39(value: string): Barcode {
  const cleaned = toCode39(value);
  const adjusted = cleaned !== value.toUpperCase();
  // Start and stop are both the `*` symbol; it is never part of the data.
  const symbols = ["*", ...cleaned.split(""), "*"];

  const bars: BarcodeBar[] = [];
  let x = 0;

  for (let index = 0; index < symbols.length; index += 1) {
    const pattern = SYMBOLS[symbols[index]];
    if (!pattern) continue;
    for (let slot = 0; slot < pattern.length; slot += 1) {
      const width = pattern[slot] === "w" ? WIDE : 1;
      // Even slots are bars, odd slots are the spaces between them.
      if (slot % 2 === 0) bars.push({ x, width });
      x += width;
    }
    if (index < symbols.length - 1) x += GAP;
  }

  return { bars, units: x, encoded: cleaned, adjusted };
}
