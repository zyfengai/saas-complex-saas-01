import { useCallback, useSyncExternalStore } from "react";
import { toIqd, type Currency } from "@/lib/money";
import type { TestKind } from "@/data/catalog";
import {
  activeCharges,
  creditTotal,
  paidTotal,
  refundedTotal,
  type Patient,
  type PatientCharge,
} from "@/data/patients";

const STORE_KEY = "lm.settlements.v1";

export type SupplierPaymentMethod = "cash" | "transfer" | "cheque";

export const SUPPLIER_METHODS: SupplierPaymentMethod[] = [
  "cash",
  "transfer",
  "cheque",
];

/**
 * A payment PMP made to a performing lab. It is filed against one patient and
 * one test rather than against an invoice total, so an outstanding amount can
 * always be traced back to the visit that created it.
 */
export type SupplierPayment = {
  id: string;
  supplier: string;
  patientId: string;
  chargeId: string;
  date: string;
  amount: number;
  currency: Currency;
  amountIqd: number;
  method: SupplierPaymentMethod;
  reference: string;
  at: string;
  byName: string;
  byNameAr: string;
  byRole: string;
  pinRef: string;
};

export type SupplierPaymentDraft = {
  date: string;
  amount: number;
  currency: Currency;
  method: SupplierPaymentMethod;
  reference: string;
};

/** One test on one visit, seen from the settlement side. */
export type SettlementLine = {
  patient: Patient;
  charge: PatientCharge;
  /** Lab-to-lab price owed for this line; zero on a DUO second half. */
  due: number;
  paid: number;
  outstanding: number;
  payments: SupplierPayment[];
};

export type SupplierGroup = {
  supplier: string;
  supplierAr: string;
  kind: TestKind;
  lines: SettlementLine[];
  due: number;
  paid: number;
  outstanding: number;
  /** Paid out on tests the patient later cancelled. */
  stranded: number;
};

/**
 * The two sides of the money in dinars. Patient figures come from the counter,
 * lab figures from the performing labs, and the margin is what is left.
 */
export type Ledger = {
  /** Charged to patients across active tests. */
  billed: number;
  /** Actually taken at the counter. */
  collected: number;
  /** Handed back to patients on cancelled tests. */
  refunded: number;
  /** Kept on account for patients whose tests were cancelled. */
  credit: number;
  /** Still owed by patients — always shown in red. */
  patientDue: number;
  /** Lab-to-lab cost of the same tests, DUO second halves excluded. */
  labCost: number;
  /** Cost of referred work only; in-house work is never settled outside. */
  referralCost: number;
  /** Paid out to performing labs. */
  settled: number;
  /** Still owed to performing labs. */
  supplierDue: number;
  /**
   * Already paid to a performing lab for a test the patient later cancelled.
   * Nothing more is owed on it, but the money is out of the building and has
   * to be recovered from the lab, so it is never quietly dropped.
   */
  strandedCost: number;
  /** Cash in hand less what the work cost — the profit actually realised. */
  profit: number;
  /** The same margin if every patient settled in full. */
  billedProfit: number;
};

