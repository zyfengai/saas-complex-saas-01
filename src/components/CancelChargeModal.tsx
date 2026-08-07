import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { formatAmount } from "@/lib/money";
import {
  balanceOf,
  chargesTotal,
  netCollected,
  refundCapFor,
  settledOnCharge,
  type CancelDraft,
  type Patient,
  type PatientCharge,
  type RefundMode,
} from "@/data/patients";

type Mode = RefundMode | "none";

/** Common reasons, offered as quick fills; the note stays free text. */
const PRESETS = [
  "withdrew",
  "sample",
  "duplicate",
  "doctor",
  "unavailable",
] as const;

function Row({
  label,
  value,
  tone = "ink",
}: {
  label: string;
  value: string;
  tone?: "ink" | "clay" | "moss" | "soft";
}) {
  const colour =
    tone === "clay"
      ? "text-clay"
      : tone === "moss"
        ? "text-moss"
        : tone === "soft"
          ? "text-ink-soft"
          : "text-ink";
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5">
      <span className="text-ink-soft text-[13px]">{label}</span>
      <span className={`text-[15px] tabular-nums ${colour}`}>{value}</span>
    </div>
  );
}

/**
 * Cancelling a test moves money, so this asks for a reason and settles what
 * happens to anything already collected before it lets the line go.
 */
