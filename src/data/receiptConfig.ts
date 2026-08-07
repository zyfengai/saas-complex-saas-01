import { useCallback, useSyncExternalStore } from "react";

const STORE_KEY = "lm.receipt.v1";

/** Which script the printed slip is set in. */
export type ReceiptLang = "en" | "ar" | "both";

export type ReceiptMargin = "narrow" | "normal" | "wide";

export type ReceiptConfig = {
  labName: string;
  labNameAr: string;
  addressLine: string;
  addressLineAr: string;
  phone: string;
  licence: string;

  language: ReceiptLang;
  margin: ReceiptMargin;
  /** Plain black on white, which is what a laser printer reproduces best. */
  monochrome: boolean;

  showProvider: boolean;
  showExpectedRelease: boolean;
  showParticulars: boolean;
  showDoctor: boolean;
  showBalance: boolean;
  showSignature: boolean;

  footerNote: string;
  footerNoteAr: string;
};

export const DEFAULT_RECEIPT: ReceiptConfig = {
  labName: "PMP Medical Laboratory",
  labNameAr: "مختبر PMP الطبي",
  addressLine: "Al-Mansour, Baghdad, Iraq",
  addressLineAr: "المنصور، بغداد، العراق",
  phone: "+964 770 000 0000",
  licence: "MOH-LAB-2024-0117",

  language: "both",
  margin: "normal",
  monochrome: true,

  showProvider: false,
  showExpectedRelease: true,
  showParticulars: true,
  showDoctor: true,
  showBalance: true,
  showSignature: true,

  footerNote: "Thank you. Please keep this receipt to collect your results.",
  footerNoteAr: "شكرًا لكم. يرجى الاحتفاظ بهذا الإيصال لاستلام النتائج.",
};

export const MARGIN_MM: Record<ReceiptMargin, number> = {
  narrow: 8,
  normal: 14,
  wide: 20,
};

function read(): ReceiptConfig {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return DEFAULT_RECEIPT;
    const parsed = JSON.parse(raw) as Partial<ReceiptConfig>;
    // Unknown or missing fields fall back to the default so an older saved
    // template never leaves the slip half-configured.
    return { ...DEFAULT_RECEIPT, ...parsed };
  } catch {
    return DEFAULT_RECEIPT;
  }
}

/**
 * The template is edited in the settings panel and read while printing, so it
 * lives in one module-level store rather than in each component's state.
 */
let current: ReceiptConfig | null = null;
const listeners = new Set<() => void>();

function snapshot(): ReceiptConfig {
  if (!current) current = read();
  return current;
}

function publish(next: ReceiptConfig) {
  current = next;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // A full or blocked storage quota must not stop the print run.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReceiptConfig() {
  const config = useSyncExternalStore(subscribe, snapshot, snapshot);

  const patch = useCallback((next: Partial<ReceiptConfig>) => {
    publish({ ...snapshot(), ...next });
  }, []);

  const reset = useCallback(() => publish(DEFAULT_RECEIPT), []);

  return { config, patch, reset };
}
