const STORE_KEY = "lm.audit.v1";

/**
 * What happened to the record.
 *
 * `remove` is the everyday delete: the record leaves the working list but is
 * kept in the deleted file. `restore` puts it back. `purge` is the permanent
 * one and is Admin Ibrahim's alone. `erase` covers the lines that have never
 * had a deleted file of their own — a test, a running cost — which go at once
 * but are still written down here.
 */
export type AuditAction = "remove" | "restore" | "purge" | "erase";

export type AuditSubject =
  | "patient"
  | "charge"
  | "expense"
  | "result"
  | "supplier_payment"
  | "template";

export type AuditEntry = {
  id: string;
  at: string;
  action: AuditAction;
  subject: AuditSubject;
  /** How the object is known on the floor: a patient number, a test code. */
  ref: string;
  /** Short description of what went, in both scripts. */
  label: string;
  labelAr: string;
  /** The patient the object belonged to, so a record can be traced back. */
  patientId: string | null;
  byName: string;
  byNameAr: string;
  byRole: string;
  /** Digest of the operator's PIN; the PIN itself is never stored anywhere. */
  pinRef: string;
};

export type AuditActor = {
  name: string;
  nameAr: string;
  role: string;
  pinRef: string;
};

export type AuditDraft = {
  action: AuditAction;
  subject: AuditSubject;
  ref: string;
  label: string;
  labelAr: string;
  patientId?: string | null;
};

function read(): AuditEntry[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AuditEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

let entries: AuditEntry[] | null = null;
const listeners = new Set<() => void>();

function snapshot(): AuditEntry[] {
  if (!entries) entries = read();
  return entries;
}

export function subscribeAudit(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function auditSnapshot(): AuditEntry[] {
  return snapshot();
}

/**
 * Writes one line into the deletion log. The log is append-only: there is no
 * function anywhere that removes an entry, because a record of who removed
 * what is worth nothing if it can itself be tidied away.
 */
export function logAudit(draft: AuditDraft, by: AuditActor): AuditEntry {
  const entry: AuditEntry = {
    id: `AU-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase(),
    at: new Date().toISOString(),
    action: draft.action,
    subject: draft.subject,
    ref: draft.ref,
    label: draft.label,
    labelAr: draft.labelAr,
    patientId: draft.patientId ?? null,
    byName: by.name,
    byNameAr: by.nameAr,
    byRole: by.role,
    pinRef: by.pinRef,
  };

  const next = [...snapshot(), entry];
  entries = next;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // A blocked quota must not stop the deletion the operator asked for.
  }
  listeners.forEach((listener) => listener());
  return entry;
}

/** Newest first, which is the order the log is read in. */
export function sortAudit(all: AuditEntry[]): AuditEntry[] {
  return [...all].sort((a, b) => b.at.localeCompare(a.at));
}

export function auditMatches(entry: AuditEntry, query: string): boolean {
  if (!query.trim()) return true;
  const needle = query.trim().toLowerCase();
  return [
    entry.ref,
    entry.label,
    entry.labelAr,
    entry.patientId ?? "",
    entry.byName,
    entry.byNameAr,
  ]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}
