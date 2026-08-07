import { USD_TO_IQD, type Currency, type Visit } from './types'

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

/** "14 Mar 1985" — the date form used throughout the ledger. */
export function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** "09:15 AM" */
export function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  let h = d.getHours()
  const m = String(d.getMinutes()).padStart(2, '0')
  const suffix = h >= 12 ? 'PM' : 'AM'
  h = h % 12 || 12
  return `${String(h).padStart(2, '0')}:${m} ${suffix}`
}

export function toIqd(usd: number): number {
  return usd * USD_TO_IQD
}

/** Ledger amounts: two decimals in USD, whole dinars in IQD. */
export function formatAmount(usd: number, currency: Currency): string {
  const value = currency === 'USD' ? usd : toIqd(usd)
  return value.toLocaleString('en-US', {
    minimumFractionDigits: currency === 'USD' ? 2 : 0,
    maximumFractionDigits: currency === 'USD' ? 2 : 0,
  })
}

export function currencyLabel(currency: Currency): string {
  return currency === 'USD' ? 'USD' : 'IQD'
}

/** Patient ID: PMP + visit date (yyyymmdd) + unique sequence, no separators. */
export function buildPatientId(visitDate: string, sequence: number): string {
  const d = new Date(visitDate)
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(
    d.getDate(),
  ).padStart(2, '0')}`
  return `PMP${stamp}${String(sequence).padStart(6, '0')}`
}

const activeOrders = (visit: Visit) => visit.orders.filter((o) => !o.cancelled)

export function visitTotals(visit: Visit) {
  const orders = activeOrders(visit)
  const priced = orders.reduce((sum, o) => sum + o.priceUsd, 0)
  const paid = orders.reduce((sum, o) => sum + o.paidUsd, 0)
  const refunded = visit.orders.reduce((sum, o) => sum + (o.refundUsd ?? 0), 0)
  return {
    priced,
    paid,
    balance: Math.max(0, priced - paid),
    refunded,
    /** Suppliers are not charged for orders whose manual price is zero. */
    supplierPayable: orders
      .filter((o) => o.priceUsd > 0)
      .reduce((sum, o) => sum + o.supplierCostUsd, 0),
  }
}

export function profitOf(visit: Visit) {
  const { paid, supplierPayable } = visitTotals(visit)
  return paid - supplierPayable
}
