import { useCallback, useSyncExternalStore } from "react";

const STORE_KEY = "lm.labels.v1";

/**
 * The label module is built to be extended on site. A format is data, not
 * code: sizes, which fields print, type sizes and the printer list all live
 * here and are edited from the label settings. Adding a new stock later means
 * adding a format to this list, and nothing on the print path changes.
 */
export type LabelUnit = "mm" | "cm" | "in";

export type LabelField =
  | "name"
  | "nameAr"
  | "dob"
  | "collectedOn"
  | "patientId"
  | "barcode"
  | "slideNo"
  | "testName";

/** Every field a format may switch on, in the order they print. */
export const LABEL_FIELDS: LabelField[] = [
  "name",
  "nameAr",
  "dob",
  "collectedOn",
  "patientId",
  "slideNo",
  "testName",
  "barcode",
];

export type LabelFormat = {
  id: string;
  /** Shown on the picker; editable, so a lab can name its own stock. */
  name: string;
  nameAr: string;
  width: number;
  height: number;
  unit: LabelUnit;
  /** Which fields this stock has room for. */
  fields: LabelField[];
  /** Body type size in points; the name prints one step larger. */
  fontPt: number;
  /** Barcode height as a share of the label height. */
  barcodeRatio: number;
  /** Built-in formats cannot be deleted, only edited. */
  builtIn: boolean;
};

export type LabelConfig = {
  formats: LabelFormat[];
  /**
   * Printers the lab has on the floor. A browser cannot choose a printer for
   * the operator — the system print dialog does that — so this list names the
   * intended target on screen and on the sheet, and the operator picks the
   * matching printer in the dialog.
   */
  printers: string[];
  defaultFormatId: string;
  defaultPrinter: string;
  /** Slide numbering, e.g. PMP...-S1. Editable for labs that number their own way. */
  slidePrefix: string;
};

/**
 * Tube and container are the everyday stocks. The slide format is 5 x 7 as the
 * lab specified; the unit sits beside it and is editable, so if their stock is
 * measured differently the format is corrected on site rather than in code.
 */
export const DEFAULT_CONFIG: LabelConfig = {
  formats: [
    {
      id: "tube",
      name: "Tube",
      nameAr: "أنبوب",
      width: 50,
      height: 25,
      unit: "mm",
      fields: ["name", "patientId", "dob", "collectedOn", "barcode"],
      fontPt: 7,
      barcodeRatio: 0.3,
      builtIn: true,
    },
    {
      id: "container",
      name: "Container",
      nameAr: "حاوية",
      width: 70,
      height: 40,
      unit: "mm",
      fields: [
        "name",
        "nameAr",
        "patientId",
        "dob",
        "collectedOn",
        "testName",
        "barcode",
      ],
      fontPt: 8,
      barcodeRatio: 0.26,
      builtIn: true,
    },
    {
      id: "slide",
      name: "Slide",
      nameAr: "شريحة",
      width: 5,
      height: 7,
      unit: "cm",
      fields: ["name", "patientId", "slideNo", "dob", "collectedOn", "barcode"],
      fontPt: 8,
      barcodeRatio: 0.2,
      builtIn: true,
    },
  ],
  printers: ["Front desk — Zebra", "Sampling room — Zebra", "Office — A4"],
  defaultFormatId: "tube",
  defaultPrinter: "Front desk — Zebra",
  slidePrefix: "S",
};

function read(): LabelConfig {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_CONFIG;
    const parsed = JSON.parse(raw) as Partial<LabelConfig>;
    const formats = Array.isArray(parsed.formats)
      ? parsed.formats.map((format) => ({
          ...format,
          fields: Array.isArray(format.fields) ? format.fields : [],
          fontPt: format.fontPt ?? 8,
          barcodeRatio: format.barcodeRatio ?? 0.26,
          builtIn: format.builtIn ?? false,
        }))
      : DEFAULT_CONFIG.formats;
    return {
      formats: formats.length > 0 ? formats : DEFAULT_CONFIG.formats,
      printers:
        Array.isArray(parsed.printers) && parsed.printers.length > 0
          ? parsed.printers
          : DEFAULT_CONFIG.printers,
      defaultFormatId: parsed.defaultFormatId ?? DEFAULT_CONFIG.defaultFormatId,
      defaultPrinter: parsed.defaultPrinter ?? DEFAULT_CONFIG.defaultPrinter,
      slidePrefix: parsed.slidePrefix ?? DEFAULT_CONFIG.slidePrefix,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}

let config: LabelConfig | null = null;
const listeners = new Set<() => void>();

function snapshot(): LabelConfig {
  if (!config) config = read();
  return config;
}

function publish(next: LabelConfig) {
  config = next;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // Losing the preference is survivable; losing the print job is not.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function formatById(cfg: LabelConfig, id: string): LabelFormat | null {
  return cfg.formats.find((format) => format.id === id) ?? null;
}

/** Millimetres, which is what the print stylesheet works in. */
export function toMm(value: number, unit: LabelUnit): number {
  if (unit === "cm") return value * 10;
  if (unit === "in") return value * 25.4;
  return value;
}

export function formatSize(format: LabelFormat): string {
  return `${format.width} × ${format.height} ${format.unit}`;
}

/** Slide numbers for one run: PMP…-S1, -S2, and so on. */
export function slideNumbers(
  patientId: string,
  prefix: string,
  count: number,
): string[] {
  return Array.from(
    { length: Math.max(0, count) },
    (_, index) => `${patientId}-${prefix}${index + 1}`,
  );
}

export function useLabelConfig() {
  const cfg = useSyncExternalStore(subscribe, snapshot, snapshot);

  const setFormat = useCallback((id: string, patch: Partial<LabelFormat>) => {
    const current = snapshot();
    publish({
      ...current,
      formats: current.formats.map((format) =>
        format.id === id ? { ...format, ...patch } : format,
      ),
    });
  }, []);

  const addFormat = useCallback((format: Omit<LabelFormat, "builtIn">) => {
    const current = snapshot();
    publish({
      ...current,
      formats: [...current.formats, { ...format, builtIn: false }],
    });
  }, []);

  const removeFormat = useCallback((id: string) => {
    const current = snapshot();
    const format = formatById(current, id);
    if (!format || format.builtIn) return;
    publish({
      ...current,
      formats: current.formats.filter((entry) => entry.id !== id),
      defaultFormatId:
        current.defaultFormatId === id
          ? (current.formats.find((entry) => entry.id !== id)?.id ?? "")
          : current.defaultFormatId,
    });
  }, []);

  const setPrinters = useCallback((printers: string[]) => {
    publish({ ...snapshot(), printers });
  }, []);

  const setDefaults = useCallback(
    (
      patch: Partial<
        Pick<LabelConfig, "defaultFormatId" | "defaultPrinter" | "slidePrefix">
      >,
    ) => {
      publish({ ...snapshot(), ...patch });
    },
    [],
  );

  const reset = useCallback(() => publish(DEFAULT_CONFIG), []);

  return {
    config: cfg,
    setFormat,
    addFormat,
    removeFormat,
    setPrinters,
    setDefaults,
    reset,
  };
}
