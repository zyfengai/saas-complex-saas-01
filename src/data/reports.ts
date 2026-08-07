import { expensesBetween, expensesTotal, type Expense } from "@/data/expenses";
import {
  activeCharges,
  type Patient,
  type PatientCharge,
} from "@/data/patients";
import { dueOf, isSettleable, type SupplierPayment } from "@/data/settlements";

export type PeriodKind = "month" | "year";

export type Period = {
  kind: PeriodKind;
  /** Inclusive ISO date bounds, matched against the dates already on record. */
  from: string;
  to: string;
  year: number;
  /** 1-12 for a month, 0 for a whole year. */
  month: number;
};

/**
 * One period's trading position, all in dinars.
 *
 * Revenue is what was taken at the counter inside the period less anything
 * handed back inside it, so a refund lands in the month it was actually paid
 * out rather than the month the test was booked.
 *
 * The balances at the foot are point-in-time figures as at the close of the
 * period, not sums over it — reading last March must not show what is owed
 * today.
 */
export type PeriodReport = {
  period: Period;

  /** Charged to patients on tests booked inside the period. */
  billed: number;
  /** Taken at the counter inside the period. */
  collected: number;
  /** Handed back inside the period. */
  refunded: number;
  /** Kept on account inside the period; not cash out. */
  credit: number;
  /** Collected less refunded — the money the period actually earned. */
  revenue: number;

  /** Lab-to-lab cost of tests booked inside the period. */
  testCost: number;
  /** Sent to performing labs inside the period for tests later cancelled. */
  strandedCost: number;
  /** Both of the above: what the work itself cost. */
  directCost: number;

  /** Running costs filed inside the period. */
  expenses: number;

  /** Revenue less the cost of the work. */
  grossProfit: number;
  /** Gross profit less the running costs — what the period really made. */
  netProfit: number;

  /** Owed by patients at the close of the period. */
  patientDue: number;
  /** Held for patients at the close of the period. */
  patientCredit: number;
  /** Owed to performing labs at the close of the period. */
  supplierDue: number;

  /** Tests booked and payments taken inside the period. */
  tests: number;
  payments: number;
};

const pad = (value: number) => String(value).padStart(2, "0");

export function monthPeriod(year: number, month: number): Period {
  const last = new Date(year, month, 0).getDate();
  return {
    kind: "month",
    from: `${year}-${pad(month)}-01`,
    to: `${year}-${pad(month)}-${pad(last)}`,
    year,
    month,
  };
}

export function yearPeriod(year: number): Period {
  return {
    kind: "year",
    from: `${year}-01-01`,
    to: `${year}-12-31`,
    year,
    month: 0,
  };
}

export function monthsOfYear(year: number): Period[] {
  return Array.from({ length: 12 }, (_, index) => monthPeriod(year, index + 1));
}

function within(date: string, period: Period): boolean {
  return Boolean(date) && date >= period.from && date <= period.to;
}

/**
 * Years the books actually cover, newest first, so the picker never offers an
 * empty year. The current year is always available to file against.
 */
export function yearsOnRecord(
  patients: Patient[],
  expenses: Expense[],
  today = new Date(),
): number[] {
  const years = new Set<number>([today.getFullYear()]);
  const add = (date: string) => {
    const year = Number(date.slice(0, 4));
    if (Number.isFinite(year) && year > 1990) years.add(year);
  };
  for (const patient of patients) {
    for (const charge of patient.charges) add(charge.addedOn);
    for (const payment of patient.payments) add(payment.date);
  }
  for (const expense of expenses) add(expense.date);
  return [...years].sort((a, b) => b - a);
}

/** Cost of one line to PMP; a DUO second half rides on its partner. */
function costOf(charge: PatientCharge): number {
  return charge.duo ? 0 : charge.labCostIqd;
}

/**
 * What patients owed and what was owed to the labs at the close of a period.
 * Only movements dated on or before the close are counted, so an older period
 * reads as it stood then.
 */
function balancesAsOf(
  patients: Patient[],
  supplierPayments: SupplierPayment[],
  asOf: string,
): { patientDue: number; patientCredit: number; supplierDue: number } {
  let patientDue = 0;
  let patientCredit = 0;
  let supplierDue = 0;

  for (const patient of patients) {
    let charged = 0;
    for (const charge of activeCharges(patient)) {
      if (charge.addedOn <= asOf) charged += charge.amountIqd;
    }

    let held = 0;
    for (const payment of patient.payments) {
      if (payment.date <= asOf) held += payment.amountIqd;
    }
    for (const refund of patient.refunds ?? []) {
      if (refund.date <= asOf && refund.mode === "refund") {
        held -= refund.amountIqd;
      }
    }

    const balance = charged - held;
    if (balance > 0) patientDue += balance;
    else patientCredit += -balance;

    for (const charge of patient.charges) {
      if (!isSettleable(charge) || charge.addedOn > asOf) continue;
      const paid = supplierPayments
        .filter((entry) => entry.chargeId === charge.id && entry.date <= asOf)
        .reduce((sum, entry) => sum + entry.amountIqd, 0);
      supplierDue += Math.max(0, dueOf(charge) - paid);
    }
  }

  return { patientDue, patientCredit, supplierDue };
}

export function reportFor(
  period: Period,
  patients: Patient[],
  supplierPayments: SupplierPayment[],
  expenses: Expense[],
): PeriodReport {
  let billed = 0;
  let collected = 0;
  let refunded = 0;
  let credit = 0;
  let testCost = 0;
  let strandedCost = 0;
  let tests = 0;
  let payments = 0;

  for (const patient of patients) {
    for (const charge of activeCharges(patient)) {
      if (!within(charge.addedOn, period)) continue;
      billed += charge.amountIqd;
      testCost += costOf(charge);
      tests += 1;
    }

    for (const payment of patient.payments) {
      if (!within(payment.date, period)) continue;
      collected += payment.amountIqd;
      payments += 1;
    }

    for (const refund of patient.refunds ?? []) {
      if (!within(refund.date, period)) continue;
      if (refund.mode === "refund") refunded += refund.amountIqd;
      else credit += refund.amountIqd;
    }

    // Money that left for a test the patient later cancelled still cost the
    // lab, and it cost it on the day it was sent.
    for (const charge of patient.charges) {
      if (charge.status !== "cancelled") continue;
      for (const entry of supplierPayments) {
        if (entry.chargeId !== charge.id) continue;
        if (!within(entry.date, period)) continue;
        strandedCost += entry.amountIqd;
      }
    }
  }

  const running = expensesTotal(
    expensesBetween(expenses, period.from, period.to),
  );
  const revenue = collected - refunded;
  const directCost = testCost + strandedCost;
  const grossProfit = revenue - directCost;

  return {
    period,
    billed,
    collected,
    refunded,
    credit,
    revenue,
    testCost,
    strandedCost,
    directCost,
    expenses: running,
    grossProfit,
    netProfit: grossProfit - running,
    ...balancesAsOf(patients, supplierPayments, period.to),
    tests,
    payments,
  };
}

/** Every month of a year, for the run-down under an annual report. */
export function monthlyBreakdown(
  year: number,
  patients: Patient[],
  supplierPayments: SupplierPayment[],
  expenses: Expense[],
): PeriodReport[] {
  return monthsOfYear(year).map((period) =>
    reportFor(period, patients, supplierPayments, expenses),
  );
}

/** Rows a month contributed nothing to are dropped from the run-down. */
export function hasActivity(report: PeriodReport): boolean {
  return (
    report.billed !== 0 ||
    report.collected !== 0 ||
    report.refunded !== 0 ||
    report.expenses !== 0
  );
}
