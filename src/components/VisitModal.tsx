import { useEffect, useMemo, useState } from "react";
import { Modal } from "@/components/Modal";
import { useI18n } from "@/i18n";
import { IconClose, IconPlus, IconSearch } from "@/icons";
import {
  CURRENCIES,
  formatAmount,
  formatFigure,
  parseAmount,
  toIqd,
  type Currency,
} from "@/lib/money";
import { findTest, searchCatalog } from "@/data/catalog";
import {
  addDays,
  balanceOf,
  paymentOn,
  toDateKey,
  type PatientPayment,
  type Patient,
  type PaymentMethod,
  type VisitDraft,
  type VisitResult,
} from "@/data/patients";

const METHODS: PaymentMethod[] = ["cash", "card", "transfer"];

type Line = {
  testId: string;
  price: string;
  currency: Currency;
  /** Lab-to-lab price for this line; hidden from roles without the right. */
  labCost: string;
  labCurrency: Currency;
  expectedRelease: string;
};

const INPUT =
  "border-line focus:border-ink bg-paper h-10 w-full border px-2.5 text-[15px] transition-colors duration-150";

function CurrencySelect({
  value,
  onChange,
  label,
}: {
  value: Currency;
  onChange: (next: Currency) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value as Currency)}
      className="border-line focus:border-ink bg-paper h-10 border px-2 text-[14px] transition-colors duration-150"
    >
      {CURRENCIES.map((currency) => (
        <option key={currency} value={currency}>
          {currency}
        </option>
      ))}
    </select>
  );
}

