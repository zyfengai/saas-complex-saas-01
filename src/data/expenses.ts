/** Daily operating expense categories. */
export const EXPENSE_TYPES = ["rent", "salaries", "supplies", "equipment", "utilities", "other"] as const
export type ExpenseType = (typeof EXPENSE_TYPES)[number]

export interface Expense {
  id: string
  type: ExpenseType
  amountIqd: number
  /** ISO date (yyyy-mm-dd). */
  date: string
  note: string
  recordedBy: string
  createdAt: string
}

const KEY = "alshifa.expenses.v1"

export function loadExpenses(): Expense[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Expense[]
  } catch {
    /* fall through */
  }
  return []
}

export function saveExpenses(expenses: Expense[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(expenses))
  } catch {
    /* storage full or unavailable */
  }
}

export function addExpense(
  expenses: Expense[],
  entry: Omit<Expense, "id" | "createdAt">,
): Expense[] {
  const record: Expense = {
    ...entry,
    id: `EX${Date.now()}${Math.floor(Math.random() * 1000)}`,
    createdAt: new Date().toISOString(),
  }
  const next = [record, ...expenses]
  saveExpenses(next)
  return next
}

export function removeExpense(expenses: Expense[], id: string): Expense[] {
  const next = expenses.filter((e) => e.id !== id)
  saveExpenses(next)
  return next
}
