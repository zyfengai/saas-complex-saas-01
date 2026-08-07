import { useI18n } from "@/i18n";
import type { Lang } from "@/i18n/dict";

const OPTIONS: { code: Lang; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "ar", label: "ع" },
];

export function LanguageToggle() {
  const { lang, setLang, t } = useI18n();

  return (
    <div
      className="flex items-center gap-2"
      role="group"
      aria-label={t.topbar.language}
      dir="ltr"
    >
      {OPTIONS.map((option, index) => (
        <span key={option.code} className="flex items-center gap-2">
          {index > 0 && (
            <span className="bg-line h-3.5 w-px" aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => setLang(option.code)}
            aria-pressed={lang === option.code}
            className={[
              "label-caps flex min-h-11 min-w-8 items-center justify-center px-1 transition-colors duration-150",
              lang === option.code
                ? "text-ink"
                : "text-ink-faint hover:text-ink-soft",
            ].join(" ")}
          >
            {option.label}
          </button>
        </span>
      ))}
    </div>
  );
}
