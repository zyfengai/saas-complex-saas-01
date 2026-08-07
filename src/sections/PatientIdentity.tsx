import { motion } from 'framer-motion'
import { formatDate, formatTime } from '@/lib/format'
import { useEnter } from '@/lib/motion'
import type { Patient, Visit } from '@/lib/types'

function Row({
  label,
  children,
  last = false,
}: {
  label: string
  children: React.ReactNode
  last?: boolean
}) {
  return (
    <div
      className={`grid grid-cols-[minmax(0,7.2rem)_0.55rem_1fr] items-baseline gap-x-2 py-[0.72rem] md:grid-cols-[minmax(0,11.4rem)_0.65rem_1fr] ${
        last ? '' : 'border-b border-rule'
      }`}
    >
      <dt className="label-caps text-[0.66rem] text-ink-soft md:text-[0.7rem]">{label}</dt>
      <span aria-hidden className="text-ink-faint">
        :
      </span>
      <dd className="tabular text-[clamp(0.95rem,1.25vw,1.2rem)] leading-tight break-words text-ink [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  )
}

export function PatientIdentity({ patient, visit }: { patient: Patient; visit: Visit }) {
  const enter = useEnter(0, 10)
  const fullEn = `${patient.nameEn} ${patient.familyName}`.trim()
  const fullAr = `${patient.nameAr} ${patient.familyNameAr}`.trim()

  return (
    <motion.section
      aria-label="Patient identity"
      {...enter}
      className="grid gap-x-8 gap-y-7 border-b border-ink px-4 py-7 md:px-6 lg:grid-cols-[1.06fr_1fr] lg:gap-x-0 lg:py-8"
    >
      <div className="lg:pr-9">
        <h2 className="font-display text-[clamp(1.75rem,3.62vw,3.45rem)] font-normal leading-[1.04] tracking-[-0.018em] break-words">
          {fullEn}
        </h2>
        <p
          lang="ar"
          className="arabic mt-1 text-left text-[clamp(1.85rem,4.1vw,3.95rem)] font-medium leading-[1.32] tracking-normal lg:text-right"
        >
          {fullAr}
        </p>
      </div>

      <dl className="lg:border-l lg:border-rule lg:pl-9">
        <Row label="Date of Birth">{formatDate(patient.dateOfBirth)}</Row>
        <Row label="Visit Date">
          <span className="inline-flex flex-wrap items-baseline gap-x-8 gap-y-1">
            <span>{formatDate(visit.visitDate)}</span>
            <span className="text-ink-soft">{formatTime(visit.visitDate)}</span>
          </span>
        </Row>
        <Row label="Referring Physician">{visit.referringDoctor}</Row>
        <Row label="Patient Code" last>
          {patient.id}
        </Row>
      </dl>
    </motion.section>
  )
}
