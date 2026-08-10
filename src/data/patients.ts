import type { TestType } from "./tests"

/** How the money for a cancelled test is handled. */
export type RefundMode = "full" | "partial" | "credit"

export interface CancellationRecord {
  date: string
  /** Required: why the test was cancelled. */
  reason: string
  mode: RefundMode
  /** Cash returned to the patient (full/partial) or amount kept as credit. */
  amountIqd: number
  by: string
}

/** A single test line inside a visit. Cancelled items are kept on record
 *  but must never appear on receipts or be charged. */
export interface VisitTestItem {
  nameEn: string
  nameAr: string
  priceIqd: number
  cancelled?: boolean
  /** Present when the item was cancelled after the visit was saved. */
  cancellation?: CancellationRecord
  /** Internal vs referral, snapshotted from the catalog at order time. */
  type?: TestType
  /** Referral lab / provider name, snapshotted at order time. */
  provider?: string
  /** Lab-to-lab cost in IQD owed to the referral lab (0 for internal tests). */
  labPriceIqd?: number
}

export interface PatientVisit {
  date: string
  tests: string
  orderedBy: string
  status: "Completed" | "In Progress" | "Pending"
  items?: VisitTestItem[]
}

export interface Payment {
  date: string
  receiptNo: string
  amount: number
  method: "Cash" | "Card" | "Insurance"
}

/** Soft-delete marker. Present only on patients moved to the recycle bin. */
export interface DeletionStamp {
  at: string
  byUserId: string
  byName: string
}

export interface Patient {
  /** Format: PMP + YYYYMMDD + running number, e.g. PMP2025051900007. No separators. */
  fileNo: string
  /** When set, this record is a family member of the main patient with this file number. */
  parentFileNo?: string
  firstNameAr: string
  lastNameAr: string
  firstNameEn: string
  lastNameEn: string
  motherName: string
  spouseName: string
  dob: string
  visitDate: string
  referredBy: string
  gender: "Male" | "Female"
  mobile: string
  email: string
  address: string
  bloodGroup: string
  nationalId: string
  occupation: string
  allergies: string
  notes: string
  totalCharged: number
  payments: Payment[]
  visits: PatientVisit[]
  /** Present once a normal ("soft") delete has moved this record to the recycle bin. */
  deletion?: DeletionStamp
}

/** Patients visible in day-to-day registry, search, and reporting views. */
export function activePatients(all: Patient[]): Patient[] {
  return all.filter((p) => !p.deletion)
}

/** Recycle-bin contents: only Admin Ibrahim (super admin) may view these. */
export function deletedPatients(all: Patient[]): Patient[] {
  return all.filter((p) => !!p.deletion)
}

/**
 * Normal ("soft") delete: moves the patient — and any family members registered
 * under them — to the recycle bin instead of erasing data. Reversible via
 * restorePatient. Only a permanent delete (super admin only) removes data for good.
 */
export function softDeletePatient(all: Patient[], fileNo: string, by: { id: string; name: string }): Patient[] {
  const stamp: DeletionStamp = { at: new Date().toISOString(), byUserId: by.id, byName: by.name }
  return all.map((p) => (p.fileNo === fileNo || p.parentFileNo === fileNo ? { ...p, deletion: stamp } : p))
}

export function restorePatient(all: Patient[], fileNo: string): Patient[] {
  return all.map((p) => {
    if (p.fileNo !== fileNo) return p
    const next = { ...p }
    delete next.deletion
    return next
  })
}

/** Irreversibly erases the record. Restricted to the super admin in the UI. */
export function permanentlyDeletePatient(all: Patient[], fileNo: string): Patient[] {
  return all.filter((p) => p.fileNo !== fileNo)
}

export function totalPaid(p: Patient): number {
  return p.payments.reduce((sum, pay) => sum + pay.amount, 0)
}

/** Cash refunds handed back so far (credit-mode cancellations pay out nothing). */
export function cashRefundedTotal(p: Patient): number {
  let sum = 0
  for (const v of p.visits) {
    for (const item of v.items ?? []) {
      if (item.cancellation && item.cancellation.mode !== "credit") sum += item.cancellation.amountIqd
    }
  }
  return sum
}

