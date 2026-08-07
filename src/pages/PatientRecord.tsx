import { useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { LabNav, Masthead } from '@/components/Masthead'
import { ReceiptSheet } from '@/components/ReceiptSheet'
import { PatientIdentity } from '@/sections/PatientIdentity'
import { OrderLedger } from '@/sections/OrderLedger'
import { StatusPill, VisitStatus } from '@/sections/VisitStatus'
import { formatDate } from '@/lib/format'
import { useLab } from '@/lib/store'

function VisitMargin() {
  const { visits, activeVisit, setActiveVisitId, patientOf } = useLab()
  const reduce = useReducedMotion()
  const others = visits.filter((v) => v.id !== activeVisit.id)

  return (
    <div className="flex flex-row items-baseline gap-5 px-4 pb-4 pt-5 md:px-6 lg:sticky lg:top-6 lg:block lg:px-0 lg:pr-6 lg:pt-8">
      <div className="shrink-0">
        <p className="label-caps text-[0.66rem] text-ink-soft">Visit No.</p>
        <motion.p
          key={activeVisit.visitNo}
          {...(reduce ? {} : { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.3 } })}
          className="tabular font-display text-[clamp(1.9rem,3vw,2.85rem)] leading-none text-accent"
        >
          {activeVisit.visitNo}
        </motion.p>
        <div className="mt-3 hidden lg:block">
          <StatusPill status={activeVisit.status} />
        </div>
      </div>

      <div className="lg:mt-7 lg:border-t lg:border-rule lg:pt-4">
        <p className="label-caps text-[0.6rem] text-ink-faint">Other visits</p>
        <ul className="mt-1.5 flex flex-row flex-wrap gap-x-4 gap-y-1 lg:mt-2 lg:flex-col lg:gap-0">
          {others.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => setActiveVisitId(v.id)}
                className="group flex w-full items-baseline gap-2 py-1 text-left transition-colors hover:text-accent lg:justify-between"
              >
                <span className="tabular text-[0.95rem]">{v.visitNo}</span>
                <span className="label-caps hidden text-[0.55rem] text-ink-faint transition-colors group-hover:text-accent lg:inline">
                  {patientOf(v).nameEn.split(' ')[0]}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

export default function PatientRecord() {
  const { activeVisit, patientOf } = useLab()
  const [receiptOpen, setReceiptOpen] = useState(false)
  const patient = patientOf(activeVisit)

  return (
    <div className="app-shell min-h-screen pb-16">
      <Masthead />

      <main className="page-pad">
        <div className="lg:grid lg:grid-cols-[10.3rem_minmax(0,1fr)]">
          {/* nav row */}
          <div aria-hidden className="hidden lg:block" />
          <div className="border-b border-ink lg:border-l lg:border-b-ink">
            <LabNav active="Patients" />
          </div>

          {/* record row */}
          <aside className="border-b border-rule lg:border-b-0">
            <VisitMargin />
          </aside>
          <article className="lg:border-l lg:border-ink">
            <PatientIdentity patient={patient} visit={activeVisit} />
            <OrderLedger visit={activeVisit} onIssueReceipt={() => setReceiptOpen(true)} />
            <VisitStatus visit={activeVisit} />
          </article>
        </div>

        <p className="label-caps mt-6 text-[0.6rem] text-ink-faint lg:pl-[10.3rem]">
          <span className="lg:pl-6">
            Record opened {formatDate(activeVisit.visitDate)} · All amounts calculated from manually
            entered prices
          </span>
        </p>
      </main>

      <ReceiptSheet
        open={receiptOpen}
        onClose={() => setReceiptOpen(false)}
        visit={activeVisit}
        patient={patient}
      />
    </div>
  )
}
