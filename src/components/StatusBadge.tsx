import { useI18n } from "@/i18n";
import type { ResultStatus } from "@/data/results";

/**
 * Grey for waiting, blue for work in hand, green for signed off, yellow for
 * handed over. Money owed is never in this palette — a balance is always red.
 */
const TONE: Record<ResultStatus, string> = {
  pending: "border-line bg-paper-sunk text-ink-soft",
  in_progress: "border-sky/35 bg-sky-wash text-sky",
  completed: "border-moss/35 bg-moss-wash text-moss",
  delivered: "border-amber/40 bg-amber-wash text-amber",
};

const DOT: Record<ResultStatus, string> = {
  pending: "bg-ink-faint",
  in_progress: "bg-sky",
  completed: "bg-moss",
  delivered: "bg-amber",
};

export function StatusBadge({
  status,
  size = "md",
}: {
  status: ResultStatus;
  size?: "sm" | "md";
}) {
  const { t } = useI18n();
  return (
    <span
      className={[
        "label-caps inline-flex items-center gap-1.5 rounded-[3px] border whitespace-nowrap",
        size === "sm" ? "px-1.5 py-0.5 text-[10px]" : "px-2 py-1 text-[11px]",
        TONE[status],
      ].join(" ")}
    >
      <span
        aria-hidden="true"
        className={["h-1.5 w-1.5 rounded-full", DOT[status]].join(" ")}
      />
      {t.results.status[status]}
    </span>
  );
}
