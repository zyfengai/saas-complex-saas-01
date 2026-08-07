import { useCallback, useSyncExternalStore } from "react";
import type { LabUser, Role } from "@/auth/roles";
import type { Patient, PatientCharge } from "@/data/patients";

const STORE_KEY = "lm.results.v1";

/**
 * Where a test has got to. A result is pending until someone starts filling it
 * in, sits in progress until a doctor approves it, and only counts as
 * delivered once it has actually been handed over.
 */
export type ResultStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "delivered";

export const RESULT_STATUSES: ResultStatus[] = [
  "pending",
  "in_progress",
  "completed",
  "delivered",
];

export type ResultFlag = "normal" | "high" | "low";

export type ResultValue = {
  id: string;
  analyte: string;
  analyteAr: string;
  value: string;
  unit: string;
  reference: string;
  flag: ResultFlag;
};

export type ResultFile = {
  id: string;
  name: string;
  size: number;
  kind: "pdf" | "word";
  at: string;
  by: string;
};

export type AuditAction =
  | "opened"
  | "values"
  | "file.add"
  | "file.remove"
  | "approved"
  | "reopened"
  | "delivered"
  | "notified";

/**
 * One line of the edit history. It names the operator, stamps the moment, and
 * carries the reference of the PIN the session was opened with — the PIN
 * itself is never stored, here or anywhere else.
 */
export type AuditEntry = {
  id: string;
  at: string;
  action: AuditAction;
  userId: string;
  userName: string;
  userNameAr: string;
  role: Role | "seed";
  pinRef: string;
  detail: string;
};

export type LabResult = {
  chargeId: string;
  patientId: string;
  visitDate: string;
  testCode: string;
  testName: string;
  testNameAr: string;
  status: ResultStatus;
  templateId: string | null;
  values: ResultValue[];
  note: string;
  files: ResultFile[];
  approvedBy: string | null;
  approvedAt: string | null;
  deliveredAt: string | null;
  notices: { channel: "whatsapp" | "email"; at: string; to: string }[];
  history: AuditEntry[];
};

export type Actor = {
  id: string;
  name: string;
  nameAr: string;
  role: Role | "seed";
  pinRef: string;
};

export function actorFrom(user: LabUser | null, pinRef: string): Actor | null {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    nameAr: user.nameAr,
    role: user.role,
    pinRef: pinRef || "----",
  };
}

/** Enough to open a record the first time a test is worked on. */
export type ResultContext = {
  patient: Patient;
  charge: PatientCharge;
};

export function newValueRow(): ResultValue {
  return {
    id: `v-${Math.random().toString(36).slice(2, 9)}`,
    analyte: "",
    analyteAr: "",
    value: "",
    unit: "",
    reference: "",
    flag: "normal",
  };
}

export function blankResult(ctx: ResultContext): LabResult {
  return {
    chargeId: ctx.charge.id,
    patientId: ctx.patient.id,
    visitDate: ctx.charge.addedOn || ctx.patient.visitDate,
    testCode: ctx.charge.code,
    testName: ctx.charge.name,
    testNameAr: ctx.charge.nameAr,
    status: "pending",
    templateId: null,
    values: [],
    note: "",
    files: [],
    approvedBy: null,
    approvedAt: null,
    deliveredAt: null,
    notices: [],
    history: [],
  };
}

