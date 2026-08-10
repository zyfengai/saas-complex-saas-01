import type { Patient, PatientVisit } from "@/data/patients"

export type ResultStatus = "pending" | "in_progress" | "completed" | "delivered"

/** Every edit to a result is attributed to the signed-in operator (identified
 *  by their personal PIN at sign-in) with date and time, and kept in history. */
export interface AuditEntry {
  at: string // ISO datetime
  byUserId: string
  byName: string
  action: string
}

export interface LabResult {
  id: string
  patientFileNo: string
  visitDate: string
  testName: string
  testNameAr: string
  status: ResultStatus
  values: string
  fileName?: string
  fileDataUrl?: string
  history: AuditEntry[]
}

export const RESULT_STATUS_META: Record<ResultStatus, { chip: string; dot: string }> = {
  pending: { chip: "border-neutral-400/50 bg-neutral-400/10 text-neutral-500", dot: "bg-neutral-400" },
  in_progress: { chip: "border-blue-600/40 bg-blue-600/10 text-blue-700", dot: "bg-blue-600" },
  completed: { chip: "border-green-700/40 bg-green-700/10 text-green-800", dot: "bg-green-700" },
  delivered: { chip: "border-amber-500/50 bg-amber-500/10 text-amber-700", dot: "bg-amber-500" },
}

const RESULTS_KEY = "alshifa.results.v1"

function seedResults(patients: Patient[]): LabResult[] {
  const out: LabResult[] = []
  const map: Record<PatientVisit["status"], ResultStatus> = {
    Completed: "completed",
    "In Progress": "in_progress",
    Pending: "pending",
  }
  for (const p of patients) {
    p.visits.forEach((v, i) => {
      out.push({
        id: `R-${p.fileNo}-${i}`,
        patientFileNo: p.fileNo,
        visitDate: v.date,
        testName: v.tests,
        testNameAr: v.items?.[0]?.nameAr ?? "",
        status: map[v.status],
        values: "",
        history: [
          {
            at: new Date(v.date).toISOString(),
            byUserId: "system",
            byName: "System",
            action: "Result record created",
          },
        ],
      })
    })
  }
  return out
}

export function loadResults(patients: Patient[]): LabResult[] {
  try {
    const raw = localStorage.getItem(RESULTS_KEY)
    if (raw) return JSON.parse(raw) as LabResult[]
  } catch {
    /* fall through */
  }
  const seeded = seedResults(patients)
  saveResults(seeded)
  return seeded
}

export function saveResults(results: LabResult[]) {
  try {
    localStorage.setItem(RESULTS_KEY, JSON.stringify(results))
  } catch {
    /* storage full or unavailable */
  }
}

/** Create a result record for a freshly saved visit. */
export function appendResultForVisit(
  patient: Patient,
  visit: PatientVisit,
  operator: { id: string; name: string },
): LabResult {
  return {
    id: `R-${patient.fileNo}-${Date.now()}`,
    patientFileNo: patient.fileNo,
    visitDate: visit.date,
    testName: visit.tests,
    testNameAr: visit.items?.[0]?.nameAr ?? "",
    status: "pending",
    values: "",
    history: [
      {
        at: new Date().toISOString(),
        byUserId: operator.id,
        byName: operator.name,
        action: "Result record created",
      },
    ],
  }
}

export function audit(operator: { id: string; name: string }, action: string): AuditEntry {
  return { at: new Date().toISOString(), byUserId: operator.id, byName: operator.name, action }
}

export function formatAuditTime(iso: string, lang: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString(lang === "ar" ? "ar-SA" : "en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
}
