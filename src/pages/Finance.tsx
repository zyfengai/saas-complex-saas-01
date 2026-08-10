import { useMemo, useState, type FormEvent } from "react"
import { useI18n, type TKey } from "@/lib/i18n"
import { useAuth, type Role } from "@/lib/auth"
import { activePatients, balanceDue, loadPatients } from "@/data/patients"
import { buildSettlement, formatIqd, loadSupplierPayments } from "@/data/suppliers"
import {
  EXPENSE_TYPES,
  addExpense,
  loadExpenses,
  removeExpense,
  type Expense,
  type ExpenseType,
} from "@/data/expenses"
import { logDeletion } from "@/data/deletionLog"
import { Suppliers } from "@/pages/Suppliers"
import { IconChart, IconCard, IconClipboard, IconLock } from "@/icons"

type FinanceTab = "settlement" | "expenses" | "reports"

/** Which tabs each role may open. Reports (full business data) are super-admin
 *  only; technicians and doctors never reach this page (no finance module). */
const ROLE_TABS: Record<Role, FinanceTab[]> = {
  super_admin: ["settlement", "expenses", "reports"],
  sub_admin: ["settlement", "expenses"],
  technician: [],
  doctor: [],
  staff: ["settlement"],
}

const TAB_META: Record<FinanceTab, { key: TKey; icon: typeof IconChart }> = {
  settlement: { key: "tabSettlement", icon: IconCard },
  expenses: { key: "tabExpenses", icon: IconClipboard },
  reports: { key: "tabReports", icon: IconChart },
}

export function Finance() {
  const { t } = useI18n()
  const { currentUser } = useAuth()
  const tabs = currentUser ? ROLE_TABS[currentUser.role] : []
  const [tab, setTab] = useState<FinanceTab | null>(null)
  const active: FinanceTab | null = tab && tabs.includes(tab) ? tab : (tabs[0] ?? null)

  if (!currentUser || tabs.length === 0 || !active) return null

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2 border-b border-hairline">
        {tabs.map((id) => {
          const meta = TAB_META[id]
          const Icon = meta.icon
          const isActive = active === id
          return (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`ledger-btn flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm ${
                isActive
                  ? "border-registrar font-medium text-ink"
                  : "border-transparent text-ink-faint hover:text-ink-soft"
              }`}
            >
              <Icon width={15} height={15} />
              {t(meta.key)}
            </button>
          )
        })}
      </div>

      {active === "settlement" && <Suppliers />}
      {active === "expenses" && <ExpensesPanel canDelete={currentUser.role === "super_admin"} />}
      {active === "reports" &&
        (currentUser.role === "super_admin" ? (
          <ReportsPanel />
        ) : (
          <p className="flex items-center gap-2 rounded-sm border border-hairline bg-card px-4 py-3 text-xs text-ink-faint">
            <IconLock width={14} height={14} />
            {t("repOnlyAdmin")}
          </p>
        ))}
    </div>
  )
}

/* ------------------------------ Expenses ------------------------------ */

