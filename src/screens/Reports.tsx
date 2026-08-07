import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/auth/AuthContext";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { ExpenseModal } from "@/components/ExpenseModal";
import { Toast } from "@/components/Toast";
import { useI18n } from "@/i18n";
import { IconLedger, IconPencil, IconPlus, IconTrash } from "@/icons";
import { formatAmount, formatFigure } from "@/lib/money";
import { usePatients } from "@/data/patients";
import { useSettlements } from "@/data/settlements";
import {
  expensesByKind,
  expensesBetween,
  sortExpenses,
  useExpenses,
  type Expense,
  type ExpenseDraft,
} from "@/data/expenses";
import {
  hasActivity,
  monthlyBreakdown,
  monthPeriod,
  reportFor,
  yearPeriod,
  yearsOnRecord,
  type Period,
  type PeriodKind,
  type PeriodReport,
} from "@/data/reports";

/** Ledger figure with a caption, sized for a row of headline numbers. */
function Figure({
  label,
  value,
  tone = "ink",
  note,
}: {
  label: string;
  value: string;
  tone?: "ink" | "clay" | "moss" | "soft";
  note?: string;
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
    <div className="min-w-0">
      <p className="label-caps text-ink-soft">{label}</p>
      <p className={`mt-1.5 text-[21px] tabular-nums ${colour}`}>{value}</p>
      {note && <p className="text-ink-faint mt-1 text-[12px]">{note}</p>}
    </div>
  );
}