/** All cancellation records across visits, newest visit first. */
export function cancellationRecords(p: Patient): { item: VisitTestItem; visitDate: string; record: CancellationRecord }[] {
  const out: { item: VisitTestItem; visitDate: string; record: CancellationRecord }[] = []
  for (const v of p.visits) {
    for (const item of v.items ?? []) {
      if (item.cancellation) out.push({ item, visitDate: v.date, record: item.cancellation })
    }
  }
  return out
}

/** Cash that can still be refunded: never more than was actually collected. */
export function refundableCash(p: Patient): number {
  return Math.max(0, totalPaid(p) - cashRefundedTotal(p))
}

export function netPaid(p: Patient): number {
  return totalPaid(p) - cashRefundedTotal(p)
}

export function balanceDue(p: Patient): number {
  return Math.max(0, p.totalCharged - netPaid(p))
}

/** Money the lab owes the patient on account (overpayment kept as credit). */
export function creditBalance(p: Patient): number {
  return Math.max(0, netPaid(p) - p.totalCharged)
}

/**
 * Cancel one visit item after the fact: records the reason and refund handling,
 * removes the item's price from the patient's charges, and thereby drops it
 * from receipts and supplier settlement. Returns a new patient object.
 */
export function applyCancellation(
  p: Patient,
  visitIdx: number,
  itemIdx: number,
  record: CancellationRecord,
): Patient {
  const visits = p.visits.map((v, vi) => {
    if (vi !== visitIdx) return v
    const items = (v.items ?? []).map((item, ii) =>
      ii === itemIdx ? { ...item, cancelled: true, cancellation: record } : item,
    )
    return { ...v, items }
  })
  const item = p.visits[visitIdx]?.items?.[itemIdx]
  const charged = item && !item.cancelled ? item.priceIqd : 0
  return { ...p, visits, totalCharged: Math.max(0, p.totalCharged - charged) }
}

/**
 * Delete one visit item entirely: its charge (if still active) comes off the
 * patient's total and the line disappears from supplier settlement, leaving
 * every other item untouched. Returns a new patient object.
 */
export function removeVisitItem(p: Patient, visitIdx: number, itemIdx: number): Patient {
  const item = p.visits[visitIdx]?.items?.[itemIdx]
  if (!item) return p
  const visits = p.visits.map((v, vi) => {
    if (vi !== visitIdx) return v
    const items = (v.items ?? []).filter((_, ii) => ii !== itemIdx)
    const active = items.filter((i) => !i.cancelled)
    return { ...v, items, tests: active.map((i) => i.nameEn).join(", ") }
  })
  const charged = item.cancelled ? 0 : item.priceIqd
  return { ...p, visits, totalCharged: Math.max(0, p.totalCharged - charged) }
}

export function fullNameEn(p: Patient): string {
  return [p.firstNameEn, p.lastNameEn].filter(Boolean).join(" ")
}

export function fullNameAr(p: Patient): string {
  return [p.firstNameAr, p.lastNameAr].filter(Boolean).join(" ")
}

/** Direct family members registered under the given main patient. */
export function familyMembers(all: Patient[], mainFileNo: string): Patient[] {
  return all.filter((p) => p.parentFileNo === mainFileNo)
}

/** The main (head-of-family) patient for any patient record. */
export function mainPatient(all: Patient[], p: Patient): Patient {
  if (!p.parentFileNo) return p
  return all.find((x) => x.fileNo === p.parentFileNo) ?? p
}

/** Generate the next patient file number: PMP + date (YYYYMMDD) + 5-digit unique number. */
export function generateFileNo(visitDate: string, existing: Patient[]): string {
  const d = new Date(visitDate)
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, "0")
  const dd = String(d.getDate()).padStart(2, "0")
  const prefix = `PMP${yyyy}${mm}${dd}`
  const maxSeq = existing
    .filter((p) => p.fileNo.startsWith(prefix))
    .map((p) => Number(p.fileNo.slice(prefix.length)) || 0)
    .reduce((m, n) => Math.max(m, n), 0)
  return `${prefix}${String(maxSeq + 1).padStart(5, "0")}`
}