function stamp(
  actor: Actor,
  action: AuditAction,
  detail: string,
  at = new Date().toISOString(),
): AuditEntry {
  return {
    id: `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    at,
    action,
    userId: actor.id,
    userName: actor.name,
    userNameAr: actor.nameAr,
    role: actor.role,
    pinRef: actor.pinRef,
    detail,
  };
}

type ResultMap = Record<string, LabResult>;

function read(): ResultMap {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as ResultMap;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch {
    return {};
  }
}

let current: ResultMap | null = null;
const listeners = new Set<() => void>();

function snapshot(): ResultMap {
  if (!current) current = read();
  return current;
}

function publish(next: ResultMap) {
  current = next;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // Keep working from memory if the quota is full.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(
  ctx: ResultContext,
  change: (result: LabResult) => LabResult,
): void {
  const map = snapshot();
  const existing = map[ctx.charge.id] ?? blankResult(ctx);
  publish({ ...map, [ctx.charge.id]: change(existing) });
}

/**
 * A test that is edited after a doctor signed it has to go back for review;
 * an approval must never silently cover values nobody looked at.
 */
function afterEdit(result: LabResult, entries: AuditEntry[]): LabResult {
  const wasSigned =
    result.status === "completed" || result.status === "delivered";
  return {
    ...result,
    status: "in_progress",
    approvedBy: wasSigned ? null : result.approvedBy,
    approvedAt: wasSigned ? null : result.approvedAt,
    deliveredAt: wasSigned ? null : result.deliveredAt,
    history: [...result.history, ...entries],
  };
}

/** Records why an approved result dropped back to the bench. */
function reopenTrail(result: LabResult, actor: Actor): AuditEntry[] {
  return result.status === "completed" || result.status === "delivered"
    ? [stamp(actor, "reopened", "")]
    : [];
}

export function useResults() {
  const results = useSyncExternalStore(subscribe, snapshot, snapshot);

  const resultFor = useCallback(
    (chargeId: string): LabResult | null => results[chargeId] ?? null,
    [results],
  );

  const saveEntry = useCallback(
    (
      ctx: ResultContext,
      actor: Actor,
      patch: { values: ResultValue[]; note: string; templateId: string | null },
      detail: string,
    ) => {
      commit(ctx, (result) => {
        const opened =
          result.history.length === 0
            ? [stamp(actor, "opened", ctx.charge.code)]
            : [];
        const reopened = reopenTrail(result, actor);
        return afterEdit({ ...result, ...patch }, [
          ...opened,
          stamp(actor, "values", detail),
          ...reopened,
        ]);
      });
    },
    [],
  );

  const attachFile = useCallback(
    (ctx: ResultContext, actor: Actor, file: ResultFile) => {
      commit(ctx, (result) => {
        const opened =
          result.history.length === 0
            ? [stamp(actor, "opened", ctx.charge.code)]
            : [];
        return afterEdit({ ...result, files: [...result.files, file] }, [
          ...opened,
          stamp(actor, "file.add", file.name),
          ...reopenTrail(result, actor),
        ]);
      });
    },
    [],
  );

  const removeFile = useCallback(
    (ctx: ResultContext, actor: Actor, fileId: string) => {
      commit(ctx, (result) => {
        const target = result.files.find((entry) => entry.id === fileId);
        return afterEdit(
          {
            ...result,
            files: result.files.filter((entry) => entry.id !== fileId),
          },
          [
            stamp(actor, "file.remove", target?.name ?? fileId),
            ...reopenTrail(result, actor),
          ],
        );
      });
    },
    [],
  );

  const approve = useCallback((ctx: ResultContext, actor: Actor) => {
    commit(ctx, (result) => {
      const at = new Date().toISOString();
      return {
        ...result,
        status: "completed",
        approvedBy: actor.id,
        approvedAt: at,
        history: [...result.history, stamp(actor, "approved", actor.name, at)],
      };
    });
  }, []);

  const deliver = useCallback((ctx: ResultContext, actor: Actor) => {
    commit(ctx, (result) => {
      const at = new Date().toISOString();
      return {
        ...result,
        status: "delivered",
        deliveredAt: at,
        history: [...result.history, stamp(actor, "delivered", "", at)],
      };
    });
  }, []);

  const recordNotice = useCallback(
    (
      ctx: ResultContext,
      actor: Actor,
      channel: "whatsapp" | "email",
      to: string,
    ) => {
      commit(ctx, (result) => {
        const at = new Date().toISOString();
        return {
          ...result,
          notices: [...result.notices, { channel, at, to }],
          history: [
            ...result.history,
            stamp(actor, "notified", `${channel} · ${to}`, at),
          ],
        };
      });
    },
    [],
  );

  /**
   * Puts a plausible spread of work on the board the first time the module is
   * opened, so the lab can see every stage without keying it all in.
   */
  const prime = useCallback((patients: Patient[]) => {
    if (Object.keys(snapshot()).length > 0) return;
    const seeded = seedResults(patients);
    if (Object.keys(seeded).length > 0) publish(seeded);
  }, []);

  /**
   * Discards the record kept for one test, for when the test is deleted
   * outright. Every other result on the board is left alone.
   */
  const dropCharge = useCallback((chargeId: string) => {
    const map = snapshot();
    if (!(chargeId in map)) return;
    const next = { ...map };
    delete next[chargeId];
    publish(next);
  }, []);

  return {
    results,
    resultFor,
    saveEntry,
    attachFile,
    removeFile,
    approve,
    deliver,
    recordNotice,
    dropCharge,
    prime,
  };
}

export function statusOf(result: LabResult | null): ResultStatus {
  return result?.status ?? "pending";
}

/** Notices only make sense once the report is out and nothing is owed. */
export function canNotify(status: ResultStatus, balance: number): boolean {
  return status === "delivered" && balance <= 0;
}

const TECHNICIAN: Actor = {
  id: "u-omar",
  name: "Omar Saleh",
  nameAr: "عمر صالح",
  role: "seed",
  pinRef: "SEED",
};

const DOCTOR: Actor = {
  id: "u-lina",
  name: "Dr. Lina Darwish",
  nameAr: "د. لينا درويش",
  role: "seed",
  pinRef: "SEED",
};

const FRONT_DESK: Actor = {
  id: "u-rana",
  name: "Rana Aziz",
  nameAr: "رنا عزيز",
  role: "seed",
  pinRef: "SEED",
};

function hoursBefore(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function seedValues(code: string): ResultValue[] {
  if (code === "CBC")
    return [
      {
        id: "sv-1",
        analyte: "Haemoglobin",
        analyteAr: "الهيموغلوبين",
        value: "13.8",
        unit: "g/dL",
        reference: "13.0 – 17.0",
        flag: "normal",
      },
      {
        id: "sv-2",
        analyte: "White cell count",
        analyteAr: "كريات الدم البيضاء",
        value: "11.9",
        unit: "10³/µL",
        reference: "4.0 – 11.0",
        flag: "high",
      },
      {
        id: "sv-3",
        analyte: "Platelets",
        analyteAr: "الصفائح الدموية",
        value: "265",
        unit: "10³/µL",
        reference: "150 – 410",
        flag: "normal",
      },
    ];
  if (code === "PSA")
    return [
      {
        id: "sv-4",
        analyte: "PSA (Total)",
        analyteAr: "مستضد البروستاتا الكلي",
        value: "2.4",
        unit: "ng/mL",
        reference: "< 4.0",
        flag: "normal",
      },
    ];
  return [
    {
      id: "sv-5",
      analyte: "Result",
      analyteAr: "النتيجة",
      value: "—",
      unit: "",
      reference: "",
      flag: "normal",
    },
  ];
}

/**
 * The board is primed from whichever patients are on file: the oldest visit
 * that owes nothing is shown fully delivered, the next ones are spread across
 * approval and data entry, and everything else stays pending.
 */
export function seedResults(patients: Patient[]): ResultMap {
  const map: ResultMap = {};
  if (patients.length === 0) return map;

  const byOldest = [...patients].sort((a, b) =>
    a.visitDate.localeCompare(b.visitDate),
  );

  let stage = 0;
  for (const patient of byOldest) {
    const active = patient.charges.filter(
      (charge) => charge.status === "active",
    );
    for (const charge of active) {
      if (stage > 2) break;
      const base = blankResult({ patient, charge });
      const values = seedValues(charge.code);

      if (stage === 0) {
        map[charge.id] = {
          ...base,
          status: "delivered",
          values,
          approvedBy: DOCTOR.id,
          approvedAt: hoursBefore(30),
          deliveredAt: hoursBefore(28),
          history: [
            stamp(TECHNICIAN, "opened", charge.code, hoursBefore(34)),
            stamp(
              TECHNICIAN,
              "values",
              `${values.length} values`,
              hoursBefore(33),
            ),
            stamp(DOCTOR, "approved", DOCTOR.name, hoursBefore(30)),
            stamp(FRONT_DESK, "delivered", "", hoursBefore(28)),
          ],
        };
      } else if (stage === 1) {
        map[charge.id] = {
          ...base,
          status: "completed",
          values,
          approvedBy: DOCTOR.id,
          approvedAt: hoursBefore(5),
          history: [
            stamp(TECHNICIAN, "opened", charge.code, hoursBefore(8)),
            stamp(
              TECHNICIAN,
              "values",
              `${values.length} values`,
              hoursBefore(7),
            ),
            stamp(DOCTOR, "approved", DOCTOR.name, hoursBefore(5)),
          ],
        };
      } else {
        map[charge.id] = {
          ...base,
          status: "in_progress",
          values: values.slice(0, 1),
          history: [
            stamp(TECHNICIAN, "opened", charge.code, hoursBefore(2)),
            stamp(TECHNICIAN, "values", "1 value", hoursBefore(2)),
          ],
        };
      }
      stage += 1;
    }
    if (stage > 2) break;
  }

  return map;
}
