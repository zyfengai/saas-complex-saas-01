import { useMemo, useState, type FormEvent } from "react"
import { motion } from "framer-motion"
import { useI18n } from "@/lib/i18n"
import { TEST_CATALOG, USD_TO_IQD, type CatalogTest } from "@/data/tests"
import type { Patient, Payment, PatientVisit, VisitTestItem } from "@/data/patients"
import { IconSearch, IconPlus, IconTestTube, IconAlert } from "@/icons"

const todayDisplay = () =>
  new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })

const todayCompact = () => {
  const d = new Date()
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`
}

function fmt(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

function refPriceLabel(t: CatalogTest): string {
  if (t.priceUsd != null) return `$${t.priceUsd} (≈ ${fmt(t.priceUsd * USD_TO_IQD)} IQD)`
  if (t.priceIqd != null) return `${fmt(t.priceIqd)} IQD`
  return "—"
}

interface SelectedTest {
  test: CatalogTest
  actualPrice: string
  cancelled: boolean
}

interface VisitPaymentModalProps {
  patient: Patient
  onClose: () => void
  onSaved: (updated: Patient) => void
}

export function VisitPaymentModal({ patient, onClose, onSaved }: VisitPaymentModalProps) {
  const { t, dir, lang } = useI18n()
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<SelectedTest[]>([])
  const [paymentAmount, setPaymentAmount] = useState("")
  const [receiptNo, setReceiptNo] = useState(`RCP-${todayCompact()}-${String(patient.payments.length + 1).padStart(4, "0")}`)
  const [method, setMethod] = useState<Payment["method"]>("Cash")
  const [error, setError] = useState<string | null>(null)

  const alreadyPaidToday = patient.payments.some((p) => p.date === todayDisplay())

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return TEST_CATALOG
    return TEST_CATALOG.filter(
      (ct) =>
        ct.nameEn.toLowerCase().includes(q) ||
        ct.nameAr.includes(q) ||
        ct.provider.toLowerCase().includes(q),
    )
  }, [query])

  const totalActual = selected.reduce((sum, s) => sum + (s.cancelled ? 0 : Number(s.actualPrice) || 0), 0)
  const paid = paymentAmount === "" ? totalActual : Number(paymentAmount) || 0
  const remaining = Math.max(0, totalActual - paid)

  function toggleTest(ct: CatalogTest) {
    setSelected((prev) => {
      const exists = prev.find((s) => s.test.id === ct.id)
      if (exists) return prev.filter((s) => s.test.id !== ct.id)
      return [...prev, { test: ct, actualPrice: String(ct.pmpPriceIqd), cancelled: false }]
    })
    setError(null)
  }

  function setActualPrice(id: string, value: string) {
    setSelected((prev) => prev.map((s) => (s.test.id === id ? { ...s, actualPrice: value } : s)))
  }

  function toggleCancelled(id: string) {
    setSelected((prev) => prev.map((s) => (s.test.id === id ? { ...s, cancelled: !s.cancelled } : s)))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (alreadyPaidToday) {
      setError(t("duplicatePayment"))
      return
    }
    if (selected.length === 0) {
      setError(t("noTestsSelected"))
      return
    }

    const date = todayDisplay()
    const active = selected.filter((s) => !s.cancelled)
    // Snapshot the catalog's supplier info onto each item so settlement keeps
    // working even if the catalog price or lab changes later.
    const items: VisitTestItem[] = selected.map((s) => ({
      nameEn: s.test.nameEn,
      nameAr: s.test.nameAr,
      priceIqd: Number(s.actualPrice) || 0,
      cancelled: s.cancelled || undefined,
      type: s.test.type,
      provider: s.test.provider,
      labPriceIqd: s.test.labPriceIqd,
    }))
    const visit: PatientVisit = {
      date,
      tests: active.map((s) => s.test.nameEn).join(", "),
      orderedBy: patient.referredBy,
      status: "Pending",
      items,
    }
    const payment: Payment = { date, receiptNo: receiptNo.trim() || `RCP-${todayCompact()}`, amount: paid, method }

    onSaved({
      ...patient,
      totalCharged: patient.totalCharged + totalActual,
      payments: [...patient.payments, payment],
      visits: [visit, ...patient.visits],
    })
  }

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-ink/40 px-4 py-8" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-hairline bg-card"
      >
        <div className="border-b border-hairline px-6 py-4">
          <h2 className="font-display text-xl text-ink">{t("newVisitPayment")}</h2>
          <p className="mt-0.5 text-xs text-ink-faint">
            {lang === "ar" ? `${patient.firstNameAr} ${patient.lastNameAr}` : `${patient.firstNameEn} ${patient.lastNameEn}`}
            {" · "}
            <span className="font-mono">{patient.fileNo}</span>
          </p>
        </div>

        {alreadyPaidToday ? (
          <div className="flex flex-col items-center gap-4 px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-registrar/30 bg-registrar/5 text-registrar">
              <IconAlert width={22} height={22} />
            </span>
            <p className="max-w-sm text-sm text-registrar-deep">{t("duplicatePayment")}</p>
            <button
              onClick={onClose}
              className="ledger-btn mt-2 rounded-sm border border-hairline-strong px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep"
            >
              {t("close")}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
              {/* Catalog search */}
              <div className="relative">
                <span className={`pointer-events-none absolute inset-y-0 flex items-center text-ink-faint ${dir === "rtl" ? "right-3" : "left-3"}`}>
                  <IconSearch width={16} height={16} />
                </span>
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("searchTests")}
                  className={`ledger-input w-full rounded-sm py-2.5 text-sm ${dir === "rtl" ? "pe-9 ps-3" : "ps-9 pe-3"}`}
                />
              </div>

              <div className="mt-4 overflow-x-auto rounded-sm border border-hairline">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="smallcaps border-b border-hairline bg-paper-deep/50 text-ink-faint">
                      <th className="px-3 py-2.5 text-start font-medium">{t("colTestName")}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t("colProvider")}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t("colRefPrice")}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t("colPmpPrice")}</th>
                      <th className="px-3 py-2.5 text-start font-medium">{t("colRelease")}</th>
                      <th className="px-3 py-2.5 font-medium" aria-label="add" />
                    </tr>
                  </thead>
                  <tbody>
                    {results.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-3 py-6 text-center text-ink-faint">
                          {t("catalogEmpty")}
                        </td>
                      </tr>
                    )}
                    {results.map((ct) => {
                      const isSel = selected.some((s) => s.test.id === ct.id)
                      return (
                        <tr key={ct.id} className={`border-b border-hairline last:border-0 ${isSel ? "bg-registrar/[0.05]" : ""}`}>
                          <td className="px-3 py-2.5">
                            <div className="flex flex-col">
                              <span className="text-ink">{ct.nameEn}</span>
                              <span className="font-arabic text-xs text-ink-faint" dir="rtl">
                                {ct.nameAr}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-ink-soft">
                            <div className="flex flex-col gap-0.5">
                              <span>{ct.provider}</span>
                              <span
                                className={`smallcaps w-fit rounded-sm border px-1.5 py-px text-[10px] ${
                                  ct.type === "internal"
                                    ? "border-hairline-strong text-ink-faint"
                                    : "border-registrar/40 text-registrar-deep"
                                }`}
                              >
                                {t(ct.type === "internal" ? "testTypeInternal" : "testTypeReferral")}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-ink-soft">{refPriceLabel(ct)}</td>
                          <td className="px-3 py-2.5 tabular-nums text-ink">{fmt(ct.pmpPriceIqd)}</td>
                          <td className="px-3 py-2.5 text-ink-soft">{ct.expectedRelease}</td>
                          <td className="px-3 py-2.5 text-end">
                            <button
                              type="button"
                              onClick={() => toggleTest(ct)}
                              className={`ledger-btn inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-xs ${
                                isSel
                                  ? "border-registrar bg-registrar text-card"
                                  : "border-hairline-strong text-ink-soft hover:border-registrar/50 hover:text-registrar-deep"
                              }`}
                            >
                              <IconPlus width={12} height={12} className={isSel ? "rotate-45" : ""} />
                              {isSel ? "✓" : ""}
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Selected tests with editable actual prices */}
              {selected.length > 0 && (
                <div className="mt-5 flex flex-col gap-3">
                  <span className="smallcaps text-ink-faint">{t("selectedTests")}</span>
                  {selected.map((s) => (
                    <div
                      key={s.test.id}
                      className={`flex flex-wrap items-center gap-3 rounded-sm border px-3 py-2.5 ${
                        s.cancelled ? "border-hairline bg-paper-deep/40 opacity-70" : "border-hairline bg-paper"
                      }`}
                    >
                      <IconTestTube width={15} height={15} className={`shrink-0 ${s.cancelled ? "text-ink-faint" : "text-registrar"}`} />
                      <span className={`min-w-0 flex-1 truncate text-sm ${s.cancelled ? "text-ink-faint line-through" : "text-ink"}`}>
                        {s.test.nameEn}
                        {s.cancelled && <span className="ms-2 smallcaps text-registrar">{t("cancelledTag")}</span>}
                      </span>
                      <label className="flex items-center gap-2">
                        <span className="smallcaps text-ink-faint">{t("actualPrice")}</span>
                        <input
                          type="number"
                          min={0}
                          value={s.actualPrice}
                          disabled={s.cancelled}
                          onChange={(e) => setActualPrice(s.test.id, e.target.value)}
                          className="ledger-input w-28 rounded-sm px-2.5 py-1.5 text-sm tabular-nums disabled:opacity-50"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => toggleCancelled(s.test.id)}
                        className={`ledger-btn rounded-sm border px-2.5 py-1.5 text-xs ${
                          s.cancelled
                            ? "border-registrar/40 text-registrar-deep"
                            : "border-hairline-strong text-ink-faint hover:border-registrar/40 hover:text-registrar-deep"
                        }`}
                      >
                        {t("markCancelled")}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment footer */}
            <div className="border-t border-hairline bg-paper-deep/30 px-6 py-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="flex flex-col gap-1.5">
                  <span className="smallcaps text-ink-soft">{t("paymentDate")}</span>
                  <input readOnly value={todayDisplay()} className="ledger-input rounded-sm px-3 py-2 text-sm text-ink-faint" />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="smallcaps text-ink-soft">{t("receiptNo")}</span>
                  <input
                    value={receiptNo}
                    onChange={(e) => setReceiptNo(e.target.value)}
                    className="ledger-input rounded-sm px-3 py-2 font-mono text-sm"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="smallcaps text-ink-soft">{t("colMethod")}</span>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as Payment["method"])}
                    className="ledger-input rounded-sm px-3 py-2 text-sm"
                  >
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                    <option value="Insurance">Insurance</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="smallcaps text-ink-soft">{t("paymentAmount")}</span>
                  <input
                    type="number"
                    min={0}
                    placeholder={String(totalActual)}
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    className="ledger-input rounded-sm px-3 py-2 text-sm tabular-nums"
                  />
                </label>
                <div className="flex flex-col gap-1.5">
                  <span className="smallcaps text-ink-soft">{t("totalCharged")}</span>
                  <span className="rounded-sm border border-hairline bg-card px-3 py-2 text-sm tabular-nums text-ink">
                    {fmt(totalActual)} IQD
                    <span className="ms-2 text-xs text-ink-faint">≈ ${(totalActual / USD_TO_IQD).toFixed(2)}</span>
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="smallcaps text-ink-soft">{t("remainingBalance")}</span>
                  <span
                    className={`rounded-sm border px-3 py-2 text-sm font-medium tabular-nums ${
                      remaining > 0 ? "border-registrar/40 bg-registrar/5 text-registrar" : "border-hairline bg-card text-ink"
                    }`}
                  >
                    {fmt(remaining)} IQD
                  </span>
                </div>
              </div>

              <p className="mt-3 text-xs text-ink-faint">{t("exchangeNote")}</p>

              {error && (
                <p className="mt-3 rounded-sm border border-registrar/30 bg-registrar/5 px-3 py-2 text-xs text-registrar-deep" role="alert">
                  {error}
                </p>
              )}

              <div className="mt-4 flex justify-end gap-3">
                <button type="button" onClick={onClose} className="ledger-btn rounded-sm px-4 py-2.5 text-sm text-ink-soft hover:bg-paper-deep">
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  disabled={selected.length === 0}
                  className="ledger-btn rounded-sm bg-registrar px-4 py-2.5 text-sm font-medium text-card hover:bg-registrar-deep disabled:opacity-50"
                >
                  {t("savePayment")}
                </button>
              </div>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  )
}
