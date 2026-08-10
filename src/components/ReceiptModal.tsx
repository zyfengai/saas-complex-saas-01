import { useMemo, useState } from "react"
import { motion } from "framer-motion"
import { useI18n } from "@/lib/i18n"
import {
  familyMembers,
  fullNameAr,
  fullNameEn,
  type Patient,
  type Payment,
  type VisitTestItem,
} from "@/data/patients"
import { loadReceiptConfig, type ReceiptLanguage } from "@/data/receipt"
import { IconFile } from "@/icons"

function fmt(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 })
}

interface ReceiptModalProps {
  /** The patient whose payment this receipt is for. */
  patient: Patient
  payment: Payment
  allPatients: Patient[]
  onClose: () => void
}

interface ReceiptLine {
  item: VisitTestItem
  release?: string
}

function linesFor(patient: Patient, date: string): ReceiptLine[] {
  const visit = patient.visits.find((v) => v.date === date)
  if (!visit) return []
  if (visit.items) {
    // Cancelled tests never appear on a receipt.
    return visit.items.filter((i) => !i.cancelled).map((item) => ({ item }))
  }
  // Legacy visits without item detail: show names only, no prices.
  return visit.tests
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => ({ item: { nameEn: name, nameAr: "", priceIqd: NaN } }))
}

