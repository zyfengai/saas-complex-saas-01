import { useMemo, useState, type FormEvent } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useI18n } from "@/lib/i18n"
import { useAuth, type Role } from "@/lib/auth"
import { activePatients, loadPatients } from "@/data/patients"
import {
  addSupplierPayment,
  buildSettlement,
  formatIqd,
  loadSupplierPayments,
  type SettlementRow,
  type SupplierPayment,
} from "@/data/suppliers"
import { IconChart, IconSearch, IconCard, IconAlert } from "@/icons"

/** Profit and patient-facing prices stay with the super admin only; sub admins
 *  and staff can see lab-to-lab prices and record supplier payments. */
const CAN_SEE_FINANCE: Role[] = ["super_admin"]
const CAN_RECORD: Role[] = ["super_admin", "sub_admin", "staff"]

const todayDisplay = () =>
  new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })

export function Suppliers() {
  const { t, lang, dir } = useI18n()
  const { currentUser } = useAuth()
  const patients = useMemo(() => activePatients(loadPatients()), [])
  const [payments, setPayments] = useState<SupplierPayment[]>(() => loadSupplierPayments())
  const [query, setQuery] = useState("")
  const [labFilter, setLabFilter] = useState("")
  const [payTarget, setPayTarget] = useState<SettlementRow | null>(null)
  const [saved, setSaved] = useState(false)

  if (!currentUser) return null
  const showFinance = CAN_SEE_FINANCE.includes(currentUser.role)
  const canRecord = CAN_RECORD.includes(currentUser.role)

  const rows = useMemo(() => buildSettlement(patients, payments), [patients, payments])

  const labs = useMemo(() => Array.from(new Set(rows.map((r) => r.provider))).sort(), [rows])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter((r) => {
      const matchesQuery =
        !q ||
        r.patientNameEn.toLowerCase().includes(q) ||
        r.patientFileNo.toLowerCase().includes(q) ||
        r.testNameEn.toLowerCase().includes(q) ||
        r.testNameAr.includes(q) ||
        r.provider.toLowerCase().includes(q)
      const matchesLab = !labFilter || r.provider === labFilter
      return matchesQuery && matchesLab
    })
  }, [rows, query, labFilter])

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, r) => ({
          payable: acc.payable + r.payableIqd,
          paid: acc.paid + r.paidIqd,
          unpaid: acc.unpaid + r.unpaidIqd,
          profit: acc.profit + r.profitIqd,
        }),
        { payable: 0, paid: 0, unpaid: 0, profit: 0 },
      ),
    [filtered],
  )

  function handleSaved(entry: Omit<SupplierPayment, "id" | "createdAt">) {
    setPayments((prev) => addSupplierPayment(prev, entry))
    setPayTarget(null)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 3000)
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label={t("supTotalPayable")} value={totals.payable} tone="ink" />
        <SummaryCard label={t("supTotalPaid")} value={totals.paid} tone="ink" />
        <SummaryCard label={t("supTotalUnpaid")} value={totals.unpaid} tone="red" />
        {showFinance ? (
          <SummaryCard label={t("supTotalProfit")} value={totals.profit} tone="ink" />
        ) : (
          <div className="flex items-center gap-2 rounded-sm border border-hairline bg-card px-4 py-3">
            <IconAlert width={16} height={16} className="shrink-0 text-ink-faint" />
            <p className="text-xs text-ink-faint">{t("supProfitHidden")}</p>
          </div>
        )}
      </div>

      {saved && (
        <p className="rounded-sm border border-emerald-700/30 bg-emerald-700/5 px-3 py-2 text-xs text-emerald-800" role="status">
          {t("supSaved")}
        </p>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-sm border border-hairline bg-card p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <span className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}>
            <IconSearch width={16} height={16} />
          </span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("supSearchPlaceholder")}
            className={`ledger-input w-full rounded-sm py-2.5 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
          />
        </div>
        <select
          value={labFilter}
          onChange={(e) => setLabFilter(e.target.value)}
          className="ledger-input rounded-sm px-3 py-2.5 text-sm"
          aria-label={t("filterLab")}
        >
          <option value="">{t("allLabs")}</option>
          {labs.map((lab) => (
            <option key={lab} value={lab}>
              {lab}
            </option>
          ))}
        </select>
      </div>

      {/* Settlement table */}
      <div className="overflow-x-auto rounded-sm border border-hairline bg-card">
        <table className="w-full min-w-[860px] border-collapse text-sm">
          <thead>
            <tr className="smallcaps border-b border-hairline bg-paper-deep/50 text-ink-faint">
              <th className="px-3 py-2.5 text-start font-medium">{t("supColPatient")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("supColTest")}</th>
              <th className="px-3 py-2.5 text-start font-medium">{t("supColLab")}</th>
              {showFinance && <th className="px-3 py-2.5 text-end font-medium">{t("supColPatientPrice")}</th>}
              <th className="px-3 py-2.5 text-end font-medium">{t("supColPayable")}</th>
              <th className="px-3 py-2.5 text-end font-medium">{t("supColPaid")}</th>
              <th className="px-3 py-2.5 text-end font-medium">{t("supColUnpaid")}</th>
              {showFinance && <th className="px-3 py-2.5 text-end font-medium">{t("supColProfit")}</th>}
              {canRecord && <th className="px-3 py-2.5 font-medium" aria-label="actions" />}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-8 text-center text-ink-faint">
                  {t("supEmpty")}
                </td>
              </tr>
            )}
            {filtered.map((r) => (
              <tr key={`${r.patientFileNo}|${r.visitDate}|${r.testNameEn}`} className="border-b border-hairline last:border-0">
                <td className="px-3 py-2.5">
                  <div className="flex flex-col">
                    <span className="text-ink">{r.patientNameEn}</span>
                    <span className="font-mono text-xs text-ink-faint">{r.patientFileNo}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-col">
                    <span className="text-ink">{r.testNameEn}</span>
                    <span className="font-arabic text-xs text-ink-faint" dir="rtl">
                      {r.testNameAr}
                    </span>
                    <span className="text-xs text-ink-faint">{r.visitDate}</span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-ink-soft">{r.provider}</td>
                {showFinance && (
                  <td className="px-3 py-2.5 text-end tabular-nums text-ink-soft">{formatIqd(r.patientPriceIqd)}</td>
                )}
                <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(r.payableIqd)}</td>
                <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(r.paidIqd)}</td>
                <td
                  className={`px-3 py-2.5 text-end tabular-nums font-medium ${
                    r.unpaidIqd > 0 ? "text-registrar" : "text-ink"
                  }`}
                >
                  {formatIqd(r.unpaidIqd)}
                </td>
                {showFinance && (
                  <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(r.profitIqd)}</td>
                )}
                {canRecord && (
                  <td className="px-3 py-2.5 text-end">
                    <button
                      type="button"
                      disabled={r.unpaidIqd <= 0}
                      onClick={() => setPayTarget(r)}
                      className="ledger-btn inline-flex items-center gap-1.5 rounded-sm border border-hairline-strong px-2.5 py-1.5 text-xs text-ink-soft hover:border-registrar/50 hover:text-registrar-deep disabled:opacity-40"
                    >
                      <IconCard width={13} height={13} />
                      {t("supRecordPayment")}
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Lab payment history */}
      <section className="rounded-sm border border-hairline bg-card">
        <header className="flex items-center gap-2 border-b border-hairline px-4 py-3">
          <IconChart width={16} height={16} className="text-registrar" />
          <h2 className="font-display text-lg text-ink">{t("supPaymentsHistory")}</h2>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
            <thead>
              <tr className="smallcaps border-b border-hairline bg-paper-deep/50 text-ink-faint">
                <th className="px-3 py-2.5 text-start font-medium">{t("colDate")}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t("supColPatient")}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t("supColTest")}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t("supColLab")}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t("colReceiptNo")}</th>
                <th className="px-3 py-2.5 text-end font-medium">{t("colAmount")}</th>
                <th className="px-3 py-2.5 text-start font-medium">{t("supColRecordedBy")}</th>
              </tr>
            </thead>
            <tbody>
              {payments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-ink-faint">
                    {t("supEmpty")}
                  </td>
                </tr>
              )}
              {[...payments]
                .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
                .map((sp) => (
                  <tr key={sp.id} className="border-b border-hairline last:border-0">
                    <td className="px-3 py-2.5 text-ink-soft">{sp.date}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col">
                        <span className="text-ink">{sp.patientFileNo}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-ink">
                      {lang === "ar" ? sp.testNameAr : sp.testNameEn}
                    </td>
                    <td className="px-3 py-2.5 text-ink-soft">{sp.provider}</td>
                    <td className="px-3 py-2.5 font-mono text-xs text-ink-soft">{sp.receiptNo}</td>
                    <td className="px-3 py-2.5 text-end tabular-nums text-ink">{formatIqd(sp.amountIqd)}</td>
                    <td className="px-3 py-2.5 text-ink-soft">{sp.recordedBy}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </section>

      <AnimatePresence>
        {payTarget && (
          <SupplierPaymentModal
            row={payTarget}
            recordedBy={lang === "ar" ? currentUser.nameAr : currentUser.nameEn}
            onClose={() => setPayTarget(null)}
            onSaved={handleSaved}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function SummaryCard({ label, value, tone }: { label: string; value: number; tone: "ink" | "red" }) {
  return (
    <div className="rounded-sm border border-hairline bg-card px-4 py-3">
      <span className="smallcaps text-ink-faint">{label}</span>
      <p className={`mt-1 font-display text-2xl tabular-nums ${tone === "red" && value > 0 ? "text-registrar" : "text-ink"}`}>
        {formatIqd(value)}
        <span className="ms-1 text-sm text-ink-faint">IQD</span>
      </p>
    </div>
  )
}

interface SupplierPaymentModalProps {
  row: SettlementRow
  recordedBy: string
  onClose: () => void
  onSaved: (entry: Omit<SupplierPayment, "id" | "createdAt">) => void
}

function SupplierPaymentModal({ row, recordedBy, onClose, onSaved }: SupplierPaymentModalProps) {
  const { t, dir } = useI18n()
  const [amount, setAmount] = useState(String(row.unpaidIqd))
  const [receiptNo, setReceiptNo] = useState("")
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const value = Number(amount)
    if (!Number.isFinite(value) || value <= 0) {
      setError(t("supAmountIqd"))
      return
    }
    if (value > row.unpaidIqd) {
      setError(`${t("supColUnpaid")}: ${formatIqd(row.unpaidIqd)} IQD`)
      return
    }
    onSaved({
      patientFileNo: row.patientFileNo,
      visitDate: row.visitDate,
      testNameEn: row.testNameEn,
      testNameAr: row.testNameAr,
      provider: row.provider,
      amountIqd: value,
      date: todayDisplay(),
      receiptNo: receiptNo.trim() || `SUP-${Date.now()}`,
      recordedBy,
    })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 14 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="w-full max-w-md rounded-sm border border-hairline bg-card"
      >
        <div className="border-b border-hairline px-6 py-4">
          <h2 className="font-display text-xl text-ink">{t("supRecordPayment")}</h2>
          <p className="mt-0.5 text-xs text-ink-faint">
            {row.patientNameEn} · {row.testNameEn} · {row.provider}
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 px-6 py-5">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-sm border border-hairline bg-paper px-2 py-2">
              <span className="smallcaps block text-ink-faint">{t("supColPayable")}</span>
              <span className="text-sm tabular-nums text-ink">{formatIqd(row.payableIqd)}</span>
            </div>
            <div className="rounded-sm border border-hairline bg-paper px-2 py-2">
              <span className="smallcaps block text-ink-faint">{t("supColPaid")}</span>
              <span className="text-sm tabular-nums text-ink">{formatIqd(row.paidIqd)}</span>
            </div>
            <div className="rounded-sm border border-registrar/40 bg-registrar/5 px-2 py-2">
              <span className="smallcaps block text-ink-faint">{t("supColUnpaid")}</span>
              <span className="text-sm font-medium tabular-nums text-registrar">{formatIqd(row.unpaidIqd)}</span>
            </div>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("supAmountIqd")}</span>
            <input
              type="number"
              min={1}
              max={row.unpaidIqd}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="ledger-input rounded-sm px-3 py-2 text-sm tabular-nums"
              autoFocus
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("colReceiptNo")}</span>
            <input
              value={receiptNo}
              onChange={(e) => setReceiptNo(e.target.value)}
              className="ledger-input rounded-sm px-3 py-2 font-mono text-sm"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="smallcaps text-ink-soft">{t("paymentDate")}</span>
            <input readOnly value={todayDisplay()} className="ledger-input rounded-sm px-3 py-2 text-sm text-ink-faint" />
          </label>

          {error && (
            <p className="rounded-sm border border-registrar/30 bg-registrar/5 px-3 py-2 text-xs text-registrar-deep" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
              {t("cancel")}
            </button>
            <button type="submit" className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep">
              {t("supSave")}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  )
}
