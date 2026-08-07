/**
 * Domain model for Pioneer Medical Laboratory.
 * Mirrors the objects and rules described in the product brief.
 */

export type Role = 'admin' | 'subadmin' | 'doctor' | 'technician' | 'worker'

export interface StaffMember {
  id: string
  name: string
  role: Role
  /** PIN is never persisted — held in memory for the active session only. */
  pinHint: string
}

export type Currency = 'USD' | 'IQD'

/** Fixed conversion factor mandated by the brief. */
export const USD_TO_IQD = 1480

export type ResultStatus = 'pending' | 'in_progress' | 'completed' | 'delivered'

export interface Patient {
  /** PMP + visit date (yyyymmdd) + unique sequence, no separators. */
  id: string
  nameAr: string
  nameEn: string
  familyName: string
  familyNameAr: string
  motherName: string
  spouseName: string
  dateOfBirth: string
  visitDate: string
  referringDoctor: string
  phone: string
  /** Set when this record is a family member of another patient. */
  relatedTo?: string
  relation?: string
  createdAt: string
  createdBy: string
  deletedAt?: string
  deletedBy?: string
}

export interface LabTest {
  id: string
  name: string
  nameAr: string
  provider: string
  /** Catalogue list price. Actual charged price is entered per order. */
  priceUsd: number
  /** Internal PMP (lab-to-lab) price. */
  pricePmpUsd: number
  /** Supplier cost payable for a referred test. */
  supplierCostUsd: number
  turnaroundDays: number
  category: string
  internal: boolean
}

export interface TestOrder {
  id: string
  testId: string
  name: string
  nameAr: string
  provider: string
  /** Manually entered price actually charged — never the catalogue price. */
  priceUsd: number
  paidUsd: number
  supplierCostUsd: number
  cancelled: boolean
  cancelReason?: string
  refundUsd?: number
  creditRetainedUsd?: number
  expectedAt: string
}

export interface Payment {
  id: string
  visitId: string
  receiptNo: string
  amountUsd: number
  paidAt: string
  /** PIN of the operator who recorded the payment. */
  byPin: string
  byName: string
}

export interface ResultFile {
  id: string
  label: string
  url: string
  uploadedAt: string
  uploadedBy: string
}

export interface EditEntry {
  at: string
  byName: string
  byPin: string
  action: string
}

export interface Visit {
  id: string
  /** Sequential visit number shown in the page margin. */
  visitNo: string
  patientId: string
  visitDate: string
  referringDoctor: string
  orders: TestOrder[]
  payments: Payment[]
  status: ResultStatus
  approvedBy?: string
  approvedAt?: string
  deliveredAt?: string
  files: ResultFile[]
  history: EditEntry[]
  notes: string
}

export interface Supplier {
  id: string
  name: string
  nameAr: string
  contact: string
  payableUsd: number
  paidUsd: number
}

export interface Expense {
  id: string
  type: string
  amountUsd: number
  date: string
  note: string
  byName: string
}

export interface DeletionRecord {
  id: string
  objectType: 'patient' | 'visit' | 'test' | 'payment' | 'result' | 'template'
  objectLabel: string
  deletedAt: string
  deletedByName: string
  deletedByPin: string
  purged: boolean
}

export const RESULT_STATUS_LABEL: Record<ResultStatus, string> = {
  pending: 'Pending',
  in_progress: 'In Progress',
  completed: 'Completed',
  delivered: 'Delivered',
}
