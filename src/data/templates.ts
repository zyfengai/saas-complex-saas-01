import { useCallback, useSyncExternalStore } from "react";
import { deleteFile, type StoredKind } from "@/lib/fileStore";

const STORE_KEY = "lm.templates.v1";

/** One row of a blank result form: what to measure, in what unit, and the range. */
export type TemplateRow = {
  id: string;
  analyte: string;
  analyteAr: string;
  unit: string;
  reference: string;
};

export type ResultTemplate = {
  id: string;
  name: string;
  nameAr: string;
  /** Key into the attachment store; null when the template is rows only. */
  fileId: string | null;
  fileName: string;
  fileKind: StoredKind | null;
  fileSize: number;
  rows: TemplateRow[];
  addedAt: string;
  addedBy: string;
};

export type TemplateDraft = {
  name: string;
  nameAr: string;
  rows: TemplateRow[];
  file: File | null;
};

export function emptyRow(): TemplateRow {
  return {
    id: `r-${Math.random().toString(36).slice(2, 9)}`,
    analyte: "",
    analyteAr: "",
    unit: "",
    reference: "",
  };
}

const SEED: ResultTemplate[] = [
  {
    id: "tpl-cbc",
    name: "Complete Blood Count",
    nameAr: "تعداد الدم الكامل",
    fileId: null,
    fileName: "",
    fileKind: null,
    fileSize: 0,
    rows: [
      {
        id: "cbc-1",
        analyte: "Haemoglobin",
        analyteAr: "الهيموغلوبين",
        unit: "g/dL",
        reference: "13.0 – 17.0",
      },
      {
        id: "cbc-2",
        analyte: "White cell count",
        analyteAr: "كريات الدم البيضاء",
        unit: "10³/µL",
        reference: "4.0 – 11.0",
      },
      {
        id: "cbc-3",
        analyte: "Platelets",
        analyteAr: "الصفائح الدموية",
        unit: "10³/µL",
        reference: "150 – 410",
      },
      {
        id: "cbc-4",
        analyte: "Haematocrit",
        analyteAr: "الهيماتوكريت",
        unit: "%",
        reference: "40 – 52",
      },
    ],
    addedAt: "2026-07-01T08:00:00.000Z",
    addedBy: "u-ibrahim",
  },
  {
    id: "tpl-lipid",
    name: "Lipid Profile",
    nameAr: "صورة الدهون",
    fileId: null,
    fileName: "",
    fileKind: null,
    fileSize: 0,
    rows: [
      {
        id: "lip-1",
        analyte: "Total cholesterol",
        analyteAr: "الكوليسترول الكلي",
        unit: "mg/dL",
        reference: "< 200",
      },
      {
        id: "lip-2",
        analyte: "Triglycerides",
        analyteAr: "الدهون الثلاثية",
        unit: "mg/dL",
        reference: "< 150",
      },
      {
        id: "lip-3",
        analyte: "HDL",
        analyteAr: "الكوليسترول النافع",
        unit: "mg/dL",
        reference: "> 40",
      },
      {
        id: "lip-4",
        analyte: "LDL",
        analyteAr: "الكوليسترول الضار",
        unit: "mg/dL",
        reference: "< 130",
      },
    ],
    addedAt: "2026-07-01T08:00:00.000Z",
    addedBy: "u-ibrahim",
  },
];

function read(): ResultTemplate[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return SEED;
    const parsed = JSON.parse(raw) as ResultTemplate[];
    if (!Array.isArray(parsed)) return SEED;
    return parsed.map((entry) => ({
      ...entry,
      rows: Array.isArray(entry.rows) ? entry.rows : [],
      fileId: entry.fileId ?? null,
      fileKind: entry.fileKind ?? null,
      fileSize: entry.fileSize ?? 0,
      fileName: entry.fileName ?? "",
    }));
  } catch {
    return SEED;
  }
}

let current: ResultTemplate[] | null = null;
const listeners = new Set<() => void>();

function snapshot(): ResultTemplate[] {
  if (!current) current = read();
  return current;
}

function publish(next: ResultTemplate[]) {
  current = next;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // Never let a storage hiccup lose the list held in memory.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTemplates() {
  const templates = useSyncExternalStore(subscribe, snapshot, snapshot);

  const add = useCallback((template: ResultTemplate) => {
    publish([...snapshot(), template]);
  }, []);

  /** Drops the record and the stored bytes together. */
  const remove = useCallback((id: string) => {
    const target = snapshot().find((entry) => entry.id === id);
    if (target?.fileId) void deleteFile(target.fileId);
    publish(snapshot().filter((entry) => entry.id !== id));
  }, []);

  return { templates, add, remove };
}

export function newTemplateId(): string {
  return `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
