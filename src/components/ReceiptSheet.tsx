import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CloseIcon, PrintIcon } from '@/icons'
import { currencyLabel, formatAmount, formatDate, formatTime, visitTotals } from '@/lib/format'
import { useOverlayMotion } from '@/lib/motion'
import { useLab } from '@/lib/store'
import type { Patient, Visit } from '@/lib/types'

function SheetRow({
  name,
  nameAr,
  amount,
}: {
  name: string
  nameAr: string
  amount: string
}) {
  return (
    <tr className="border-b border-dotted border-rule-soft">
      <td className="py-[0.42rem] pr-3 align-top text-[0.82rem] leading-snug">
        {name}
        <span lang="ar" className="arabic ml-2 text-[0.82rem] text-ink-soft">
          {nameAr}
        </span>
      </td>
      <td className="tabular py-[0.42rem] text-right align-top text-[0.82rem]">{amount}</td>
    </tr>
  )
}

export function ReceiptSheet({
  open,
  onClose,
  visit,
  patient,
}: {
  open: boolean
  onClose: () => void
  visit: Visit
  patient: Patient
}) {
  const { currency, patients, visits, operator } = useLab()
  const { scrim, panel } = useOverlayMotion()
  const [includeFamily, setIncludeFamily] = useState(false)
  const unit = currencyLabel(currency)
  const totals = visitTotals(visit)
  const billable = visit.orders.filter((o) => !o.cancelled)
  const receiptNo = visit.payments.at(-1)?.receiptNo ?? '—'

  const family = patients.filter(
    (p) => p.relatedTo === patient.id || (patient.relatedTo && p.id === patient.relatedTo),
  )

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    document.body.classList.add('printing-receipt')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      document.body.classList.remove('printing-receipt')
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="receipt-overlay fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/85 px-4 py-8 backdrop-blur-[3px]"
          {...scrim}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Receipt preview"
        >
          <motion.div
            className="w-full max-w-[210mm]"
            {...panel}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="no-print mb-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2.5 text-paper">
                <input
                  type="checkbox"
                  checked={includeFamily}
                  onChange={(e) => setIncludeFamily(e.target.checked)}
                  className="h-4 w-4 accent-[#8C231A]"
                />
                <span className="label-caps text-[0.66rem]">Include family members</span>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="label-caps inline-flex items-center gap-2 border border-paper px-4 py-2 text-[0.66rem] text-paper transition-colors hover:bg-paper hover:text-ink"
                >
                  <PrintIcon />
                  Print A4
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close receipt preview"
                  className="inline-flex h-9 w-9 items-center justify-center border border-paper text-paper transition-colors hover:bg-paper hover:text-ink"
                >
                  <CloseIcon />
                </button>
              </div>
            </div>

            {/* A4 sheet — single page */}
            <article className="receipt-sheet mx-auto flex w-full min-h-[297mm] flex-col bg-[#FBF7EE] px-[14mm] py-[13mm] text-ink shadow-[0_18px_50px_rgba(23,19,16,0.35)]">
              <header className="flex items-start justify-between gap-6 border-b-[2px] border-ink pb-3">
                <div>
                  <p className="font-display text-[1.45rem] font-bold leading-none tracking-[-0.01em]">
                    Pioneer Medical Laboratory
                  </p>
                  <p lang="ar" className="arabic mt-1 text-[1.05rem] leading-none">
                    مختبر بايونير الطبي
                  </p>
                </div>
                <div className="text-right">
                  <p className="label-caps text-[0.6rem] text-ink-faint">Official Receipt</p>
                  <p className="tabular mt-1 text-[0.95rem]">{receiptNo}</p>
                </div>
              </header>

              <section className="grid grid-cols-2 gap-x-8 gap-y-1.5 py-3.5">
                {(
                  [
                    ['Patient', `${patient.nameEn} ${patient.familyName}`],
                    ['Patient Code', patient.id],
                    ['Date of Birth', formatDate(patient.dateOfBirth)],
                    ['Visit No.', visit.visitNo],
                    [
                      'Visit Date',
                      `${formatDate(visit.visitDate)}  ${formatTime(visit.visitDate)}`,
                    ],
                    ['Referring Physician', visit.referringDoctor],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label} className="flex items-baseline gap-2">
                    <span className="label-caps w-[7.3rem] shrink-0 text-[0.58rem] text-ink-faint">
                      {label}
                    </span>
                    <span className="tabular text-[0.85rem]">{value}</span>
                  </div>
                ))}
                <div className="col-span-2 flex items-baseline gap-2">
                  <span className="label-caps w-[7.3rem] shrink-0 text-[0.58rem] text-ink-faint">
                    Name (Arabic)
                  </span>
                  <span lang="ar" className="arabic text-[1rem]">
                    {patient.nameAr} {patient.familyNameAr}
                  </span>
                </div>
              </section>

              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-y border-ink">
                    <th className="label-caps py-2 text-left text-[0.6rem] text-ink-soft">
                      Test Name
                    </th>
                    <th className="label-caps py-2 text-right text-[0.6rem] text-ink-soft">
                      Amount ({unit})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {billable.map((o) => (
                    <SheetRow
                      key={o.id}
                      name={o.name}
                      nameAr={o.nameAr}
                      amount={formatAmount(o.priceUsd, currency)}
                    />
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink">
                    <th className="label-caps py-2 text-left text-[0.62rem]">Total</th>
                    <td className="tabular py-2 text-right text-[0.88rem]">
                      {formatAmount(totals.priced, currency)}
                    </td>
                  </tr>
                  <tr>
                    <th className="label-caps py-1 text-left text-[0.62rem] font-normal text-ink-soft">
                      Paid
                    </th>
                    <td className="tabular py-1 text-right text-[0.88rem]">
                      {formatAmount(totals.paid, currency)}
                    </td>
                  </tr>
                  <tr className="border-t border-rule">
                    <th className="label-caps py-2 text-left text-[0.66rem]">Remaining Balance</th>
                    <td className="tabular py-2 text-right text-[1.15rem] leading-none text-accent">
                      {formatAmount(totals.balance, currency)}
                    </td>
                  </tr>
                </tfoot>
              </table>

              {includeFamily && family.length > 0 && (
                <section className="mt-4 border-t border-dotted border-rule-soft pt-3">
                  <h4 className="label-caps text-[0.6rem] text-ink-faint">Family Members</h4>
                  <ul className="mt-1.5">
                    {family.map((f) => {
                      const fv = visits.find((v) => v.patientId === f.id)
                      const ft = fv ? visitTotals(fv) : null
                      return (
                        <li
                          key={f.id}
                          className="flex items-baseline justify-between gap-4 border-b border-dotted border-rule-soft py-1.5 last:border-b-0"
                        >
                          <span className="text-[0.82rem]">
                            {f.nameEn} {f.familyName}
                            <span className="label-caps ml-2 text-[0.55rem] text-ink-faint">
                              {f.relation ?? 'Related'}
                            </span>
                          </span>
                          <span className="tabular text-[0.82rem]">
                            {ft ? formatAmount(ft.balance, currency) : '—'}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              <footer className="mt-auto flex items-end justify-between gap-8 border-t border-ink pt-3">
                <p className="label-caps text-[0.58rem] leading-[1.6] text-ink-faint">
                  Issued by {operator.name}
                  <br />
                  1 USD = 1,480 IQD · Cancelled tests excluded
                </p>
                <div className="w-[46mm] border-t border-rule pt-1.5 text-center">
                  <span className="label-caps text-[0.55rem] text-ink-faint">
                    Authorised Signature
                  </span>
                </div>
              </footer>
            </article>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
