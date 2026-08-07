import { useIdleRemaining } from "@/auth/IdleContext";
import { formatCountdown } from "@/auth/useIdleTimer";
import { useI18n } from "@/i18n";
import { IconLock } from "@/icons";

export function SessionCountdown() {
  const { t } = useI18n();
  const remaining = useIdleRemaining();
  const urgent = remaining <= 30_000;

  return (
    <div
      className={[
        "flex items-center gap-2 transition-colors duration-300",
        urgent ? "text-clay" : "text-ink",
      ].join(" ")}
      title={t.topbar.sessionTimeout}
    >
      <IconLock width={17} height={17} />
      <span className="tnum text-[15px]" dir="ltr">
        {formatCountdown(remaining)}
      </span>
      <span className="sr-only">{t.topbar.sessionTimeout}</span>
    </div>
  );
}
