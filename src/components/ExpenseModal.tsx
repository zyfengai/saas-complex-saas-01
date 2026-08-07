import { useEffect, useState } from "react";
import { Field } from "@/components/Field";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { CURRENCIES, formatAmount, toIqd, type Currency } from "@/lib/money";
import {
  EXPENSE_KINDS,
  type Expense,
  type ExpenseDraft,
  type ExpenseKind,
} from "@/data/expenses";

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Files one running cost: what it was for, how much and when. Dollar entries
 * are converted on the spot, because every report totals in dinars and a rate
 * settled later would quietly restate months that were already read.
 */
export function ExpenseModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  /** Null files a new entry; an expense re-opens it for correction. */
  editing: Expense | null;
  onClose: () => void;
  onSave: (draft: ExpenseDraft) => void;
}) {
  const { t } = useI18n();
  const e = t.expenses;

  const [kind, setKind] = useState<ExpenseKind>("rent");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today());
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("IQD");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setKind(editing?.kind ?? "rent");
    setNote(editing?.note ?? "");
    setDate(editing?.date ?? today());
    setAmount(editing ? String(editing.amount) : "");
    setCurrency(editing?.currency ?? "IQD");
    setError("");
  }, [open, editing]);

  const typed = Number(amount);
  const valid = Number.isFinite(typed) && typed > 0;
  const asIqd = valid ? Math.round(toIqd(typed, currency)) : 0;

  function submit() {
    if (!valid) {
      setError(e.requireAmount);
      return;
    }
    if (!date) {
      setError(e.requireDate);
      return;
    }
    onSave({ kind, note, date, amount: typed, currency });
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? e.editTitle : e.addTitle}
      subtitle={e.subtitle}
      width="lg"
    >
      <div className="min-w-0">
        <span className="label-caps text-ink-soft block">{e.kind}</span>
        <div className="mt-2 flex flex-wrap gap-2">
          {EXPENSE_KINDS.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setKind(code)}
              className={[
                "border px-3.5 py-2 text-[13px] transition-colors duration-200",
                kind === code
                  ? "border-ink bg-ink text-paper"
                  : "border-line hover:border-ink",
              ].join(" ")}
            >
              {e.kinds[code]}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field
          label={e.date}
          type="date"
          value={date}
          onChange={(next) => {
            setDate(next);
            setError("");
          }}
          dir="ltr"
        />

        <div className="min-w-0">
          <span className="label-caps text-ink-soft block">{e.amount}</span>
          <div className="mt-2 flex">
            <input
              dir="ltr"
              inputMode="decimal"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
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
              onChange={(event) => setCurrency(event.target.value as Currency)}
              className="border-line bg-paper-deep -ms-px h-11 border px-2 text-[13px]"
            >
              {CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          </div>
          {error ? (
            <p className="text-clay mt-1.5 text-[12px]">{error}</p>
          ) : currency === "USD" && valid ? (
            <p className="text-ink-faint mt-1.5 text-[12px] tabular-nums">
              {e.converted}: {formatAmount(asIqd, "IQD")}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-5">
        <Field
          label={e.note}
          value={note}
          onChange={setNote}
          placeholder={e.notePlaceholder}
        />
      </div>

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={submit}
          className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {editing ? e.saveChanges : e.save}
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