export function VisitModal({
  open,
  onClose,
  patient,
  canCollect,
  canSeeLabPrice,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  patient: Patient | null;
  canCollect: boolean;
  /** Inter-lab prices are shown to the desk that pays the performing labs. */
  canSeeLabPrice: boolean;
  onSubmit: (visit: VisitDraft) => VisitResult;
}) {
  const { t, lang, date } = useI18n();

  const [query, setQuery] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [payDate, setPayDate] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payCurrency, setPayCurrency] = useState<Currency>("IQD");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("cash");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setLines([]);
    setPayDate(toDateKey(new Date()));
    setPayAmount("");
    setPayCurrency("IQD");
    setPayMethod("cash");
    setError("");
  }, [open, patient?.id]);

  const results = useMemo(() => searchCatalog(query), [query]);

  if (!patient) return null;

  const chosen = new Set(lines.map((line) => line.testId));
  const clash: PatientPayment | undefined = payDate
    ? paymentOn(patient, payDate)
    : undefined;

  const outstanding = balanceOf(patient);
  const linesTotal = lines.reduce((sum, line) => {
    const price = parseAmount(line.price);
    return price === null ? sum : sum + toIqd(price, line.currency);
  }, 0);
  const payValue = parseAmount(payAmount);
  const payIqd = payValue === null ? 0 : toIqd(payValue, payCurrency);
  const newBalance = outstanding + linesTotal - payIqd;

  const addTest = (testId: string) => {
    const test = findTest(testId);
    if (!test || chosen.has(testId)) return;
    setLines((prev) => [
      ...prev,
      {
        testId,
        price: String(test.pmpPrice),
        currency: test.currency,
        labCost: String(test.providerPrice),
        labCurrency: test.currency,
        expectedRelease: addDays(toDateKey(new Date()), test.turnaroundDays),
      },
    ]);
    setError("");
  };

  const patchLine = (testId: string, patch: Partial<Line>) => {
    setLines((prev) =>
      prev.map((line) =>
        line.testId === testId ? { ...line, ...patch } : line,
      ),
    );
    setError("");
  };

  const submit = () => {
    if (lines.length === 0 && !payAmount.trim()) {
      setError(t.visit.requireSomething);
      return;
    }
    if (lines.some((line) => parseAmount(line.price) === null)) {
      setError(t.visit.requirePrice);
      return;
    }

    let payment = null as VisitDraft["payment"];
    if (payAmount.trim()) {
      if (payValue === null || payValue <= 0) {
        setError(t.visit.requireAmount);
        return;
      }
      if (payIqd > outstanding + linesTotal) {
        setError(t.visit.tooMuch);
        return;
      }
      if (clash) {
        setError(t.visit.duplicateBody);
        return;
      }
      payment = {
        date: payDate,
        amount: payValue,
        currency: payCurrency,
        method: payMethod,
      };
    }

    const result = onSubmit({
      charges: lines.map((line) => ({
        testId: line.testId,
        price: parseAmount(line.price) ?? 0,
        currency: line.currency,
        labCost: parseAmount(line.labCost) ?? 0,
        labCurrency: line.labCurrency,
        expectedRelease: line.expectedRelease,
      })),
      payment,
    });

    if (!result.ok) {
      setError(t.visit.duplicateBody);
      return;
    }
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      width="xl"
      title={t.visit.title}
      subtitle={t.visit.subtitle}
    >
      <div className="border-line bg-paper-deep mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 rounded-[3px] border px-4 py-3">
        <span className="text-[16px]">
          <span className="tnum text-ink-soft me-3 text-[14px] tracking-[0.1em]">
            {patient.id}
          </span>
          {lang === "ar"
            ? `${patient.given.ar} ${patient.surname.ar}`.trim()
            : `${patient.given.en} ${patient.surname.en}`.trim()}
        </span>
        <span className="label-caps text-ink-soft">
          {t.visit.outstandingBefore}
          <span className="tnum text-clay ms-2 text-[16px] tracking-normal">
            {formatAmount(outstanding, "IQD")}
          </span>
        </span>
      </div>

      <section aria-label={t.visit.catalog}>
        <h3 className="label-caps text-ink border-line border-b pb-3">
          {t.visit.catalog}
        </h3>

        <div className="relative mt-4">
          <span className="text-ink-faint pointer-events-none absolute inset-y-0 start-3.5 flex items-center">
            <IconSearch width={17} height={17} />
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.visit.searchPlaceholder}
            autoComplete="off"
            className="border-line focus:border-ink bg-paper placeholder:text-ink-faint/70 h-11 w-full border ps-11 pe-3 text-[15px] transition-colors duration-150"
          />
        </div>

        <div className="border-line mt-4 max-h-64 overflow-y-auto border-y">
          {results.length === 0 ? (
            <p className="text-ink-faint px-1 py-8 text-center text-[14px]">
              {t.visit.noTests}
            </p>
          ) : (
            <table className="w-full border-collapse">
              <thead className="bg-paper-deep sticky top-0 z-10">
                <tr className="border-line border-b">
                  <th className="label-caps text-ink-soft py-2.5 pe-3 text-start font-normal">
                    {t.visit.test}
                  </th>
                  <th className="label-caps text-ink-soft hidden py-2.5 pe-3 text-start font-normal sm:table-cell">
                    {t.visit.provider}
                  </th>
                  {canSeeLabPrice && (
                    <th className="label-caps text-ink-soft hidden py-2.5 pe-3 text-end font-normal sm:table-cell">
                      {t.visit.providerPrice}
                    </th>
                  )}
                  <th className="label-caps text-ink-soft py-2.5 pe-3 text-end font-normal">
                    {t.visit.pmpPrice}
                  </th>
                  <th className="w-20 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {results.map((test) => {
                  const already = chosen.has(test.id);
                  return (
                    <tr
                      key={test.id}
                      className="border-line-soft border-b border-dotted last:border-b-0"
                    >
                      <td className="py-2.5 pe-3">
                        <span className="text-[15px]">
                          {lang === "ar" ? test.nameAr : test.name}
                        </span>
                        <span className="text-ink-faint block text-[12.5px]">
                          <span className="tnum tracking-[0.08em]">
                            {test.code}
                          </span>
                          <span className="sm:hidden">
                            {" · "}
                            {lang === "ar" ? test.providerAr : test.provider}
                          </span>
                        </span>
                      </td>
                      <td className="text-ink-soft hidden py-2.5 pe-3 text-[14px] sm:table-cell">
                        {lang === "ar" ? test.providerAr : test.provider}
                      </td>
                      {canSeeLabPrice && (
                        <td className="tnum text-ink-soft hidden py-2.5 pe-3 text-end text-[14px] whitespace-nowrap sm:table-cell">
                          {formatAmount(test.providerPrice, test.currency)}
                        </td>
                      )}
                      <td className="tnum py-2.5 pe-3 text-end text-[14px] whitespace-nowrap">
                        {formatAmount(test.pmpPrice, test.currency)}
                      </td>
                      <td className="py-2.5 text-end">
                        <button
                          type="button"
                          disabled={already}
                          onClick={() => addTest(test.id)}
                          className={[
                            "inline-flex items-center gap-1.5 border px-2.5 py-1.5 text-[13px] transition-colors duration-150",
                            already
                              ? "border-line-soft text-ink-faint"
                              : "border-line hover:border-ink hover:bg-paper-deep",
                          ].join(" ")}
                        >
                          {!already && <IconPlus width={13} height={13} />}
                          {already ? t.visit.added : t.visit.add}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        <p className="text-ink-faint mt-3 text-[12.5px]">
          {t.visit.catalogNote} {t.visit.rateNote}
        </p>
      </section>

      <section className="mt-8" aria-label={t.visit.selected}>
        <h3 className="label-caps text-ink border-line border-b pb-3">
          {t.visit.selected}
        </h3>

        {lines.length === 0 ? (
          <p className="text-ink-faint py-6 text-[14px]">
            {t.visit.noneSelected}
          </p>
        ) : (
          <ul className="divide-line-soft divide-y divide-dotted">
            {lines.map((line) => {
              const test = findTest(line.testId);
              if (!test) return null;
              const price = parseAmount(line.price);
              // A line typed in at zero is the second half of a couple's DUO
              // test: the partner already carries both the fee and the lab's
              // invoice, so this one stops costing anything.
              const isDuo = price === 0;
              return (
                <li key={line.testId} className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-[15px]">
                        {lang === "ar" ? test.nameAr : test.name}
                      </p>
                      <p className="text-ink-faint text-[12.5px]">
                        {lang === "ar" ? test.providerAr : test.provider}
                        {" · "}
                        {test.kind === "in_house"
                          ? t.visit.kindInHouse
                          : t.visit.kindReferral}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLines((prev) =>
                          prev.filter((entry) => entry.testId !== line.testId),
                        )
                      }
                      aria-label={t.visit.remove}
                      className="text-ink-faint hover:text-clay -mt-1 p-1 transition-colors"
                    >
                      <IconClose width={16} height={16} />
                    </button>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                    <div>
                      <label className="label-caps text-ink-soft block">
                        {t.visit.priceApplied}
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          dir="ltr"
                          autoComplete="off"
                          value={line.price}
                          onChange={(e) =>
                            patchLine(line.testId, { price: e.target.value })
                          }
                          className={`${INPUT} tnum`}
                        />
                        <CurrencySelect
                          label={t.visit.priceApplied}
                          value={line.currency}
                          onChange={(currency) =>
                            patchLine(line.testId, { currency })
                          }
                        />
                      </div>
                      {price !== null && line.currency === "USD" && (
                        <p className="text-ink-faint tnum mt-1.5 text-[12.5px]">
                          ≈ {formatAmount(toIqd(price, "USD"), "IQD")}
                        </p>
                      )}
                      {test.duoPair && !isDuo && (
                        <p className="text-ink-faint mt-1.5 text-[12.5px]">
                          {t.visit.duoHint}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="label-caps text-ink-soft block">
                        {t.visit.expectedRelease}
                      </label>
                      <input
                        type="date"
                        dir="ltr"
                        value={line.expectedRelease}
                        onChange={(e) =>
                          patchLine(line.testId, {
                            expectedRelease: e.target.value,
                          })
                        }
                        className={`${INPUT} mt-1.5`}
                      />
                    </div>

                    {canSeeLabPrice && (
                      <div>
                        <label className="label-caps text-ink-soft block">
                          {t.visit.labApplied}
                        </label>
                        <div className="mt-1.5 flex gap-2">
                          <input
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            dir="ltr"
                            autoComplete="off"
                            disabled={isDuo}
                            value={isDuo ? "0" : line.labCost}
                            onChange={(e) =>
                              patchLine(line.testId, {
                                labCost: e.target.value,
                              })
                            }
                            className={`${INPUT} tnum ${
                              isDuo ? "text-ink-faint bg-paper-deep" : ""
                            }`}
                          />
                          <CurrencySelect
                            label={t.visit.labApplied}
                            value={line.labCurrency}
                            onChange={(labCurrency) =>
                              patchLine(line.testId, { labCurrency })
                            }
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {isDuo && (
                    <p className="border-amber bg-amber-wash text-ink mt-3 border-s-2 px-3.5 py-2.5 text-[12.5px]">
                      {t.visit.duoNotice}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {lines.length > 0 && (
          <div className="border-line flex items-baseline justify-between border-t pt-4">
            <span className="label-caps text-ink-soft">
              {t.visit.testsTotal}
            </span>
            <span className="tnum text-[17px]">
              {formatAmount(linesTotal, "IQD")}
            </span>
          </div>
        )}
      </section>

      {canCollect && (
        <section className="mt-8" aria-label={t.visit.payment}>
          <h3 className="label-caps text-ink border-line border-b pb-3">
            {t.visit.payment}
          </h3>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="visit-pay-date"
                className="label-caps text-ink-soft block"
              >
                {t.visit.paymentDate}
              </label>
              <input
                id="visit-pay-date"
                type="date"
                dir="ltr"
                value={payDate}
                onChange={(e) => {
                  setPayDate(e.target.value);
                  setError("");
                }}
                className={`${INPUT} mt-1.5`}
              />
            </div>

            <div>
              <label
                htmlFor="visit-pay-amount"
                className="label-caps text-ink-soft block"
              >
                {t.visit.paymentAmount}
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="visit-pay-amount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  dir="ltr"
                  autoComplete="off"
                  disabled={Boolean(clash)}
                  value={payAmount}
                  onChange={(e) => {
                    setPayAmount(e.target.value);
                    setError("");
                  }}
                  className={`${INPUT} tnum disabled:text-ink-faint disabled:bg-paper-sunk`}
                />
                <CurrencySelect
                  label={t.visit.paymentAmount}
                  value={payCurrency}
                  onChange={setPayCurrency}
                />
              </div>
              {payValue !== null && payCurrency === "USD" && (
                <p className="text-ink-faint tnum mt-1.5 text-[12.5px]">
                  ≈ {formatAmount(toIqd(payValue, "USD"), "IQD")}
                </p>
              )}
            </div>
          </div>

          {clash ? (
            <div
              role="alert"
              className="border-clay bg-clay-wash mt-4 rounded-[3px] border px-4 py-3"
            >
              <p className="text-clay text-[14px] font-semibold">
                {t.visit.duplicateTitle}
              </p>
              <p className="tnum text-ink mt-1.5 text-[14px]">
                {clash.receiptNo} · {date(clash.date)} ·{" "}
                {formatAmount(clash.amount, clash.currency)}
              </p>
              <p className="text-ink-soft mt-1.5 text-[13px]">
                {t.visit.duplicateBody}
              </p>
            </div>
          ) : (
            <>
              <fieldset className="mt-4">
                <legend className="label-caps text-ink-soft">
                  {t.visit.method}
                </legend>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {METHODS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setPayMethod(option)}
                      aria-pressed={payMethod === option}
                      className={[
                        "border px-3 py-2.5 text-[14px] transition-colors duration-150",
                        payMethod === option
                          ? "border-ink bg-ink text-paper"
                          : "border-line hover:border-ink/45",
                      ].join(" ")}
                    >
                      {t.payment[option]}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p className="text-ink-faint mt-3 text-[12.5px]">
                {t.visit.receiptHint} {t.visit.skipHint}
              </p>
            </>
          )}
        </section>
      )}

      <div className="border-line mt-8 flex items-baseline justify-between border-t pt-5">
        <span className="label-caps text-ink font-semibold">
          {t.visit.newBalance}
        </span>
        <span className="tnum font-display text-clay text-[28px] leading-none sm:text-[32px]">
          {formatFigure(newBalance, "IQD")}
          <span className="ms-2 text-[15px] tracking-[0.1em]">IQD</span>
        </span>
      </div>

      {error && (
        <p role="alert" className="text-clay mt-4 text-[13px]">
          {error}
        </p>
      )}

      <div className="mt-6 flex gap-3">
        <button
          type="button"
          onClick={submit}
          className="bg-ink text-paper hover:bg-clay flex-1 px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.visit.save}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="border-line hover:border-ink border px-5 py-3.5 text-[15px] transition-colors duration-200"
        >
          {t.visit.cancel}
        </button>
      </div>
    </Modal>
  );
}
