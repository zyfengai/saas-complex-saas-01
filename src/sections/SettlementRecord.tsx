import { motion } from "framer-motion";
import { useI18n } from "@/i18n";
import { useAuth } from "@/auth/AuthContext";
import { formatAmount } from "@/lib/money";
import { fullName, duoPartnerOf, type Patient } from "@/data/patients";
import {
  isSettleable,
  type SettlementLine,
  type SupplierPayment,
} from "@/data/settlements";
import { IconTrash } from "@/icons";

function stampOf(payment: SupplierPayment, lang: "en" | "ar"): string {
  const when = new Date(payment.at);
  const date = when.toLocaleDateString("en-GB");
  const time = when.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const who = lang === "ar" ? payment.byNameAr : payment.byName;
  return `${who} · PIN ••••·${payment.pinRef} · ${date} ${time}`;
}

/**
 * The expanded view of one test on the settlement ledger: what the performing
 * lab is owed, what has already gone out to them, and who filed each payment.
 */
export function SettlementRecord({
  line,
  allPatients,
  onRecord,
  onRemove,
}: {
  line: SettlementLine;
  allPatients: Patient[];
  onRecord: () => void;
  onRemove: (payment: SupplierPayment) => void;
}) {
  const { t, lang } = useI18n();
  const { can } = useAuth();
  const s = t.settlements;

  const { charge, patient } = line;
  const settleable = isSettleable(charge);
  const partner = duoPartnerOf(allPatients, patient, charge);
  const canSettle = can("suppliers.settle");

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="border-line bg-paper-deep border-t px-5 py-5"
    >
      {charge.duo ? (
        <p className="border-amber bg-amber-wash text-ink mb-5 border-s-2 px-4 py-3 text-[13px]">
          {s.duoBlocked}
          {partner && (
            <span className="text-ink-soft block pt-1">
              {s.duoCovered} {fullName(partner.patient, lang)} ·{" "}
              {partner.patient.id}
            </span>
          )}
        </p>
      ) : !settleable ? (
        <p className="border-line bg-paper text-ink-soft mb-5 border-s-2 px-4 py-3 text-[13px]">
          {s.inHouseNote}
        </p>
      ) : null}

      <div className="flex items-baseline justify-between gap-4">
        <span className="label-caps text-ink-soft">{s.history}</span>
        {settleable && canSettle && line.outstanding > 0 && (
          <button
            type="button"
            onClick={onRecord}
            className="bg-ink text-paper hover:bg-clay px-4 py-2 text-[13px] transition-colors duration-200"
          >
            {s.record}
          </button>
        )}
      </div>

      {line.payments.length === 0 ? (
        <p className="text-ink-faint mt-3 text-[13px]">{s.noPayments}</p>
      ) : (
        <ul className="border-line mt-3 border-t">
          {line.payments.map((payment) => (
            <li
              key={payment.id}
              className="border-line flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b py-3"
            >
              <span className="text-[15px] tabular-nums">
                {formatAmount(payment.amountIqd, "IQD")}
              </span>
              <span className="text-ink-soft text-[13px]">
                {s.methods[payment.method]}
              </span>
              <span className="text-ink-soft text-[13px] tabular-nums">
                {payment.date}
              </span>
              {payment.reference && (
                <span className="text-ink-faint text-[13px]">
                  {payment.reference}
                </span>
              )}
              <span className="text-ink-faint ms-auto text-[12px]">
                {stampOf(payment, lang)}
              </span>
              {canSettle && payment.pinRef !== "SEED" && (
                <button
                  type="button"
                  onClick={() => onRemove(payment)}
                  aria-label={s.remove}
                  className="text-ink-faint hover:text-clay transition-colors duration-200"
                >
                  <IconTrash className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </motion.div>
  );
}
