import { motion } from 'framer-motion'
import { ReceiptIcon } from '@/icons'
import { currencyLabel, formatAmount, visitTotals } from '@/lib/format'
import { useEnter } from '@/lib/motion'
import { useLab } from '@/lib/store'
import type { Currency, TestOrder, Visit } from '@/lib/types'

function CurrencyToggle({
  currency,
  onChange,
}: {
  currency: Currency
  onChange: (c: Currency) => void
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="label-caps text-[0.65rem] text-ink-faint">Currency</span>
      <div className="flex items-center border border-rule">
        {(['USD', 'IQD'] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => onChange(c)}
            aria-pressed={currency === c}
            className={`label-caps px-3 py-1.5 text-[0.65rem] transition-colors duration-150 ${
              currency === c
                ? 'bg-ink text-paper'
                : 'text-ink-soft hover:bg-paper-sunk hover:text-ink'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <span className="label-caps hidden text-[0.6rem] text-ink-faint sm:inline">
        1 USD = 1,480 IQD
      </span>
    </div>
  )
}

function CancelledTag() {
  return (
    <span className="label-caps ml-2 border border-accent px-1.5 py-px align-middle text-[0.55rem] text-accent">
      Cancelled
    </span>
  )
}

function Amount({
  usd,
  currency,
  muted = false,
}: {
  usd: number
  currency: Currency
  muted?: boolean
}) {
  return (
    <span className={`tabular ${muted ? 'text-ink-faint' : ''}`}>{formatAmount(usd, currency)}</span>
  )
}

function MobileRow({ order, currency }: { order: TestOrder; currency: Currency }) {
  const balance = order.cancelled ? 0 : Math.max(0, order.priceUsd - order.paidUsd)
  return (
    <li className="border-b border-dotted border-rule-soft px-4 py-3.5 last:border-b-0">
      <p className={`text-[1.02rem] leading-snug ${order.cancelled ? 'text-ink-faint' : ''}`}>
        <span className={order.cancelled ? 'line-through' : ''}>{order.name}</span>
        {order.cancelled && <CancelledTag />}
      </p>
      <p className="mt-0.5 text-[0.85rem] text-ink-soft">{order.provider}</p>
      <div className="mt-2.5 grid grid-cols-3 gap-2">
        {(
          [
            ['Price', order.priceUsd],
            ['Paid', order.paidUsd],
            ['Balance', balance],
          ] as const
        ).map(([label, value]) => (
          <div key={label}>
            <p className="label-caps text-[0.58rem] text-ink-faint">{label}</p>
            <p
              className={`tabular mt-0.5 text-[0.95rem] ${
                label === 'Balance' && value > 0 ? 'text-accent' : ''
              }`}
            >
              {formatAmount(value, currency)}
            </p>
          </div>
        ))}
      </div>
    </li>
  )
}

export function OrderLedger({ visit, onIssueReceipt }: { visit: Visit; onIssueReceipt: () => void }) {
  const { currency, setCurrency } = useLab()
  const enter = useEnter(0.06)
  const totals = visitTotals(visit)
  const unit = currencyLabel(currency)

  return (
    <motion.section
      aria-label="Ordered tests"
      {...enter}
    >
      {/* Desktop ledger */}
      <table className="hidden w-full border-collapse md:table">
        <colgroup>
          <col className="w-[30%]" />
          <col className="w-[26%]" />
          <col className="w-[15%]" />
          <col className="w-[14%]" />
          <col className="w-[15%]" />
        </colgroup>
        <thead>
          <tr className="border-b border-ink">
            <th scope="col" className="label-caps px-3 py-3.5 text-left text-[0.7rem] lg:px-6 text-ink-soft">
              Test Name
            </th>
            <th
              scope="col"
              className="label-caps border-l border-rule px-3 py-3.5 text-left text-[0.7rem] lg:px-6 text-ink-soft"
            >
              Provider
            </th>
            <th
              scope="col"
              className="label-caps border-l border-rule px-3 py-3.5 text-right text-[0.7rem] lg:px-6 text-ink-soft"
            >
              Price ({unit})
            </th>
            <th
              scope="col"
              className="label-caps border-l border-rule px-3 py-3.5 text-right text-[0.7rem] lg:px-6 text-ink-soft"
            >
              Paid ({unit})
            </th>
            <th
              scope="col"
              className="label-caps border-l border-rule px-3 py-3.5 text-right text-[0.7rem] lg:px-6 text-ink-soft"
            >
              Balance ({unit})
            </th>
          </tr>
        </thead>
        <tbody>
          {visit.orders.map((order) => {
            const balance = order.cancelled ? 0 : Math.max(0, order.priceUsd - order.paidUsd)
            return (
              <tr
                key={order.id}
                className="border-b border-dotted border-rule-soft transition-colors duration-150 hover:bg-paper-sunk/70"
              >
                <td
                  className={`px-3 py-[0.85rem] text-[1.05rem] lg:px-6 leading-snug ${
                    order.cancelled ? 'text-ink-faint' : ''
                  }`}
                >
                  <span className={order.cancelled ? 'line-through' : ''}>{order.name}</span>
                  {order.cancelled && <CancelledTag />}
                </td>
                <td
                  className={`border-l border-rule px-3 py-[0.85rem] text-[1.05rem] lg:px-6 leading-snug ${
                    order.cancelled ? 'text-ink-faint' : ''
                  }`}
                >
                  {order.provider}
                </td>
                <td className="border-l border-rule px-3 py-[0.85rem] text-right text-[1.05rem] lg:px-6">
                  <Amount usd={order.priceUsd} currency={currency} muted={order.cancelled} />
                </td>
                <td className="border-l border-rule px-3 py-[0.85rem] text-right text-[1.05rem] lg:px-6">
                  <Amount usd={order.paidUsd} currency={currency} muted={order.cancelled} />
                </td>
                <td
                  className={`border-l border-rule px-3 py-[0.85rem] text-right text-[1.05rem] lg:px-6 ${
                    balance > 0 ? 'text-accent' : ''
                  }`}
                >
                  <Amount usd={balance} currency={currency} muted={order.cancelled} />
                </td>
              </tr>
            )
          })}
        </tbody>
        <tfoot>
          <tr className="border-t border-ink">
            <th scope="row" className="label-caps px-3 py-4 text-left text-[0.72rem] lg:px-6 text-ink">
              Total
            </th>
            <td className="border-l border-rule" />
            <td className="border-l border-rule px-3 py-4 text-right text-[1.05rem] lg:px-6">
              <Amount usd={totals.priced} currency={currency} />
            </td>
            <td className="border-l border-rule px-3 py-4 text-right text-[1.05rem] lg:px-6">
              <Amount usd={totals.paid} currency={currency} />
            </td>
            <td className="border-l border-rule px-3 py-4 text-right lg:px-6">
              <span className="tabular text-[clamp(1.1rem,1.7vw,1.6rem)] leading-none text-accent">
                {formatAmount(totals.balance, currency)}
              </span>
            </td>
          </tr>
        </tfoot>
      </table>

      {/* Mobile ledger */}
      <div className="md:hidden">
        <p className="label-caps border-b border-ink px-4 py-3 text-[0.68rem] text-ink-soft">
          Ordered Tests · {unit}
        </p>
        <ul>
          {visit.orders.map((order) => (
            <MobileRow key={order.id} order={order} currency={currency} />
          ))}
        </ul>
        <dl className="border-t border-ink px-4 py-4">
          <div className="flex items-baseline justify-between py-1">
            <dt className="label-caps text-[0.68rem] text-ink-soft">Total Price</dt>
            <dd className="tabular text-[1.05rem]">{formatAmount(totals.priced, currency)}</dd>
          </div>
          <div className="flex items-baseline justify-between py-1">
            <dt className="label-caps text-[0.68rem] text-ink-soft">Total Paid</dt>
            <dd className="tabular text-[1.05rem]">{formatAmount(totals.paid, currency)}</dd>
          </div>
          <div className="mt-1 flex items-baseline justify-between border-t border-rule pt-2.5">
            <dt className="label-caps text-[0.72rem]">Balance</dt>
            <dd className="tabular text-[1.5rem] leading-none text-accent">
              {formatAmount(totals.balance, currency)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Action row */}
      <div className="flex flex-col gap-4 border-t border-rule px-4 py-5 md:flex-row md:items-center md:justify-between md:px-6 md:py-6">
        <CurrencyToggle currency={currency} onChange={setCurrency} />
        <button
          type="button"
          onClick={onIssueReceipt}
          className="label-caps group inline-flex items-center justify-center gap-3 border border-accent px-6 py-3 text-[0.78rem] text-accent transition-colors duration-200 hover:bg-accent hover:text-paper md:px-7"
        >
          <ReceiptIcon className="shrink-0" />
          Issue Receipt
        </button>
      </div>
    </motion.section>
  )
}
