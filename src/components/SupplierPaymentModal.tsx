import { useEffect, useState } from "react";
import { Modal } from "@/components/Modal";
import { Field } from "@/components/Field";
import { useI18n } from "@/i18n";
import { fullName, type Patient, type PatientCharge } from "@/data/patients";
import { formatAmount, toIqd, CURRENCIES, type Currency } from "@/lib/money";
import {
  SUPPLIER_METHODS,
  type SupplierPaymentDraft,
  type SupplierPaymentMethod,
} from "@/data/settlements";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Files a payment to the performing lab against one patient and one test, so
 * an unpaid amount can always be traced back to the visit that created it.
 */
export function SupplierPaymentModal({
  open,
  onClose,
  patient,
  charge,
  outstanding,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  charge: PatientCharge | null;
  outstanding: number;
  onSave: (draft: SupplierPaymentDraft) => void;
}) {
  const { t, lang } = useI18n();
  const s = t.settlements;

  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("IQD");
  const [method, setMethod] = useState<SupplierPaymentMethod>("transfer");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !charge) return;
    setDate(today());
    setAmount(outstanding > 0 ? String(outstanding) : "");
    setCurrency("IQD");
    setMethod("transfer");
    setReference("");
    setError("");
  }, [open, charge, outstanding]);

  if (!patient || !charge) return null;

  const typed = Number(amount);
  const typedIqd = Number.isFinite(typed) ? toIqd(typed, currency) : 0;
  const remaining = outstanding - typedIqd;

  function submit() {
    if (!Number.isFinite(typed) || typed <= 0) {
      setError(s.requireAmount);
      return;
    }
    if (typedIqd > outstanding) {
      setError(s.overpay);
      return;
    }
    onSave({ date, amount: typed, currency, method, reference });
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={s.recordTitle} width="lg">
      <div className="border-line bg-paper-deep mb-6 border px-4 py-3.5">
        <p className="text-[15px]">
          {lang === "ar" ? charge.nameAr : charge.name}
          <span className="text-ink-faint"> · {charge.code}</span>
        </p>
        <p className="text-ink-soft mt-1 text-[13px]">
          {fullName(patient, lang)}
          <span className="text-ink-faint"> · {patient.id}</span>
        </p>
        <div className="border-line mt-3 flex flex-wrap gap-x-8 gap-y-1.5 border-t pt-3 text-[13px]">
          <span>
            <span className="text-ink-faint">{s.supplier}: </span>
            {lang === "ar" ? charge.providerAr : charge.provider}
          </span>
          <span>
            <span className="text-ink-faint">{s.due}: </span>
            {formatAmount(charge.labCostIqd, "IQD")}
          </span>
          <span>
            <span className="text-ink-faint">{s.outstanding}: </span>
            <span className={outstanding > 0 ? "text-clay" : "text-moss"}>
              {formatAmount(outstanding, "IQD")}
            </span>
          </span>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          label={s.date}
          type="date"
          value={date}
          onChange={setDate}
          dir="ltr"
        />

        <div className="min-w-0">
          <span className="label-caps text-ink-soft block">{s.amount}</span>
          <div className="mt-2 flex">
            <input
              dir="ltr"
              inputMode="decimal"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                setError("");
              }}
              className={[
                "bg-paper h-11 min-w-0 flex-1 border px-3 text-[15px]",
                error ? "border-clay" : "border-line focus:border-ink",
              ].join(" ")}
            />
            <select
              dir="ltr"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              className="border-line bg-paper-deep -ms-px h-11 border px-2 text-[13px]"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
          {error && <p className="text-clay mt-1.5 text-[12px]">{error}</p>}
        </div>

        <div className="min-w-0">
          <span className="label-caps text-ink-soft block">{s.method}</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUPPLIER_METHODS.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setMethod(code)}
                className={[
                  "border px-3.5 py-2 text-[13px] transition-colors duration-200",
                  method === code
                    ? "border-ink bg-ink text-paper"
                    : "border-line hover:border-ink",
                ].join(" ")}
              >
                {s.methods[code]}
              </button>
            ))}
          </div>
        </div>

        <Field
          label={s.reference}
          value={reference}
          onChange={setReference}
          placeholder={s.referencePlaceholder}
          dir="ltr"
        />
      </div>

      <div className="border-line mt-6 flex items-baseline justify-between border-t pt-4">
        <span className="label-caps text-ink-soft">{s.outstanding}</span>
        <span
          className={`text-[19px] ${remaining > 0 ? "text-clay" : "text-moss"}`}
        >
          {formatAmount(Math.max(0, remaining), "IQD")}
        </span>
      </div>

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={submit}
          className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {s.save}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.common.cancel}
        </button>
      </div>
    </Modal>
  );
}
