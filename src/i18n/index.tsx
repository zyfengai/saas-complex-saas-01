import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { dictionaries, type Dict, type Lang } from "./dict";

const STORAGE_KEY = "lm.lang";

type I18nValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  t: Dict;
  setLang: (lang: Lang) => void;
  /** Formats a money amount with three decimals, matching the lab's ledger convention. */
  money: (value: number) => string;
  /** Formats an integer count in the active locale. */
  num: (value: number) => string;
  date: (iso: string) => string;
  time: (iso: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

function readInitialLang(): Lang {
  if (typeof window === "undefined") return "en";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  return stored === "ar" || stored === "en" ? stored : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readInitialLang);
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dir;
    window.localStorage.setItem(STORAGE_KEY, lang);
  }, [lang, dir]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);

  const value = useMemo<I18nValue>(() => {
    // Latin numerals are used in both languages so figures read the same on
    // every slip the lab prints.
    const locale = lang === "ar" ? "ar-u-nu-latn" : "en-GB";
    const moneyFormat = new Intl.NumberFormat("en-GB", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    });
    const numFormat = new Intl.NumberFormat("en-GB");
    const dateFormat = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const timeFormat = new Intl.DateTimeFormat(locale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });

    // A bare YYYY-MM-DD would be read as UTC midnight and can slip a day in
    // western time zones, so it is anchored to local midnight first.
    const toDate = (iso: string) =>
      new Date(/^\d{4}-\d{2}-\d{2}$/.test(iso) ? `${iso}T00:00:00` : iso);

    return {
      lang,
      dir,
      t: dictionaries[lang],
      setLang,
      money: (v) => moneyFormat.format(v),
      num: (v) => numFormat.format(v),
      date: (iso) => dateFormat.format(toDate(iso)),
      time: (iso) => timeFormat.format(toDate(iso)),
    };
  }, [lang, dir, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

export type { Lang };