function stamp(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random()
    .toString(36)
    .slice(2, 6)}`.toUpperCase();
}

function read(): SupplierPayment[] | null {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupplierPayment[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function write(payments: SupplierPayment[]) {
  window.localStorage.setItem(STORE_KEY, JSON.stringify(payments));
}

let payments: SupplierPayment[] = read() ?? [];
const listeners = new Set<() => void>();

function publish(next: SupplierPayment[]) {
  payments = next;
  write(next);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * What a line costs PMP. A DUO second half was booked at zero because the
 * partner line already carries the lab's invoice, so it owes nothing; a
 * cancelled test owes nothing either, whatever the catalogue says.
 */
export function dueOf(charge: PatientCharge): number {
  if (charge.status === "cancelled") return 0;
  return charge.duo ? 0 : charge.labCostIqd;
}

/**
 * In-house work is costed but never settled with an outside lab, and a
 * cancelled test can take no further payment.
 */
export function isSettleable(charge: PatientCharge): boolean {
  return (
    charge.kind === "referral" && !charge.duo && charge.status !== "cancelled"
  );
}

export function paidFor(
  chargeId: string,
  all: SupplierPayment[] = payments,
): number {
  return all
    .filter((payment) => payment.chargeId === chargeId)
    .reduce((sum, payment) => sum + payment.amountIqd, 0);
}

export function buildLine(
  patient: Patient,
  charge: PatientCharge,
  all: SupplierPayment[],
): SettlementLine {
  const lines = all
    .filter((payment) => payment.chargeId === charge.id)
    .sort((a, b) => b.at.localeCompare(a.at));
  const due = dueOf(charge);
  const paid = lines.reduce((sum, payment) => sum + payment.amountIqd, 0);
  return {
    patient,
    charge,
    due,
    paid,
    outstanding: Math.max(0, due - paid),
    payments: lines,
  };
}

/**
 * Groups tests by the lab that performs them. Referred work comes first and is
 * ordered by what is still owed, since that is the list somebody has to work
 * through; in-house work trails behind for costing only.
 *
 * A cancelled test drops out — it owes nothing — unless money has already gone
 * out to the lab for it, in which case it stays visible so the payment is not
 * lost from view while it is being recovered.
 */
export function buildGroups(
  all: Patient[],
  entries: SupplierPayment[] = payments,
): SupplierGroup[] {
  const groups = new Map<string, SupplierGroup>();

  for (const patient of all) {
    for (const charge of patient.charges) {
      const cancelled = charge.status === "cancelled";
      if (cancelled && paidFor(charge.id, entries) === 0) continue;

      const key = charge.provider;
      let group = groups.get(key);
      if (!group) {
        group = {
          supplier: charge.provider,
          supplierAr: charge.providerAr,
          kind: charge.kind,
          lines: [],
          due: 0,
          paid: 0,
          outstanding: 0,
          stranded: 0,
        };
        groups.set(key, group);
      }
      const line = buildLine(patient, charge, entries);
      group.lines.push(line);
      group.due += line.due;
      group.paid += line.paid;
      if (cancelled) group.stranded += line.paid;
      if (isSettleable(charge)) group.outstanding += line.outstanding;
    }
  }

  for (const group of groups.values()) {
    group.lines.sort(
      (a, b) =>
        b.charge.addedOn.localeCompare(a.charge.addedOn) ||
        a.charge.id.localeCompare(b.charge.id),
    );
  }

  return [...groups.values()].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "referral" ? -1 : 1;
    return (
      b.outstanding - a.outstanding || a.supplier.localeCompare(b.supplier)
    );
  });
}

function emptyLedger(): Ledger {
  return {
    billed: 0,
    collected: 0,
    refunded: 0,
    credit: 0,
    patientDue: 0,
    labCost: 0,
    referralCost: 0,
    settled: 0,
    supplierDue: 0,
    strandedCost: 0,
    profit: 0,
    billedProfit: 0,
  };
}

export function ledgerFor(
  all: Patient[],
  entries: SupplierPayment[] = payments,
): Ledger {
  const ledger = emptyLedger();

  for (const patient of all) {
    ledger.collected += paidTotal(patient);
    ledger.refunded += refundedTotal(patient);
    ledger.credit += creditTotal(patient);

    for (const charge of activeCharges(patient)) {
      ledger.billed += charge.amountIqd;
      const cost = dueOf(charge);
      ledger.labCost += cost;
      if (isSettleable(charge)) {
        ledger.referralCost += cost;
        const paid = paidFor(charge.id, entries);
        ledger.settled += paid;
        ledger.supplierDue += Math.max(0, cost - paid);
      }
    }

    // A cancelled test owes the lab nothing, but anything already sent out for
    // it is real money that has to be chased, so it is counted separately
    // instead of vanishing with the line.
    for (const charge of patient.charges) {
      if (charge.status !== "cancelled") continue;
      const paid = paidFor(charge.id, entries);
      ledger.settled += paid;
      ledger.strandedCost += paid;
    }
  }

  // Cash actually still in hand: what was taken, less what was given back.
  const held = ledger.collected - ledger.refunded;
  ledger.patientDue = ledger.billed - held;
  ledger.profit = held - ledger.labCost - ledger.strandedCost;
  ledger.billedProfit = ledger.billed - ledger.labCost - ledger.strandedCost;
  return ledger;
}

export function useSettlements() {
  const entries = useSyncExternalStore(
    subscribe,
    () => payments,
    () => payments,
  );

  const record = useCallback(
    (
      line: { patient: Patient; charge: PatientCharge },
      draft: SupplierPaymentDraft,
      by: { name: string; nameAr: string; role: string; pinRef: string },
    ) => {
      const entry: SupplierPayment = {
        id: stamp("SP"),
        supplier: line.charge.provider,
        patientId: line.patient.id,
        chargeId: line.charge.id,
        date: draft.date,
        amount: draft.amount,
        currency: draft.currency,
        amountIqd: toIqd(draft.amount, draft.currency),
        method: draft.method,
        reference: draft.reference.trim(),
        at: new Date().toISOString(),
        byName: by.name,
        byNameAr: by.nameAr,
        byRole: by.role,
        pinRef: by.pinRef,
      };
      publish([...payments, entry]);
      return entry;
    },
    [],
  );

  const remove = useCallback((id: string) => {
    publish(payments.filter((payment) => payment.id !== id));
  }, []);

  /**
   * Clears every payment filed against one test, for when the test itself is
   * deleted outright. Only that test's payments go; nothing filed against any
   * other line on the record is touched.
   */
  const dropCharge = useCallback((chargeId: string) => {
    if (!payments.some((payment) => payment.chargeId === chargeId)) return;
    publish(payments.filter((payment) => payment.chargeId !== chargeId));
  }, []);

  /** Lays down opening settlements the first time the screen is opened. */
  const prime = useCallback((all: Patient[]) => {
    if (payments.length > 0) return;
    const seeded = seedSettlements(all);
    if (seeded.length > 0) publish(seeded);
  }, []);

  return { payments: entries, record, remove, dropCharge, prime };
}

/**
 * Opening balances so the ledger is not blank on a first run: the oldest
 * referred lines are settled in full, the next one part-paid, and everything
 * newer is left outstanding.
 */
export function seedSettlements(all: Patient[]): SupplierPayment[] {
  const lines: { patient: Patient; charge: PatientCharge }[] = [];
  for (const patient of all) {
    for (const charge of activeCharges(patient)) {
      if (isSettleable(charge) && charge.labCostIqd > 0) {
        lines.push({ patient, charge });
      }
    }
  }
  lines.sort(
    (a, b) =>
      a.charge.addedOn.localeCompare(b.charge.addedOn) ||
      a.charge.id.localeCompare(b.charge.id),
  );

  const seeded: SupplierPayment[] = [];
  lines.forEach((line, index) => {
    const share = index < 2 ? 1 : index === 2 ? 0.5 : 0;
    if (share === 0) return;
    const amountIqd = Math.round(line.charge.labCostIqd * share);
    seeded.push({
      id: `SP-SEED-${String(index + 1).padStart(3, "0")}`,
      supplier: line.charge.provider,
      patientId: line.patient.id,
      chargeId: line.charge.id,
      date: line.charge.addedOn,
      amount: amountIqd,
      currency: "IQD",
      amountIqd,
      method: index % 2 === 0 ? "transfer" : "cash",
      reference: `TRF-${line.charge.code}-${String(index + 1).padStart(3, "0")}`,
      at: `${line.charge.addedOn}T12:00:00.000Z`,
      byName: "Opening balance",
      byNameAr: "رصيد افتتاحي",
      byRole: "seed",
      pinRef: "SEED",
    });
  });

  return seeded;
}