export function ReceiptModal({ patient, payment, allPatients, onClose }: ReceiptModalProps) {
  const { t, dir } = useI18n()
  const cfg = useMemo(loadReceiptConfig, [])
  const [language, setLanguage] = useState<ReceiptLanguage>(cfg.language)
  const [includeFamily, setIncludeFamily] = useState(cfg.includeFamilyByDefault)

  const main = patient.parentFileNo
    ? (allPatients.find((x) => x.fileNo === patient.parentFileNo) ?? patient)
    : patient

  const parties: Patient[] = useMemo(() => {
    const list = [main]
    if (includeFamily) {
      // Only family members with activity on the receipt date join this receipt.
      const fam = familyMembers(allPatients, main.fileNo).filter(
        (m) => m.fileNo !== patient.fileNo && m.visits.some((v) => v.date === payment.date),
      )
      list.push(...fam)
    }
    // Ensure the paying patient is present even if they are a family member.
    if (!list.some((p) => p.fileNo === patient.fileNo)) list.push(patient)
    return list
  }, [main, patient, payment.date, includeFamily, allPatients])

  const sections = parties.map((p) => {
    const lines = linesFor(p, payment.date)
    const dayPayments = p.payments.filter((x) => x.date === payment.date)
    const paidToday = dayPayments.reduce((s, x) => s + x.amount, 0)
    const chargedToday = lines.reduce((s, l) => s + (Number.isNaN(l.item.priceIqd) ? 0 : l.item.priceIqd), 0)
    return { patient: p, lines, paidToday, chargedToday }
  })

  const totalCharged = sections.reduce((s, x) => s + x.chargedToday, 0)
  const totalPaid = sections.reduce((s, x) => s + x.paidToday, 0)
  const totalRemaining = Math.max(0, totalCharged - totalPaid)

  const showEn = language !== "ar"
  const showAr = language !== "en"

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 px-4 py-8" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        onClick={(e) => e.stopPropagation()}
        dir={dir}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-hairline bg-card"
      >
        {/* Options bar (not printed) */}
        <div className="flex flex-wrap items-center gap-3 border-b border-hairline px-5 py-3.5 print:hidden">
          <IconFile width={16} height={16} className="text-registrar" />
          <span className="smallcaps text-ink-soft">{t("receiptOptions")}</span>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as ReceiptLanguage)}
            className="ledger-input rounded-sm px-2.5 py-1.5 text-xs"
          >
            <option value="both">{t("langBoth")}</option>
            <option value="en">English</option>
            <option value="ar">العربية</option>
          </select>
          <label className="flex items-center gap-2 text-xs text-ink-soft">
            <input
              type="checkbox"
              checked={includeFamily}
              onChange={(e) => setIncludeFamily(e.target.checked)}
              className="accent-[#b3352b]"
            />
            {t("includeFamily")}
          </label>
          <div className="ms-auto flex gap-2">
            <button
              onClick={onClose}
              className="ledger-btn rounded-sm border border-hairline-strong px-3.5 py-1.5 text-xs text-ink-soft hover:bg-paper-deep"
            >
              {t("close")}
            </button>
            <button
              onClick={() => window.print()}
              className="ledger-btn rounded-sm bg-registrar px-3.5 py-1.5 text-xs font-medium text-card hover:bg-registrar-deep"
            >
              {t("printReceipt")}
            </button>
          </div>
        </div>

        {/* Printable receipt */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-paper-deep/40 px-4 py-6 print:overflow-visible print:bg-white print:p-0">
          <div
            id="receipt-print"
            className="mx-auto w-full max-w-[186mm] bg-white px-8 py-7 text-[#1b1712] shadow-sm print:max-w-none print:shadow-none"
            style={{ fontFamily: "'Inter','IBM Plex Sans Arabic',sans-serif" }}
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b-2 border-[#b3352b] pb-4">
              <div>
                {showEn && <h1 style={{ fontFamily: "'Playfair Display',serif" }} className="text-xl font-semibold">{cfg.clinicNameEn}</h1>}
                {showAr && <p className="text-lg font-semibold" dir="rtl">{cfg.clinicNameAr}</p>}
                <p className="mt-1 text-[11px] text-neutral-500">
                  {showEn && cfg.addressLineEn}
                  {showEn && showAr && " · "}
                  {showAr && cfg.addressLineAr}
                  {" · "}
                  {cfg.phone}
                </p>
              </div>
              <div className="text-end text-[11px] leading-5 text-neutral-600">
                <div>
                  <span className="font-semibold">{showAr && !showEn ? "إيصال" : "RECEIPT"}</span>
                  {language === "both" && <span className="ms-1">/ إيصال</span>}
                </div>
                <div className="font-mono">{payment.receiptNo}</div>
                <div>{payment.date}</div>
              </div>
            </div>

            {/* Sections per patient */}
            {sections.map(({ patient: p, lines, paidToday, chargedToday }) => (
              <div key={p.fileNo} className="mt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-neutral-200 pb-1.5">
                  <div className="text-sm font-semibold">
                    {showEn && fullNameEn(p)}
                    {showEn && showAr && " — "}
                    {showAr && <span dir="rtl">{fullNameAr(p)}</span>}
                  </div>
                  <div className="font-mono text-[11px] text-neutral-500">{p.fileNo}</div>
                </div>
                <table className="mt-1 w-full border-collapse text-[12px]">
                  <thead>
                    <tr className="text-[10px] uppercase tracking-wide text-neutral-400">
                      <th className="py-1 text-start font-medium">{showAr && !showEn ? "الفحص" : "Test"}</th>
                      {cfg.showExpectedRelease && (
                        <th className="py-1 text-start font-medium">{showAr && !showEn ? "الإصدار المتوقع" : "Expected"}</th>
                      )}
                      <th className="py-1 text-end font-medium">{showAr && !showEn ? "المبلغ (د.ع)" : "Amount (IQD)"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.length === 0 && (
                      <tr>
                        <td colSpan={cfg.showExpectedRelease ? 3 : 2} className="py-1.5 text-neutral-400">
                          —
                        </td>
                      </tr>
                    )}
                    {lines.map((l, i) => (
                      <tr key={i} className="border-t border-neutral-100">
                        <td className="py-1.5">
                          {showEn && l.item.nameEn}
                          {showEn && showAr && l.item.nameAr && <span className="text-neutral-400"> / </span>}
                          {showAr && l.item.nameAr && <span dir="rtl" className="text-neutral-600">{l.item.nameAr}</span>}
                        </td>
                        {cfg.showExpectedRelease && <td className="py-1.5 text-neutral-500">{l.release ?? "—"}</td>}
                        <td className="py-1.5 text-end tabular-nums">
                          {Number.isNaN(l.item.priceIqd) ? "—" : fmt(l.item.priceIqd)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {sections.length > 1 && (
                  <div className="mt-1 flex justify-end gap-5 text-[11px] text-neutral-500">
                    <span>
                      {showAr && !showEn ? "المستحق" : "Charged"}: <span className="tabular-nums">{fmt(chargedToday)}</span>
                    </span>
                    <span>
                      {showAr && !showEn ? "المدفوع" : "Paid"}: <span className="tabular-nums">{fmt(paidToday)}</span>
                    </span>
                  </div>
                )}
              </div>
            ))}

            {/* Totals */}
            <div className="mt-6 border-t border-neutral-300 pt-3">
              <div className="ms-auto flex w-64 flex-col gap-1 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-neutral-500">{showAr && !showEn ? "الإجمالي" : "Total"}</span>
                  <span className="tabular-nums">{fmt(totalCharged)} IQD</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-500">
                    {showAr && !showEn ? "المدفوع" : "Paid"} ({payment.method})
                  </span>
                  <span className="tabular-nums">{fmt(totalPaid)} IQD</span>
                </div>
                <div className="mt-1 flex justify-between border-t border-neutral-200 pt-1.5 text-[13px] font-semibold">
                  <span>{showAr && !showEn ? "الرصيد المتبقي" : "Balance Due"}</span>
                  <span className={`tabular-nums ${totalRemaining > 0 ? "text-[#b3352b]" : ""}`}>
                    {fmt(totalRemaining)} IQD
                  </span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-8 border-t border-neutral-200 pt-3 text-center text-[10.5px] leading-5 text-neutral-500">
              {showEn && <p>{cfg.footerNoteEn}</p>}
              {showAr && <p dir="rtl">{cfg.footerNoteAr}</p>}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
