import { useI18n } from "@/i18n";

export function Wordmark({ compact = false }: { compact?: boolean }) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3">
      <span
        className="font-display text-[30px] leading-none font-semibold tracking-[-0.04em] select-none"
        aria-hidden="true"
      >
        LM
      </span>
      {!compact && (
        <span className="label-caps text-ink-soft border-line hidden border-s ps-3 leading-[1.5] sm:block">
          <span className="block">{t.brandLine1}</span>
          <span className="block">{t.brandLine2}</span>
        </span>
      )}
      <span className="sr-only">
        {t.brandLine1} {t.brandLine2}
      </span>
    </div>
  );
}
