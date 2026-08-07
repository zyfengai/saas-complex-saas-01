import { motion } from "framer-motion";
import { useAuth } from "@/auth/AuthContext";
import { useI18n } from "@/i18n";
import { IconArrow, IconCheck } from "@/icons";
import {
  ORDER_STAGES,
  STAGE_PERMISSION,
  type LabOrder,
  type OrderStage,
} from "@/data/order";

export function OrderTimeline({
  order,
  onAdvance,
}: {
  order: LabOrder;
  onAdvance: (stage: OrderStage) => void;
}) {
  const { t, date, time } = useI18n();
  const { can } = useAuth();

  const currentIndex = ORDER_STAGES.indexOf(order.currentStage);
  const nextStage = ORDER_STAGES[currentIndex + 1];
  const canAdvance = nextStage ? can(STAGE_PERMISSION[nextStage]) : false;

  return (
    <section className="py-8 md:py-10 md:pe-10" aria-label={t.nav.orders}>
      <ol className="relative">
        {ORDER_STAGES.map((stage, index) => {
          const stamp = order.stageTimes[stage];
          const done = index < currentIndex;
          const current = index === currentIndex;
          const last = index === ORDER_STAGES.length - 1;

          return (
            <li key={stage} className="relative flex gap-4 pb-8 last:pb-0">
              {!last && (
                <span
                  aria-hidden="true"
                  className={[
                    "absolute top-8 bottom-0 w-px",
                    "start-[15.5px]",
                    done ? "bg-ink/35" : "bg-line",
                  ].join(" ")}
                />
              )}

              <span
                aria-hidden="true"
                className={[
                  "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors duration-300",
                  done
                    ? "border-ink/45 bg-paper text-ink"
                    : current
                      ? "border-clay bg-paper text-clay"
                      : "border-line bg-paper text-transparent",
                ].join(" ")}
              >
                {done ? (
                  <IconCheck width={15} height={15} />
                ) : current ? (
                  <motion.span
                    className="bg-clay h-3 w-3 rounded-full"
                    initial={{ scale: 0.6 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                ) : null}
              </span>

              <div className="min-w-0 pt-0.5">
                <p
                  className={[
                    "text-[17px] leading-snug",
                    current
                      ? "font-semibold"
                      : done
                        ? "text-ink"
                        : "text-ink-faint",
                  ].join(" ")}
                >
                  {t.timeline[stage]}
                </p>
                {stamp && (
                  <p className="text-ink-soft tnum mt-0.5 text-[14px]">
                    {date(stamp)} <span className="ms-2">{time(stamp)}</span>
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {nextStage && (
        <button
          type="button"
          onClick={() => onAdvance(nextStage)}
          disabled={!canAdvance}
          title={!canAdvance ? t.common.notAllowed : undefined}
          className={[
            "mt-4 flex items-center gap-2.5 border px-4 py-2.5 text-[14px] transition-all duration-200",
            canAdvance
              ? "border-ink/25 hover:border-ink hover:bg-ink hover:text-paper"
              : "border-line text-ink-faint cursor-not-allowed",
          ].join(" ")}
        >
          <span>
            {t.timeline.advance} {t.timeline[nextStage]}
          </span>
          <IconArrow width={16} height={16} className="rtl:rotate-180" />
        </button>
      )}
    </section>
  );
}