export function CancelChargeModal({
  open,
  onClose,
  patient,
  charge,
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  charge: PatientCharge | null;
  onConfirm: (draft: Omit<CancelDraft, "by">) => void;
}) {
  const { t, lang } = useI18n();
  const c = t.cancelCharge;

  const [reason, setReason] = useState("");
  const [mode, setMode] = useState<Mode>("none");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");

  const cap = useMemo(
    () => (patient && charge ? refundCapFor(patient, charge) : 0),
    [patient, charge],
  );

  useEffect(() => {
    if (!open) return;
    setReason("");
    setError("");
    // Nothing collected against this test yet means there is nothing to give
    // back, so the form opens on the only honest option.
    setMode(cap > 0 ? "refund" : "none");
    setAmount(cap > 0 ? String(cap) : "0");
  }, [open, cap]);

  if (!patient || !charge) return null;

  const typed = Number(amount);
  const valid = Number.isFinite(typed) && typed >= 0;
  const given = mode === "none" ? 0 : valid ? Math.round(typed) : 0;
  const already = settledOnCharge(patient, charge.id);

  // What the record looks like once this goes through.
  const nextCharges = chargesTotal(patient) - charge.amountIqd;
  const nextHeld = netCollected(patient) - (mode === "refund" ? given : 0);
  const nextBalance = nextCharges - nextHeld;

  function submit() {
    if (!reason.trim()) {
      setError(c.reasonRequired);
      return;
    }
    if (mode !== "none") {
      if (!valid || given <= 0) {
        setError(c.amountRequired);
        return;
      }
      if (given > cap) {
        setError(c.overCap);
        return;
      }
    }
    onConfirm({ reason: reason.trim(), mode, amountIqd: given });
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={c.title} width="lg">
      <div className="border-line bg-paper-deep mb-6 border px-4 py-3.5">
        <p className="text-[15px]">
          {lang === "ar" ? charge.nameAr : charge.name}
          <span className="text-ink-faint"> · {charge.code}</span>
        </p>
        <p className="text-ink-soft mt-1 text-[13px] tabular-nums">
          {formatAmount(charge.amountIqd, "IQD")} · {charge.addedOn}
        </p>
      </div>

      <p className="border-line bg-paper text-ink-soft mb-6 border-s-2 px-4 py-3 text-[13px]">
        {c.body}
      </p>

      <div>
        <label className="label-caps text-ink-soft block">
          {c.reason}
          <span className="text-clay"> *</span>
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          {PRESETS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setReason(c.presets[key]);
                setError("");
              }}
              className="border-line hover:border-ink border px-3 py-1.5 text-[12.5px] transition-colors duration-200"
            >
              {c.presets[key]}
            </button>
          ))}
        </div>
        <textarea
          rows={2}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setError("");
          }}
          placeholder={c.reasonPlaceholder}
          className={[
            "bg-paper mt-2 w-full border px-3 py-2.5 text-[15px]",
            error === c.reasonRequired
              ? "border-clay"
              : "border-line focus:border-ink",
          ].join(" ")}
        />
      </div>

      <div className="border-line mt-6 border-t pt-5">
        <span className="label-caps text-ink-soft block">{c.money}</span>

        <div className="mt-3 flex flex-wrap gap-2">
          {(["none", "refund", "credit"] as Mode[]).map((key) => {
            const blocked = key !== "none" && cap === 0;
            return (
              <button
                key={key}
                type="button"
                disabled={blocked}
                onClick={() => {
                  setMode(key);
                  setError("");
                  if (key !== "none" && !valid) setAmount(String(cap));
                }}
                className={[
                  "border px-3.5 py-2.5 text-[13px] transition-colors duration-200",
                  mode === key
                    ? "border-ink bg-ink text-paper"
                    : blocked
                      ? "border-line text-ink-faint cursor-not-allowed"
                      : "border-line hover:border-ink",
                ].join(" ")}
              >
                {key === "none"
                  ? c.modeNone
                  : key === "refund"
                    ? c.modeRefund
                    : c.modeCredit}
              </button>
            );
          })}
        </div>

        <p className="text-ink-faint mt-2 text-[12.5px]">
          {mode === "none"
            ? c.noneNote
            : mode === "refund"
              ? c.refundNote
              : c.creditNote}
        </p>

        {mode !== "none" && (
          <div className="mt-4">
            <label className="label-caps text-ink-soft block">{c.amount}</label>
            <div className="mt-2 flex gap-2">
              <input
                dir="ltr"
                inputMode="numeric"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setError("");
                }}
                className={[
                  "bg-paper h-11 min-w-0 flex-1 border px-3 text-[15px] tabular-nums",
                  error && error !== c.reasonRequired
                    ? "border-clay"
                    : "border-line focus:border-ink",
                ].join(" ")}
              />
              <button
                type="button"
                onClick={() => {
                  setAmount(String(cap));
                  setError("");
                }}
                className="border-line hover:border-ink border px-3.5 text-[13px] transition-colors duration-200"
              >
                {c.full}
              </button>
            </div>
            <p className="text-ink-faint mt-1.5 text-[12.5px] tabular-nums">
              {c.cap}: {formatAmount(cap, "IQD")}
              {already > 0 && ` · ${c.already} ${formatAmount(already, "IQD")}`}
            </p>
          </div>
        )}

        {error && <p className="text-clay mt-2 text-[12.5px]">{error}</p>}
      </div>

      <div className="border-line bg-paper-deep mt-6 border px-4 py-3">
        <p className="label-caps text-ink-soft mb-1">{c.after}</p>
        <Row
          label={c.afterCharges}
          value={formatAmount(nextCharges, "IQD")}
          tone="soft"
        />
        <Row
          label={c.afterHeld}
          value={formatAmount(nextHeld, "IQD")}
          tone="soft"
        />
        <Row
          label={nextBalance < 0 ? c.afterCredit : c.afterBalance}
          value={formatAmount(Math.abs(nextBalance), "IQD")}
          tone={nextBalance > 0 ? "clay" : nextBalance < 0 ? "moss" : "ink"}
        />
        <p className="text-ink-faint mt-1.5 text-[12px]">
          {balanceOf(patient) === nextBalance ? c.afterSame : c.afterNote}
        </p>
      </div>

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={submit}
          className="bg-clay text-paper hover:bg-ink flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {c.confirm}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {c.keep}
        </button>
      </div>
    </Modal>
  );
}
