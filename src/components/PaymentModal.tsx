import { useEffect, useState } from "react";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import type { PaymentMethod } from "@/data/order";

const METHODS: PaymentMethod[] = ["cash", "card", "transfer"];

export function PaymentModal({
  open,
  onClose,
  balance,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  balance: number;
  onConfirm: (amount: number, method: PaymentMethod, reference: string) => void;
}) {
  const { t, money } = useI18n();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [reference, setReference] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setAmount(balance ? String(balance) : "");
      setMethod("cash");
      setReference("");
      setError("");
    }
  }, [open, balance]);

  const submit = () => {
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) {
      setError(t.payment.invalid);
      return;
    }
    if (value > balance) {
      setError(t.payment.tooMuch);
      return;
    }
    onConfirm(value, method, reference.trim());
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={t.payment.title}
      subtitle={t.payment.subtitle}
    >
      <div className="border-line bg-paper-deep mb-6 flex items-baseline justify-between rounded-[3px] border px-4 py-3">
        <span className="label-caps text-ink-soft">
          {t.payment.outstanding}
        </span>
        <span className="tnum font-display text-clay text-[22px] leading-none">
          {money(balance)}
        </span>
      </div>

      <div className="space-y-5">
        <div>
          <label
            htmlFor="pay-amount"
            className="label-caps text-ink-soft block"
          >
            {t.payment.amount}
          </label>
          <input
            id="pay-amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.001"
            autoComplete="off"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError("");
            }}
            className="border-line focus:border-ink bg-paper tnum mt-2.5 h-12 w-full border px-3.5 text-[17px] transition-colors duration-150"
          />
        </div>

        <fieldset>
          <legend className="label-caps text-ink-soft">
            {t.payment.method}
          </legend>
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {METHODS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setMethod(option)}
                aria-pressed={method === option}
                className={[
                  "border px-3 py-2.5 text-[14px] transition-colors duration-150",
                  method === option
                    ? "border-ink bg-ink text-paper"
                    : "border-line hover:border-ink/45",
                ].join(" ")}
              >
                {t.payment[option]}
              </button>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="pay-ref" className="label-caps text-ink-soft block">
            {t.payment.reference}
          </label>
          <input
            id="pay-ref"
            type="text"
            autoComplete="off"
            value={reference}
            placeholder={t.payment.referencePlaceholder}
            onChange={(e) => setReference(e.target.value)}
            className="border-line focus:border-ink bg-paper placeholder:text-ink-faint/70 mt-2.5 h-12 w-full border px-3.5 text-[15px] transition-colors duration-150"
          />
        </div>

        {error && <p className="text-clay text-[13px]">{error}</p>}

        <div className="flex gap-3 pt-1">
          <button
            type="button"
            onClick={submit}
            className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
          >
            {t.payment.confirm}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
          >
            {t.payment.cancel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