function ExpensesPanel({ canDelete }: { canDelete: boolean }) {
  const { t, lang } = useI18n()
  const { currentUser } = useAuth()
  const [expenses, setExpenses] = useState<Expense[]>(() => loadExpenses())
  const [type, setType] = useState<ExpenseType>("supplies")
  const [amount, setAmount] = useState("")
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [note, setNote] = useState("")
  const [saved, setSaved] = useState(false)

  if (!currentUser) return null

  const total = expenses.reduce((s, e) => s + e.amountIqd, 0)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0 || !date) return
    setExpenses((prev) =>
      addExpense(prev, {
        type,
        amountIqd: value,
        date,
        note: note.trim(),
        recordedBy: lang === "ar" ? currentUser!.nameAr : currentUser!.nameEn,
      }),
    )
    setAmount("")
    setNote("")
    setSaved(true)
    window.setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="rounded-sm border border-hairline bg-card p-4">
        <span className="smallcaps text-ink-faint">{t("expTitle")}</span>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("expType")}</span>
            <select value={type} onChange={(e) => setType(e.target.value as ExpenseType)} className="ledger-input rounded-sm px-3 py-2 text-sm">
              {EXPENSE_TYPES.map((et) => (
                <option key={et} value={et}>
                  {t(`expType_${et}` as TKey)}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("expAmount")}</span>
            <input
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="ledger-input rounded-sm px-3 py-2 text-sm tabular-nums"
              required
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("expDate")}</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="ledger-input rounded-sm px-3 py-2 text-sm" required />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("expNote")}</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} className="ledger-input rounded-sm px-3 py-2 text-sm" />
          </label>
          <div className="flex items-end">
            <button type="submit" className="ledger-btn w-full rounded-sm bg-registrar px-4 py-2 text-sm font-medium text-card hover:bg-registrar-deep">
              {t("expAdd")}
            </button>
          </div>
        </div>
        {saved && (
          <p className="mt-3 rounded-sm border border-emerald-700/30 bg-emerald-700/5 px-3 py-2 text-xs text-emerald-800" role="status">
            {t("expSaved")}
          </p>
        )}
      </form>

      <div className="overflow-x-auto rounded-sm border border-hairline bg-card">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            <tr className="smallcaps border-b border-hairline bg-paper-deep/50 text-ink-faint">
              <th className="px-3 py-2.5 text-start font-medium">{t("expDate")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("expType")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("expNote")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("supColRecordedBy")}</th>
              <th className="px-3 py-2.5 text-end font-medium">{t("colAmount")}</th>
              {canDelete && <th className="px-3 py-2.5 font-medium" aria-label="actions" />}
            </tr>
          </thead>
          <tbody>
            {expenses.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-ink-faint">
                  {t("expEmpty")}
                </td>
              </tr>
            )}
            {[...expenses]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((e) => (
                <tr key={e.id} className="border-b border-hairline last:border-0">
                  <td className="px-3 py-2.5 text-ink-soft">{e.date}</td>
                  <td className="px-3 py-2.5 text-ink">{t(`expType_${e.type}` as TKey)}</td>
                  <td className="px-3 py-2.5 text-ink-soft">{e.note || "—"}</td>
                  <td className="px-3 py-2.5 text-ink-soft">{e.recordedBy}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(e.amountIqd)}</td>
                  {canDelete && (
                    <td className="px-3 py-2.5 text-end">
                      <button
                        onClick={() => {
                          logDeletion({
                            byUserId: currentUser.id,
                            byName: lang === "ar" ? currentUser.nameAr : currentUser.nameEn,
                            objectType: "expense",
                            objectId: e.id,
                            objectLabel: `${t(`expType_${e.type}` as TKey)} — ${formatIqd(e.amountIqd)} IQD (${e.date})`,
                          })
                          setExpenses((prev) => removeExpense(prev, e.id))
                        }}
                        className="ledger-btn rounded-sm border border-registrar/30 px-2.5 py-1 text-xs text-registrar-deep hover:bg-registrar/5"
                      >
                        {t("expDelete")}
                      </button>
                    </td>
                  )}
                </tr>
              ))}
          </tbody>
          {expenses.length > 0 && (
            <tfoot>
              <tr className="border-t border-hairline bg-paper-deep/50">
                <td colSpan={4} className="smallcaps px-3 py-2.5 text-ink-faint">
                  {t("repExpensesTotal")}
                </td>
                <td className="px-3 py-2.5 text-end font-medium tabular-nums text-ink">{formatIqd(total)}</td>
                {canDelete && <td />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  )
}

/* ------------------------------- Reports ------------------------------ */

interface PeriodTotals {
  income: number
  supplierPaid: number
  expenses: number
  net: number
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

function parseLoose(s: string): Date | null {
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

function ReportsPanel() {
  const { t } = useI18n()
  const now = new Date()
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`)
  const [year, setYear] = useState(now.getFullYear())

  const patients = useMemo(() => activePatients(loadPatients()), [])
  const supplierPayments = useMemo(() => loadSupplierPayments(), [])
  const expenses = useMemo(() => loadExpenses(), [])

  function totalsFor(y: number, m: number | null): PeriodTotals {
    const inPeriod = (d: Date | null) =>
      d != null && d.getFullYear() === y && (m === null || d.getMonth() === m)
    const income = patients.reduce(
      (s, p) => s + p.payments.filter((pay) => inPeriod(parseLoose(pay.date))).reduce((x, pay) => x + pay.amount, 0),
      0,
    )
    const supplierPaid = supplierPayments
      .filter((sp) => inPeriod(parseLoose(sp.date)))
      .reduce((s, sp) => s + sp.amountIqd, 0)
    const exp = expenses.filter((e) => inPeriod(parseLoose(e.date))).reduce((s, e) => s + e.amountIqd, 0)
    return { income, supplierPaid, expenses: exp, net: income - supplierPaid - exp }
  }

  const [selYear, selMonth] = month.split("-").map(Number)
  const monthly = totalsFor(selYear, selMonth - 1)
  const yearlyRows = MONTH_LABELS.map((label, i) => ({ label, ...totalsFor(year, i) }))
  const yearly = totalsFor(year, null)

  // Outstanding debts are point-in-time, independent of the selected period.
  const settlement = buildSettlement(patients, supplierPayments)
  const patientDebt = patients.reduce((s, p) => s + balanceDue(p), 0)
  const supplierDebt = settlement.reduce((s, r) => s + r.unpaidIqd, 0)

  const years = useMemo(() => {
    const set = new Set<number>([now.getFullYear()])
    for (const p of patients) for (const pay of p.payments) {
      const d = parseLoose(pay.date)
      if (d) set.add(d.getFullYear())
    }
    for (const e of expenses) {
      const d = parseLoose(e.date)
      if (d) set.add(d.getFullYear())
    }
    return Array.from(set).sort((a, b) => b - a)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [patients, expenses])

  return (
    <div className="flex flex-col gap-6">
      {/* Monthly */}
      <section className="rounded-sm border border-hairline bg-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <h2 className="font-display text-lg text-ink">{t("repMonthly")}</h2>
          <label className="flex items-center gap-2 text-sm">
            <span className="smallcaps text-ink-soft">{t("repMonth")}</span>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="ledger-input rounded-sm px-3 py-1.5 text-sm" />
          </label>
        </header>
        <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <ReportCard label={t("repIncome")} value={monthly.income} />
          <ReportCard label={t("repSupplierPaid")} value={monthly.supplierPaid} />
          <ReportCard label={t("repExpensesTotal")} value={monthly.expenses} />
          <ReportCard label={t("repNetProfit")} value={monthly.net} highlight />
        </div>
      </section>

      {/* Yearly */}
      <section className="rounded-sm border border-hairline bg-card">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <h2 className="font-display text-lg text-ink">{t("repYearly")}</h2>
          <label className="flex items-center gap-2 text-sm">
            <span className="smallcaps text-ink-soft">{t("repYear")}</span>
            <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="ledger-input rounded-sm px-3 py-1.5 text-sm">
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </label>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="smallcaps border-b border-hairline bg-paper-deep/50 text-ink-faint">
                <th className="px-3 py-2.5 text-start font-medium">{t("repMonth")}</th>
                <th className="px-3 py-2.5 text-end font-medium">{t("repIncome")}</th>
                <th className="px-3 py-2.5 text-end font-medium">{t("repSupplierPaid")}</th>
                <th className="px-3 py-2.5 text-end font-medium">{t("repExpensesTotal")}</th>
                <th className="px-3 py-2.5 text-end font-medium">{t("repNetProfit")}</th>
              </tr>
            </thead>
            <tbody>
              {yearlyRows.map((r) => (
                <tr key={r.label} className="border-b border-hairline last:border-0">
                  <td className="px-3 py-2 text-ink-soft">{r.label}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-ink">{formatIqd(r.income)}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-ink">{formatIqd(r.supplierPaid)}</td>
                  <td className="px-3 py-2 text-end tabular-nums text-ink">{formatIqd(r.expenses)}</td>
                  <td className={`px-3 py-2 text-end tabular-nums ${r.net < 0 ? "text-registrar" : "text-ink"}`}>{formatIqd(r.net)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-hairline bg-paper-deep/50 font-medium">
                <td className="smallcaps px-3 py-2.5 text-ink-faint">{year}</td>
                <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(yearly.income)}</td>
                <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(yearly.supplierPaid)}</td>
                <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(yearly.expenses)}</td>
                <td className={`px-3 py-2.5 text-end tabular-nums ${yearly.net < 0 ? "text-registrar" : "text-ink"}`}>{formatIqd(yearly.net)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* Outstanding debts */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-sm border border-hairline bg-card px-4 py-3">
          <span className="smallcaps text-ink-faint">{t("repPatientDebt")}</span>
          <p className={`mt-1 font-display text-2xl tabular-nums ${patientDebt > 0 ? "text-registrar" : "text-ink"}`}>
            {formatIqd(patientDebt)}
            <span className="ms-1 text-sm text-ink-faint">IQD</span>
          </p>
        </div>
        <div className="rounded-sm border border-hairline bg-card px-4 py-3">
          <span className="smallcaps text-ink-faint">{t("repSupplierDebt")}</span>
          <p className={`mt-1 font-display text-2xl tabular-nums ${supplierDebt > 0 ? "text-registrar" : "text-ink"}`}>
            {formatIqd(supplierDebt)}
            <span className="ms-1 text-sm text-ink-faint">IQD</span>
          </p>
        </div>
      </div>
    </div>
  )
}

function ReportCard({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="rounded-sm border border-hairline bg-paper px-4 py-3">
      <span className="smallcaps text-ink-faint">{label}</span>
      <p className={`mt-1 font-display text-2xl tabular-nums ${highlight && value < 0 ? "text-registrar" : "text-ink"}`}>
        {formatIqd(value)}
        <span className="ms-1 text-sm text-ink-faint">IQD</span>
      </p>
    </div>
  )
}