export function Reports() {
  const { t, lang, date: fmtDate } = useI18n();
  const r = t.reports;
  const e = t.expenses;
  const { can, user, pinRef } = useAuth();

  const { patients } = usePatients();
  const { payments: supplierPayments, prime: primeSettlements } =
    useSettlements();
  const {
    expenses,
    record,
    update,
    remove,
    prime: primeExpenses,
  } = useExpenses();

  useEffect(() => {
    if (patients.length > 0) primeSettlements(patients);
    primeExpenses();
  }, [patients, primeSettlements, primeExpenses]);

  const today = new Date();
  const [kind, setKind] = useState<PeriodKind>("month");
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [dropFor, setDropFor] = useState<Expense | null>(null);
  const [notice, setNotice] = useState("");

  // Takings, running costs and what is owed either way are the figures the
  // sub-admin needs to run the desk. Cost of work and every margin sit behind
  // finance.profit, which only Admin Ibrahim holds.
  const canRead = can("reports.view");
  const seeProfit = can("finance.profit");
  const seeExpenses = can("expenses.view");
  const canFile = can("expenses.manage");

  const years = useMemo(
    () => yearsOnRecord(patients, expenses, today),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patients, expenses],
  );

  const period: Period = useMemo(
    () => (kind === "year" ? yearPeriod(year) : monthPeriod(year, month)),
    [kind, year, month],
  );

  const report = useMemo(
    () => reportFor(period, patients, supplierPayments, expenses),
    [period, patients, supplierPayments, expenses],
  );

  const months = useMemo<PeriodReport[]>(
    () =>
      kind === "year"
        ? monthlyBreakdown(year, patients, supplierPayments, expenses).filter(
            hasActivity,
          )
        : [],
    [kind, year, patients, supplierPayments, expenses],
  );

  const inPeriod = useMemo(
    () => sortExpenses(expensesBetween(expenses, period.from, period.to)),
    [expenses, period],
  );
  const byKind = useMemo(() => expensesByKind(inPeriod), [inPeriod]);

  function monthName(index: number): string {
    return new Date(2024, index - 1, 1).toLocaleDateString(
      lang === "ar" ? "ar" : "en-GB",
      { month: "long" },
    );
  }

  function show(message: string) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2600);
  }

  function save(draft: ExpenseDraft) {
    if (editing) {
      update(editing.id, draft);
      show(e.updated);
    } else {
      record(draft, {
        name: user?.name ?? "",
        nameAr: user?.nameAr ?? "",
        role: user?.role ?? "",
        pinRef: pinRef || "----",
      });
      show(e.filed);
    }
    setEditing(null);
  }

  if (!canRead) {
    return (
      <section className="mx-auto max-w-2xl px-5 py-16 text-center sm:px-8">
        <IconLedger className="text-ink-faint mx-auto h-8 w-8" />
        <h2 className="font-display mt-5 text-[24px]">{r.lockedTitle}</h2>
        <p className="text-ink-soft mx-auto mt-3 max-w-md text-[15px] leading-relaxed">
          {r.lockedBody}
        </p>
      </section>
    );
  }

  const label = kind === "year" ? String(year) : `${monthName(month)} ${year}`;

  return (
    <section className="mx-auto max-w-6xl px-5 py-8 sm:px-8">
      <header className="border-line border-b pb-6">
        <p className="label-caps text-ink-soft">{r.eyebrow}</p>
        <h2 className="font-display mt-2 text-[27px] leading-tight sm:text-[32px]">
          {r.title}
        </h2>
        <p className="text-ink-soft mt-2 max-w-2xl text-[15px] leading-relaxed">
          {seeProfit ? r.introFull : r.introLimited}
        </p>
      </header>

      {/* Period picker ---------------------------------------------------- */}
      <div className="mt-7 flex flex-wrap items-center gap-3">
        <div className="flex">
          {(["month", "year"] as PeriodKind[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setKind(code)}
              className={[
                "-ms-px border px-4 py-2.5 text-[13px] transition-colors duration-200",
                kind === code
                  ? "border-ink bg-ink text-paper"
                  : "border-line hover:border-ink",
              ].join(" ")}
            >
              {code === "month" ? r.monthly : r.yearly}
            </button>
          ))}
        </div>

        {kind === "month" && (
          <select
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
            className="border-line focus:border-ink bg-paper h-11 border px-3 text-[15px]"
          >
            {Array.from({ length: 12 }, (_, index) => index + 1).map((code) => (
              <option key={code} value={code}>
                {monthName(code)}
              </option>
            ))}
          </select>
        )}

        <select
          value={year}
          onChange={(event) => setYear(Number(event.target.value))}
          dir="ltr"
          className="border-line focus:border-ink bg-paper h-11 border px-3 text-[15px] tabular-nums"
        >
          {years.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>

        <span className="text-ink-faint text-[13px] tabular-nums">
          {fmtDate(period.from)} — {fmtDate(period.to)}
        </span>
      </div>

      {/* Headline --------------------------------------------------------- */}
      <div className="border-line bg-paper-deep mt-6 border p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="label-caps text-ink-soft">{r.revenue}</p>
            <p className="font-display mt-1.5 text-[34px] leading-none tabular-nums sm:text-[40px]">
              {formatFigure(report.revenue, "IQD")}
              <span className="ms-2 text-[16px] tracking-[0.1em]">IQD</span>
            </p>
            <p className="text-ink-faint mt-2 text-[12.5px]">{r.revenueNote}</p>
          </div>
          <p className="text-ink-soft text-[15px]">{label}</p>
        </div>

        <div className="border-line mt-6 grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <Figure
            label={r.collected}
            value={formatAmount(report.collected, "IQD")}
          />
          <Figure
            label={r.refunded}
            value={formatAmount(report.refunded, "IQD")}
            tone={report.refunded > 0 ? "clay" : "soft"}
          />
          <Figure
            label={r.billed}
            value={formatAmount(report.billed, "IQD")}
            tone="soft"
            note={r.billedNote}
          />
          <Figure
            label={r.tests}
            value={`${report.tests}`}
            tone="soft"
            note={`${report.payments} ${r.paymentsNote}`}
          />
        </div>

        {seeExpenses && (
          <div className="border-line mt-6 grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <Figure
              label={r.expenses}
              value={formatAmount(report.expenses, "IQD")}
              tone={report.expenses > 0 ? "clay" : "soft"}
              note={r.expensesNote}
            />
            {report.credit > 0 && (
              <Figure
                label={r.credit}
                value={formatAmount(report.credit, "IQD")}
                tone="moss"
              />
            )}
          </div>
        )}

        {/* Cost and margin: Admin Ibrahim only ---------------------------- */}
        {seeProfit ? (
          <div className="border-line mt-6 grid gap-x-8 gap-y-6 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <Figure
              label={r.directCost}
              value={formatAmount(report.directCost, "IQD")}
              note={
                report.strandedCost > 0
                  ? `${r.stranded}: ${formatAmount(report.strandedCost, "IQD")}`
                  : r.directCostNote
              }
            />
            <Figure
              label={r.grossProfit}
              value={formatAmount(report.grossProfit, "IQD")}
              tone={report.grossProfit < 0 ? "clay" : "moss"}
              note={r.grossProfitNote}
            />
            <Figure
              label={r.netProfit}
              value={formatAmount(report.netProfit, "IQD")}
              tone={report.netProfit < 0 ? "clay" : "moss"}
              note={r.netProfitNote}
            />
            <Figure
              label={r.margin}
              value={
                report.revenue > 0
                  ? `${Math.round((report.netProfit / report.revenue) * 100)}%`
                  : "—"
              }
              tone="soft"
            />
          </div>
        ) : (
          <p className="border-line text-ink-faint mt-6 border-t pt-4 text-[13px]">
            {r.profitLocked}
          </p>
        )}
      </div>

      {/* Owed either way, as at the close of the period -------------------- */}
      <div className="border-line mt-6 border p-5 sm:p-6">
        <p className="label-caps text-ink-soft">{r.owed}</p>
        <p className="text-ink-faint mt-1 text-[12.5px]">{r.owedNote}</p>
        <div className="mt-5 grid gap-x-8 gap-y-6 sm:grid-cols-3">
          <Figure
            label={r.patientDue}
            value={formatAmount(report.patientDue, "IQD")}
            tone="clay"
          />
          <Figure
            label={r.supplierDue}
            value={formatAmount(report.supplierDue, "IQD")}
            tone={report.supplierDue > 0 ? "clay" : "soft"}
          />
          <Figure
            label={r.patientCredit}
            value={formatAmount(report.patientCredit, "IQD")}
            tone={report.patientCredit > 0 ? "moss" : "soft"}
          />
        </div>
      </div>

      {/* Month-by-month run-down under an annual report -------------------- */}
      {kind === "year" && months.length > 0 && (
        <div className="border-line mt-6 border">
          <div className="border-line flex items-center justify-between border-b px-5 py-3.5">
            <h3 className="text-[16px]">{r.byMonth}</h3>
            <span className="text-ink-faint text-[13px] tabular-nums">
              {year}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-[14px]">
              <thead>
                <tr className="border-line text-ink-soft label-caps border-b">
                  <th
                    scope="col"
                    className="px-5 py-2.5 text-start font-normal"
                  >
                    {r.month}
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-end font-normal">
                    {r.revenue}
                  </th>
                  {seeExpenses && (
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-end font-normal"
                    >
                      {r.expenses}
                    </th>
                  )}
                  {seeProfit && (
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-end font-normal"
                    >
                      {r.directCost}
                    </th>
                  )}
                  {seeProfit && (
                    <th
                      scope="col"
                      className="px-5 py-2.5 text-end font-normal"
                    >
                      {r.netProfit}
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {months.map((row) => (
                  <tr
                    key={row.period.month}
                    className="border-line-soft border-b border-dotted last:border-b-0"
                  >
                    <td className="px-5 py-2.5">
                      {monthName(row.period.month)}
                    </td>
                    <td className="px-3 py-2.5 text-end tabular-nums">
                      {formatAmount(row.revenue, "IQD")}
                    </td>
                    {seeExpenses && (
                      <td className="text-ink-soft px-3 py-2.5 text-end tabular-nums">
                        {formatAmount(row.expenses, "IQD")}
                      </td>
                    )}
                    {seeProfit && (
                      <td className="text-ink-soft px-3 py-2.5 text-end tabular-nums">
                        {formatAmount(row.directCost, "IQD")}
                      </td>
                    )}
                    {seeProfit && (
                      <td
                        className={[
                          "px-5 py-2.5 text-end tabular-nums",
                          row.netProfit < 0 ? "text-clay" : "text-moss",
                        ].join(" ")}
                      >
                        {formatAmount(row.netProfit, "IQD")}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-line border-t">
                  <td className="px-5 py-3">{r.total}</td>
                  <td className="px-3 py-3 text-end tabular-nums">
                    {formatAmount(report.revenue, "IQD")}
                  </td>
                  {seeExpenses && (
                    <td className="px-3 py-3 text-end tabular-nums">
                      {formatAmount(report.expenses, "IQD")}
                    </td>
                  )}
                  {seeProfit && (
                    <td className="px-3 py-3 text-end tabular-nums">
                      {formatAmount(report.directCost, "IQD")}
                    </td>
                  )}
                  {seeProfit && (
                    <td
                      className={[
                        "px-5 py-3 text-end tabular-nums",
                        report.netProfit < 0 ? "text-clay" : "text-moss",
                      ].join(" ")}
                    >
                      {formatAmount(report.netProfit, "IQD")}
                    </td>
                  )}
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Running costs ---------------------------------------------------- */}
      {seeExpenses && (
        <div className="border-line mt-6 border">
          <div className="border-line flex flex-wrap items-center justify-between gap-3 border-b px-5 py-3.5">
            <div>
              <h3 className="text-[16px]">{e.title}</h3>
              <p className="text-ink-faint text-[12.5px]">{e.subtitle}</p>
            </div>
            {canFile && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setFormOpen(true);
                }}
                className="bg-ink text-paper hover:bg-clay inline-flex items-center gap-2 px-4 py-2.5 text-[14px] transition-colors duration-200"
              >
                <IconPlus width={15} height={15} />
                {e.add}
              </button>
            )}
          </div>

          {byKind.length > 0 && (
            <div className="border-line flex flex-wrap gap-x-8 gap-y-3 border-b px-5 py-4">
              {byKind.map((bucket) => (
                <span key={bucket.kind} className="text-[13px]">
                  <span className="text-ink-faint">
                    {e.kinds[bucket.kind]}:{" "}
                  </span>
                  <span className="tabular-nums">
                    {formatAmount(bucket.total, "IQD")}
                  </span>
                </span>
              ))}
            </div>
          )}

          {inPeriod.length === 0 ? (
            <p className="text-ink-faint px-5 py-8 text-center text-[14px]">
              {e.empty}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[34rem] border-collapse text-[14px]">
                <thead>
                  <tr className="border-line text-ink-soft label-caps border-b">
                    <th
                      scope="col"
                      className="px-5 py-2.5 text-start font-normal"
                    >
                      {e.date}
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-start font-normal"
                    >
                      {e.kind}
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-start font-normal"
                    >
                      {e.note}
                    </th>
                    <th
                      scope="col"
                      className="px-3 py-2.5 text-end font-normal"
                    >
                      {e.amount}
                    </th>
                    {canFile && <th scope="col" className="w-20 px-5 py-2.5" />}
                  </tr>
                </thead>
                <tbody>
                  {inPeriod.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-line-soft border-b border-dotted last:border-b-0"
                    >
                      <td className="px-5 py-2.5 tabular-nums">
                        {fmtDate(entry.date)}
                      </td>
                      <td className="px-3 py-2.5">{e.kinds[entry.kind]}</td>
                      <td className="text-ink-soft px-3 py-2.5">
                        {entry.note || "—"}
                        {entry.currency === "USD" && (
                          <span className="text-ink-faint block text-[12px] tabular-nums">
                            {formatAmount(entry.amount, "USD")}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums">
                        {formatAmount(entry.amountIqd, "IQD")}
                      </td>
                      {canFile && (
                        <td className="px-5 py-2.5">
                          <div className="flex items-center justify-end gap-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(entry);
                                setFormOpen(true);
                              }}
                              title={e.edit}
                              aria-label={`${e.edit} — ${e.kinds[entry.kind]}`}
                              className="text-ink-faint hover:text-ink hover:bg-paper-deep p-1 transition-colors duration-150"
                            >
                              <IconPencil width={15} height={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDropFor(entry)}
                              title={e.delete}
                              aria-label={`${e.delete} — ${e.kinds[entry.kind]}`}
                              className="text-ink-faint hover:text-clay hover:bg-clay-wash p-1 transition-colors duration-150"
                            >
                              <IconTrash width={15} height={15} />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-line border-t">
                    <td className="px-5 py-3" colSpan={3}>
                      {e.total}
                    </td>
                    <td className="px-3 py-3 text-end tabular-nums">
                      {formatAmount(report.expenses, "IQD")}
                    </td>
                    {canFile && <td />}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

      <ExpenseModal
        open={formOpen}
        editing={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(dropFor)}
        onClose={() => setDropFor(null)}
        onConfirm={() => {
          if (!dropFor) return;
          remove(dropFor.id);
          show(e.deleted);
        }}
        title={e.deleteTitle}
        body={e.deleteBody}
        detail={
          dropFor
            ? `${e.kinds[dropFor.kind]} · ${fmtDate(dropFor.date)} · ${formatAmount(dropFor.amountIqd, "IQD")}`
            : undefined
        }
        confirmLabel={e.deleteConfirm}
        cancelLabel={t.common.cancel}
      />

      <Toast message={notice} />
    </section>
  );
}
