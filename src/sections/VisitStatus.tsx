import { motion } from 'framer-motion'
import { ArrowRightIcon } from '@/icons'
import { formatDate, formatTime } from '@/lib/format'
import { useEnter } from '@/lib/motion'
import { RESULT_STATUS_LABEL, type ResultStatus, type Visit } from '@/lib/types'

const STATUS_ORDER: ResultStatus[] = ['pending', 'in_progress', 'completed', 'delivered']

const STATUS_TEXT: Record<ResultStatus, string> = {
  pending: 'text-status-pending',
  in_progress: 'text-status-progress',
  completed: 'text-status-completed',
  delivered: 'text-status-delivered',
}

const STATUS_BORDER: Record<ResultStatus, string> = {
  pending: 'border-status-pending',
  in_progress: 'border-status-progress',
  completed: 'border-status-completed',
  delivered: 'border-status-delivered',
}

const STATUS_DOT: Record<ResultStatus, string> = {
  pending: 'bg-status-pending',
  in_progress: 'bg-status-progress',
  completed: 'bg-status-completed',
  delivered: 'bg-status-delivered',
}

export function StatusPill({ status }: { status: ResultStatus }) {
  return (
    <span
      className={`label-caps inline-flex items-center gap-2 border px-2.5 py-1 text-[0.62rem] ${STATUS_BORDER[status]} ${STATUS_TEXT[status]}`}
    >
      <span aria-hidden className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {RESULT_STATUS_LABEL[status]}
    </span>
  )
}

export function VisitStatus({ visit }: { visit: Visit }) {
  const enter = useEnter(0.12)
  const currentIndex = STATUS_ORDER.indexOf(visit.status)

  return (
    <motion.section
      aria-label="Result status and edit history"
      {...enter}
      className="grid border-t border-ink lg:grid-cols-[1.06fr_1fr]"
    >
      <div className="border-b border-rule px-4 py-6 md:px-6 lg:border-b-0 lg:border-r lg:pr-9">
        <h3 className="label-caps text-[0.7rem] text-ink-soft">Result Status</h3>

        <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-3">
          {STATUS_ORDER.map((status, i) => (
            <li key={status} className="flex items-center gap-2">
              <span className={i <= currentIndex ? '' : 'opacity-35'}>
                <StatusPill status={status} />
              </span>
              {i < STATUS_ORDER.length - 1 && (
                <ArrowRightIcon
                  className={`shrink-0 ${i < currentIndex ? 'text-ink-soft' : 'text-rule-soft'}`}
                />
              )}
            </li>
          ))}
        </ol>

        <dl className="mt-6">
          <div className="flex items-baseline justify-between gap-4 border-b border-rule py-2.5">
            <dt className="label-caps text-[0.66rem] text-ink-faint">Approved by</dt>
            <dd className="text-[0.98rem]">
              {visit.approvedBy ? (
                <>
                  {visit.approvedBy}
                  <span className="tabular ml-3 text-ink-soft">
                    {formatDate(visit.approvedAt ?? '')}
                  </span>
                </>
              ) : (
                <span className="text-ink-faint">Awaiting physician approval</span>
              )}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="label-caps text-[0.66rem] text-ink-faint">Result files</dt>
            <dd className="text-right text-[0.98rem]">
              {visit.files.length ? (
                <ul>
                  {visit.files.map((f) => (
                    <li key={f.id}>
                      <a
                        href={f.url}
                        className="underline decoration-rule-soft underline-offset-[3px] transition-colors hover:text-accent hover:decoration-accent"
                      >
                        {f.label}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <span className="text-ink-faint">No file uploaded</span>
              )}
            </dd>
          </div>
        </dl>
      </div>

      <div className="px-4 py-6 md:px-6 lg:pl-9">
        <h3 className="label-caps text-[0.7rem] text-ink-soft">Edit History</h3>
        <ol className="mt-3">
          {visit.history.map((entry, i) => (
            <li
              key={`${entry.at}-${i}`}
              className="border-b border-dotted border-rule-soft py-2.5 last:border-b-0"
            >
              <p className="text-[0.98rem] leading-snug">{entry.action}</p>
              <p className="label-caps mt-1 text-[0.62rem] text-ink-faint">
                {entry.byName} · PIN {entry.byPin.slice(0, 2)}•• ·{' '}
                <span className="tabular">
                  {formatDate(entry.at)} {formatTime(entry.at)}
                </span>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </motion.section>
  )
}
