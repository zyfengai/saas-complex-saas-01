/**
 * Generic deletion audit trail: every delete action across the app (patients,
 * visit test items, expenses, result templates, ...) is logged here with who
 * did it, when, and what object it affected. Viewable only by the super admin.
 */
export type DeletedObjectType = "patient" | "visitTestItem" | "expense" | "resultTemplate"

export interface DeletionLogEntry {
  id: string
  at: string
  byUserId: string
  byName: string
  objectType: DeletedObjectType
  objectId: string
  /** Short human-readable summary of what was deleted. */
  objectLabel: string
  reason?: string
}

const KEY = "alshifa.deletionLog.v1"

export function loadDeletionLog(): DeletionLogEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as DeletionLogEntry[]
  } catch {
    /* fall through */
  }
  return []
}

export function saveDeletionLog(entries: DeletionLogEntry[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries))
  } catch {
    /* storage full or unavailable */
  }
}

/** Append one deletion event to the audit trail and persist it. */
export function logDeletion(entry: Omit<DeletionLogEntry, "id" | "at">): DeletionLogEntry[] {
  const record: DeletionLogEntry = {
    ...entry,
    id: `DEL${Date.now()}${Math.floor(Math.random() * 1000)}`,
    at: new Date().toISOString(),
  }
  const next = [record, ...loadDeletionLog()]
  saveDeletionLog(next)
  return next
}
