import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { DELETIONS, EXPENSES, PATIENTS, STAFF, SUPPLIERS, TESTS, VISITS } from './seed'
import type {
  Currency,
  DeletionRecord,
  Expense,
  LabTest,
  Patient,
  StaffMember,
  Supplier,
  Visit,
} from './types'

const STORAGE_KEY = 'pioneer-lab-state-v1'

interface LabData {
  patients: Patient[]
  visits: Visit[]
  tests: LabTest[]
  suppliers: Supplier[]
  expenses: Expense[]
  deletions: DeletionRecord[]
}

const seedData = (): LabData => ({
  patients: PATIENTS,
  visits: VISITS,
  tests: TESTS,
  suppliers: SUPPLIERS,
  expenses: EXPENSES,
  deletions: DELETIONS,
})

interface LabContextValue extends LabData {
  currency: Currency
  setCurrency: (c: Currency) => void
  operator: StaffMember
  setOperator: (id: string) => void
  staff: StaffMember[]
  activeVisitId: string
  setActiveVisitId: (id: string) => void
  activeVisit: Visit
  patientOf: (visit: Visit) => Patient
  updateVisit: (id: string, patch: Partial<Visit>) => void
}

const LabContext = createContext<LabContextValue | null>(null)

function loadData(): LabData {
  if (typeof window === 'undefined') return seedData()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return seedData()
    const parsed = JSON.parse(raw) as Partial<LabData>
    const seed = seedData()
    return { ...seed, ...parsed }
  } catch {
    return seedData()
  }
}

export function LabProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LabData>(loadData)
  const [currency, setCurrency] = useState<Currency>('USD')
  const [operatorId, setOperatorId] = useState<string>('u-reception')
  const [activeVisitId, setActiveVisitId] = useState<string>(VISITS[0].id)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      /* storage unavailable — session stays in memory */
    }
  }, [data])

  const updateVisit = useCallback((id: string, patch: Partial<Visit>) => {
    setData((prev) => ({
      ...prev,
      visits: prev.visits.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }))
  }, [])

  const value = useMemo<LabContextValue>(() => {
    const activeVisit = data.visits.find((v) => v.id === activeVisitId) ?? data.visits[0]
    const operator = STAFF.find((s) => s.id === operatorId) ?? STAFF[1]
    return {
      ...data,
      currency,
      setCurrency,
      operator,
      setOperator: setOperatorId,
      staff: STAFF,
      activeVisitId,
      setActiveVisitId,
      activeVisit,
      patientOf: (visit: Visit) =>
        data.patients.find((p) => p.id === visit.patientId) ?? data.patients[0],
      updateVisit,
    }
  }, [data, currency, operatorId, activeVisitId, updateVisit])

  return <LabContext.Provider value={value}>{children}</LabContext.Provider>
}

export function useLab(): LabContextValue {
  const ctx = useContext(LabContext)
  if (!ctx) throw new Error('useLab must be used inside <LabProvider>')
  return ctx
}
