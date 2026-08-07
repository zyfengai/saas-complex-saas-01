import { useCallback, useSyncExternalStore } from "react";
import { toDateKey } from "@/data/patients";
import { toIqd, type Currency } from "@/lib/money";

const STORE_KEY = "lm.expenses.v1";

/**
 * What the lab spends money on day to day, outside the cost of the tests
 * themselves. Test costs are settled with the performing labs and already live
 * in the settlements ledger; these are the running costs of keeping the doors
 * open, so the two are never mixed.
 */
export type ExpenseKind =
  | "rent"
  | "salaries"
  | "reagents"
  | "consumables"
  | "utilities"
  | "maintenance"
  | "transport"
  | "marketing"
  | "government"
  | "other";

export const EXPENSE_KINDS: ExpenseKind[] = [
  "rent",
  "salaries",
  "reagents",
  "consumables",
  "utilities",
  "maintenance",
  "transport",
  "marketing",
  "government",
  "other",
];

export type Expense = {
  id: string;
  kind: ExpenseKind;
  /** Free note, for the detail a category cannot carry. */
  note: string;
  date: string;
  amount: number;
  currency: Currency;
  /** Every report totals in dinars, so the dollar rate is fixed on entry. */
  amountIqd: number;
  at: string;
  byName: string;
  byNameAr: string;
  byRole: string;
  pinRef: string;
};

export type ExpenseDraft = {
  kind: ExpenseKind;
  note: string;
  date: string;
  amount: number;
  currency: Currency;
};

/** Who filed the entry, carried through to the audit line. */
export type ExpenseBy = {
  name: string;
  nameAr: string;
  role: string;
  pinRef: string;
};

function stamp(): string {
  return `EX-${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`.toUpperCase();
}

function read(): Expense[] {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Expense[];
    if (!Array.isArray(parsed)) return [];
    // Older entries may predate a field; fill the gaps rather than drop the
    // row, so a saved book is never lost to a format change.
    return parsed.map((entry) => ({
      ...entry,
      note: entry.note ?? "",
      currency: entry.currency ?? "IQD",
      amountIqd: entry.amountIqd ?? entry.amount ?? 0,
      byName: entry.byName ?? "",
      byNameAr: entry.byNameAr ?? "",
      byRole: entry.byRole ?? "",
      pinRef: entry.pinRef ?? "",
    }));
  } catch {
    return [];
  }
}

let entries: Expense[] | null = null;
const listeners = new Set<() => void>();

function snapshot(): Expense[] {
  if (!entries) entries = read();
  return entries;
}

function publish(next: Expense[]) {
  entries = next;
  try {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
  } catch {
    // A blocked storage quota must not lose the entry on screen.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Newest first, which is the order the book is read in. */
export function sortExpenses(all: Expense[]): Expense[] {
  return [...all].sort(
    (a, b) => b.date.localeCompare(a.date) || b.at.localeCompare(a.at),
  );
}

export function expensesBetween(
  all: Expense[],
  from: string,
  to: string,
): Expense[] {
  return all.filter((entry) => entry.date >= from && entry.date <= to);
}

export function expensesTotal(all: Expense[]): number {
  return all.reduce((sum, entry) => sum + entry.amountIqd, 0);
}

/** Spend per category, largest first, for the breakdown on the report. */
export function expensesByKind(
  all: Expense[],
): { kind: ExpenseKind; total: number; count: number }[] {
  const buckets = new Map<ExpenseKind, { total: number; count: number }>();
  for (const entry of all) {
    const bucket = buckets.get(entry.kind) ?? { total: 0, count: 0 };
    bucket.total += entry.amountIqd;
    bucket.count += 1;
    buckets.set(entry.kind, bucket);
  }
  return [...buckets.entries()]
    .map(([kind, bucket]) => ({ kind, ...bucket }))
    .sort((a, b) => b.total - a.total);
}

export function useExpenses() {
  const all = useSyncExternalStore(subscribe, snapshot, snapshot);

  const record = useCallback((draft: ExpenseDraft, by: ExpenseBy): Expense => {
    const entry: Expense = {
      id: stamp(),
      kind: draft.kind,
      note: draft.note.trim(),
      date: draft.date,
      amount: draft.amount,
      currency: draft.currency,
      amountIqd: Math.round(toIqd(draft.amount, draft.currency)),
      at: new Date().toISOString(),
      byName: by.name,
      byNameAr: by.nameAr,
      byRole: by.role,
      pinRef: by.pinRef,
    };
    publish([...snapshot(), entry]);
    return entry;
  }, []);

  const update = useCallback((id: string, draft: ExpenseDraft) => {
    publish(
      snapshot().map((entry) =>
        entry.id === id
          ? {
              ...entry,
              kind: draft.kind,
              note: draft.note.trim(),
              date: draft.date,
              amount: draft.amount,
              currency: draft.currency,
              amountIqd: Math.round(toIqd(draft.amount, draft.currency)),
            }
          : entry,
      ),
    );
  }, []);

  const remove = useCallback((id: string) => {
    publish(snapshot().filter((entry) => entry.id !== id));
  }, []);

  /** Lays down a plausible book the first time the report is opened. */
  const prime = useCallback(() => {
    if (snapshot().length > 0) return;
    const seeded = seedExpenses();
    if (seeded.length > 0) publish(seeded);
  }, []);

  return { expenses: all, record, update, remove, prime };
}

/**
 * A few months of running costs so the first report is not a blank page. Rent
 * and salaries repeat monthly; the rest vary the way a real book does.
 */
export function seedExpenses(): Expense[] {
  const today = new Date();
  const out: Expense[] = [];
  const push = (
    monthsBack: number,
    day: number,
    kind: ExpenseKind,
    amountIqd: number,
    note: string,
  ) => {
    const when = new Date(
      today.getFullYear(),
      today.getMonth() - monthsBack,
      day,
    );
    if (when > today) return;
    out.push({
      id: `EX-SEED-${out.length + 1}`,
      kind,
      note,
      date: toDateKey(when),
      amount: amountIqd,
      currency: "IQD",
      amountIqd,
      at: when.toISOString(),
      byName: "Admin Ibrahim",
      byNameAr: "المدير إبراهيم",
      byRole: "super_admin",
      pinRef: "SEED",
    });
  };

  for (let back = 5; back >= 0; back -= 1) {
    push(back, 1, "rent", 1_750_000, "Premises");
    push(back, 5, "salaries", 4_200_000, "Bench and front desk");
    push(back, 9, "utilities", 320_000 + back * 15_000, "Power and water");
    push(back, 12, "reagents", 980_000 - back * 40_000, "Bench reagents");
    push(back, 18, "consumables", 265_000, "Tubes, gloves, slides");
    if (back % 2 === 0)
      push(back, 21, "maintenance", 410_000, "Analyser service");
    if (back % 3 === 0) push(back, 24, "transport", 180_000, "Sample courier");
    if (back === 1) push(back, 26, "marketing", 520_000, "Clinic outreach");
    if (back === 3) push(back, 27, "government", 640_000, "Licence renewal");
    push(back, 28, "other", 95_000, "Office sundries");
  }

  return out;
}
