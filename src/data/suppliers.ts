import type { Patient, VisitTestItem } from "./patients"

/** A payment made to a referral (supplier) lab for one test of one patient visit. */
export interface SupplierPayment {
  id: string
  patientFileNo: string
  visitDate: string
  /** Matches VisitTestItem.nameEn — the referral test this payment settles. */
  testNameEn: string
  testNameAr: string
  provider: string
  amountIqd: number
  date: string
  receiptNo: string
  recordedBy: string
  createdAt: string
}

/** One settlement row: a referral test charged to a patient and owed to a lab. */
export interface SettlementRow {
  patientFileNo: string
  patientNameEn: string
  visitDate: string
  testNameEn: string
  testNameAr: string
  provider: string
  /** What the patient actually paid for this test (manual price). */
  patientPriceIqd: number
  /** Lab-to-lab cost owed to the supplier. */
  payableIqd: number
  paidIqd: number
  unpaidIqd: number
  /** patientPrice - payable. Only surfaced to super admins. */
  profitIqd: number
}

const KEY = "alshifa.supplierPayments.v1"

export function loadSupplierPayments(): SupplierPayment[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as SupplierPayment[]
  } catch {
    /* fall through */
  }
  return []
}

export function saveSupplierPayments(payments: SupplierPayment[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(payments))
  } catch {
    /* storage full or unavailable */
  }
}

export function addSupplierPayment(
  payments: SupplierPayment[],
  entry: Omit<SupplierPayment, "id" | "createdAt">,
): SupplierPayment[] {
  const record: SupplierPayment = {
    ...entry,
    id: `SP${Date.now()}${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
  }
  const next = [...payments, record]
  saveSupplierPayments(next)
  return next
}

/**
 * Whether a visit item is a billable referral line for supplier settlement.
 * Referral items only; cancelled lines never settle; a manual patient price of
 * zero means the line is the free second half of a couple's DUO test and must
 * not be counted again toward supplier cost or profit.
 */
export function isSettleableReferral(item: VisitTestItem): boolean {
  if (item.cancelled) return false
  if (item.type !== "referral") return false
  if (item.priceIqd <= 0) return false
  return true
}

/** Build settlement rows from all patient visits plus recorded supplier payments. */
export function buildSettlement(patients: Patient[], payments: SupplierPayment[]): SettlementRow[] {
  const rows: SettlementRow[] = []
  for (const p of patients) {
    for (const visit of p.visits) {
      for (const item of visit.items ?? []) {
        if (!isSettleableReferral(item)) continue
        const payable = item.labPriceIqd ?? 0
        const paid = payments
          .filter(
            (sp) =>
              sp.patientFileNo === p.fileNo &&
              sp.visitDate === visit.date &&
              sp.testNameEn === item.nameEn,
          )
          .reduce((sum, sp) => sum + sp.amountIqd, 0)
        rows.push({
          patientFileNo: p.fileNo,
          patientNameEn: [p.firstNameEn, p.lastNameEn].filter(Boolean).join(" "),
          visitDate: visit.date,
          testNameEn: item.nameEn,
          testNameAr: item.nameAr,
          provider: item.provider ?? "-",
          patientPriceIqd: item.priceIqd,
          payableIqd: payable,
          paidIqd: paid,
          unpaidIqd: Math.max(0, payable - paid),
          profitIqd: item.priceIqd - payable,
        })
      }
    }
  }
  return rows.sort((a, b) => Date.parse(b.visitDate) - Date.parse(a.visitDate))
}

export function formatIqd(n: number): string {
  return n.toLocaleString("en-US", { maximumFractionDigits: 0 })
}