const PATIENTS_KEY = "alshifa.patients.v1"

/** Patients are persisted in localStorage so registry edits survive reloads
 *  and stay consistent with the results page. Seeds from PATIENTS once. */
export function loadPatients(): Patient[] {
  try {
    const raw = localStorage.getItem(PATIENTS_KEY)
    if (raw) return JSON.parse(raw) as Patient[]
  } catch {
    /* fall through */
  }
  return PATIENTS
}

export function savePatients(patients: Patient[]) {
  try {
    localStorage.setItem(PATIENTS_KEY, JSON.stringify(patients))
  } catch {
    /* storage full or unavailable — in-memory state still works */
  }
}

export const PATIENTS: Patient[] = [
  {
    fileNo: "PMP2025051900007",
    firstNameEn: "Omar",
    lastNameEn: "Abdo",
    firstNameAr: "عمر",
    lastNameAr: "عبده",
    motherName: "Amina Saleh",
    spouseName: "-",
    dob: "May 03, 1983",
    visitDate: "May 19, 2025",
    referredBy: "Dr. Samer Al-Mutairi",
    gender: "Male",
    mobile: "+966 55 123 4567",
    email: "omar.abdo@example.com",
    address: "Al Nahda Dist., Jeddah, KSA",
    bloodGroup: "O+",
    nationalId: "1082736451",
    occupation: "Engineer",
    allergies: "Penicillin",
    notes: "Fasting required for lipid profile.",
    totalCharged: 30000,
    payments: [
      { date: "May 19, 2025", receiptNo: "RCP-20250519-0031", amount: 25000, method: "Cash" },
    ],
    visits: [
      {
        date: "May 19, 2025",
        tests: "CBC, HbA1c, Lipid Profile",
        orderedBy: "Dr. Samer Al-Mutairi",
        status: "Completed",
        items: [
          { nameEn: "Complete Blood Count (CBC)", nameAr: "صورة دم كاملة", priceIqd: 8000, type: "internal", provider: "PMP In-house Lab", labPriceIqd: 0 },
          { nameEn: "HbA1c", nameAr: "الهيموغلوبين السكري", priceIqd: 15000, type: "referral", provider: "Al-Razi Reference Lab", labPriceIqd: 12000 },
          { nameEn: "Lipid Profile", nameAr: "تحليل الدهون", priceIqd: 14000, cancelled: true, type: "referral", provider: "Al-Razi Reference Lab", labPriceIqd: 10500 },
        ],
      },
      { date: "Feb 11, 2025", tests: "Fasting Glucose", orderedBy: "Dr. Samer Al-Mutairi", status: "Completed" },
    ],
  },
  {
    fileNo: "PMP2025051800003",
    firstNameEn: "Noor",
    lastNameEn: "Saeed",
    firstNameAr: "نور",
    lastNameAr: "سعيد",
    motherName: "Huda Al-Ansari",
    spouseName: "-",
    dob: "Sep 19, 1994",
    visitDate: "May 18, 2025",
    referredBy: "Dr. Samer Al-Mutairi",
    gender: "Female",
    mobile: "+966 54 802 9931",
    email: "noor.saeed@example.com",
    address: "Al Rawdah Dist., Jeddah, KSA",
    bloodGroup: "AB+",
    nationalId: "1091827364",
    occupation: "Accountant",
    allergies: "None recorded",
    notes: "-",
    totalCharged: 0,
    payments: [],
    visits: [{ date: "May 18, 2025", tests: "Vitamin D, CBC", orderedBy: "Dr. Samer Al-Mutairi", status: "In Progress" }],
  },
  {
    fileNo: "PMP2025051500012",
    firstNameEn: "Khalid",
    lastNameEn: "Al-Qahtani",
    firstNameAr: "خالد",
    lastNameAr: "القحطاني",
    motherName: "Munira Al-Dossari",
    spouseName: "Salwa Al-Harbi",
    dob: "Jan 08, 1974",
    visitDate: "May 15, 2025",
    referredBy: "Dr. Samer Al-Mutairi",
    gender: "Male",
    mobile: "+966 56 441 7723",
    email: "khalid.qahtani@example.com",
    address: "Al Faisaliyah, Riyadh, KSA",
    bloodGroup: "A-",
    nationalId: "1027461839",
    occupation: "Retired",
    allergies: "Sulfa drugs",
    notes: "Diabetic, monitor HbA1c quarterly.",
    totalCharged: 48000,
    payments: [{ date: "May 15, 2025", receiptNo: "RCP-20250515-0018", amount: 24000, method: "Card" }],
    visits: [
      { date: "May 15, 2025", tests: "HbA1c, Lipid Profile, Kidney Function", orderedBy: "Dr. Samer Al-Mutairi", status: "Pending" },
    ],
  },
  {
    fileNo: "PMP2025050200009",
    firstNameEn: "Fatima",
    lastNameEn: "Rahman",
    firstNameAr: "فاطمة",
    lastNameAr: "الرحمن",
    motherName: "Layla Ibrahim",
    spouseName: "Yousef Rahman",
    dob: "Mar 02, 1996",
    visitDate: "May 02, 2025",
    referredBy: "Self-referred",
    gender: "Female",
    mobile: "+966 50 774 1120",
    email: "fatima.rahman@example.com",
    address: "Al Naseem Dist., Riyadh, KSA",
    bloodGroup: "B+",
    nationalId: "1039284710",
    occupation: "Nurse",
    allergies: "Penicillin",
    notes: "-",
    totalCharged: 12000,
    payments: [{ date: "May 02, 2025", receiptNo: "RCP-20250502-0007", amount: 12000, method: "Cash" }],
    visits: [{ date: "May 02, 2025", tests: "Thyroid Profile", orderedBy: "Dr. Samer Al-Mutairi", status: "Completed" }],
  },
  {
    fileNo: "PMP2025042800005",
    firstNameEn: "Ahmad",
    lastNameEn: "Hassan",
    firstNameAr: "أحمد",
    lastNameAr: "حسن",
    motherName: "Salma Abdelaziz",
    spouseName: "Mariam Nader",
    dob: "Jun 14, 1990",
    visitDate: "Apr 28, 2025",
    referredBy: "Dr. Samer Al-Mutairi",
    gender: "Male",
    mobile: "+966 55 210 3384",
    email: "ahmad.hassan@example.com",
    address: "Al Malaz Dist., Riyadh, KSA",
    bloodGroup: "A+",
    nationalId: "1044892371",
    occupation: "Teacher",
    allergies: "None recorded",
    notes: "Prefers morning appointments.",
    totalCharged: 32000,
    payments: [{ date: "Apr 28, 2025", receiptNo: "RCP-20250428-0003", amount: 20000, method: "Cash" }],
    visits: [
      { date: "Apr 28, 2025", tests: "CBC, Liver Function", orderedBy: "Dr. Samer Al-Mutairi", status: "Completed" },
    ],
  },
  {
    fileNo: "PMP2025051900013",
    parentFileNo: "PMP2025051900007",
    firstNameEn: "Mariam",
    lastNameEn: "Abdo",
    firstNameAr: "مريم",
    lastNameAr: "عبده",
    motherName: "Salma Nader",
    spouseName: "Omar Khaled Abdo",
    dob: "Nov 21, 1986",
    visitDate: "May 19, 2025",
    referredBy: "Dr. Samer Al-Mutairi",
    gender: "Female",
    mobile: "+966 55 123 4567",
    email: "-",
    address: "Al Nahda Dist., Jeddah, KSA",
    bloodGroup: "O-",
    nationalId: "1099881122",
    occupation: "Pharmacist",
    allergies: "None recorded",
    notes: "-",
    totalCharged: 15000,
    payments: [{ date: "May 19, 2025", receiptNo: "RCP-20250519-0032", amount: 15000, method: "Cash" }],
    visits: [
      {
        date: "May 19, 2025",
        tests: "HbA1c",
        orderedBy: "Dr. Samer Al-Mutairi",
        status: "Completed",
        items: [{ nameEn: "HbA1c", nameAr: "الهيموغلوبين السكري", priceIqd: 15000, type: "referral", provider: "Al-Razi Reference Lab", labPriceIqd: 12000 }],
      },
    ],
  },
]
