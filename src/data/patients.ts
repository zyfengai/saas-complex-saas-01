import { useCallback, useEffect, useMemo, useState } from "react";
import { normalizeArabic } from "@/lib/transliterate";
import { toIqd, type Currency } from "@/lib/money";
import { logAudit } from "@/data/audit";
import { findTest, type CatalogTest, type TestKind } from "@/data/catalog";

const STORE_KEY = "lm.patients.v2";

/** A name recorded in both scripts; the Latin form is transliterated on entry. */
export type BiName = { ar: string; en: string };

/**
 * A test booked on a visit. The catalogue price is only a reference, so the
 * amount actually agreed at the counter is stored here together with the
 * currency it was quoted in and its dinar equivalent at the house rate.
 *
 * Two sides of the money are kept apart: `price` is what the patient is
 * charged, `labCost` is what the performing lab bills PMP for the same line.
 */
export type PatientCharge = {
  id: string;
  testId: string;
  code: string;
  name: string;
  nameAr: string;
  provider: string;
  providerAr: string;
  /** In-house work carries no outside invoice; a referral is settled. */
  kind: TestKind;
  price: number;
  currency: Currency;
  amountIqd: number;
  /** Lab-to-lab price agreed for this line, in `labCurrency`. */
  labCost: number;
  labCurrency: Currency;
  labCostIqd: number;
  /**
   * The second half of a couple's DUO test, booked at zero because its partner
   * line already carries the fee. It is never billed or costed again.
   */
  duo: boolean;
  /** Hand-entered by the front desk when the test is booked. */
  expectedRelease: string;
  addedOn: string;
  /** Cancelled lines stay on the record but never reach a receipt or a total. */
  status: "active" | "cancelled";
  cancelledOn: string | null;
  /**
   * Why the test was dropped, and who signed for it. A cancellation moves
   * money, so it is never accepted without a reason on the record.
   */
  cancelReason: string;
  cancelledBy: string;
  cancelledByAr: string;
  cancelledPinRef: string;
  cancelledAt: string | null;
};

export type PaymentMethod = "cash" | "card" | "transfer";

export type PatientPayment = {
  id: string;
  receiptNo: string;
  /** Collection day. A patient may only be receipted once per day. */
  date: string;
  amount: number;
  currency: Currency;
  amountIqd: number;
  method: PaymentMethod;
  at: string;
};

/**
 * Money given back, or kept on account, when a test is cancelled.
 *
 * `refund` is cash that physically left the till; `credit` is money the lab
 * keeps against the patient's future work. Both are tied to the one test that
 * was cancelled, so a refund can never quietly reach across to another line.
 */
export type RefundMode = "refund" | "credit";

export type PatientRefund = {
  id: string;
  chargeId: string;
  date: string;
  amountIqd: number;
  mode: RefundMode;
  reason: string;
  at: string;
  byName: string;
  byNameAr: string;
  byRole: string;
  pinRef: string;
};

export type Patient = {
  id: string;
  given: BiName;
  surname: BiName;
  mother: BiName;
  spouse: BiName;
  dob: string;
  visitDate: string;
  referringDoctor: string;
  /** Where results are announced from; both are optional at the counter. */
  phone: string;
  email: string;
  /**
   * Families are received together, so a relative is a full patient record in
   * its own right, with its own number and ledger, pointing at the patient it
   * was registered under.
   */
  householdOf: string | null;
  charges: PatientCharge[];
  payments: PatientPayment[];
  refunds: PatientRefund[];
  createdAt: string;
  /**
   * An everyday delete does not destroy the file, it moves it to the deleted
   * file. Only Admin Ibrahim can read that file or empty it. Every screen that
   * counts money or work reads the working list, which never includes these.
   */
  deletedAt: string | null;
  deletedBy: string;
  deletedByAr: string;
  deletedByRole: string;
  deletedPinRef: string;
  /**
   * Set on a relative that went with the record it was filed under, so putting
   * the household back restores exactly what was taken and nothing else.
   */
  deletedWith: string | null;
};

export type PatientDraft = Omit<
  Patient,
  | "id"
  | "charges"
  | "payments"
  | "refunds"
  | "createdAt"
  | "deletedAt"
  | "deletedBy"
  | "deletedByAr"
  | "deletedByRole"
  | "deletedPinRef"
  | "deletedWith"
>;

export type ChargeDraft = {
  testId: string;
  price: number;
  currency: Currency;
  /** Lab-to-lab price for this line; ignored when the price is zero. */
  labCost: number;
  labCurrency: Currency;
  expectedRelease: string;
};

export type PaymentDraft = {
  date: string;
  amount: number;
  currency: Currency;
  method: PaymentMethod;
};

export type VisitDraft = {
  charges: ChargeDraft[];
  payment: PaymentDraft | null;
};

export type VisitResult =
  | { ok: true; receiptNo: string | null }
  | { ok: false; conflict: PatientPayment };

/** Who signed for the action, carried through to the audit line. */
export type Operator = {
  name: string;
  nameAr: string;
  role: string;
  pinRef: string;
};

/**
 * A cancellation always carries a reason. `mode` decides what happens to money
 * already collected: hand it back, keep it on account, or leave it alone when
 * the patient had not paid for this test yet.
 */
export type CancelDraft = {
  reason: string;
  mode: RefundMode | "none";
  amountIqd: number;
  by: Operator;
};

export type CancelResult =
  | { ok: true; refund: PatientRefund | null }
  | {
      ok: false;
      reason: "missing" | "gone" | "no-reason" | "over-cap";
      cap?: number;
    };

export const EMPTY_DRAFT: PatientDraft = {
  given: { ar: "", en: "" },
  surname: { ar: "", en: "" },
  mother: { ar: "", en: "" },
  spouse: { ar: "", en: "" },
  dob: "",
  visitDate: "",
  referringDoctor: "",
  phone: "",
  email: "",
  householdOf: null,
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

function compactDate(isoDate: string): string {
  return isoDate.replace(/-/g, "");
}

/**
 * Patient numbers are PMP + the visit date + a serial that is unique within
 * that date, with no separators, e.g. PMP20260807004.
 */
export function nextPatientId(visitDate: string, existing: Patient[]): string {
  const prefix = `PMP${compactDate(visitDate)}`;
  let highest = 0;
  for (const patient of existing) {
    if (!patient.id.startsWith(prefix)) continue;
    const serial = Number(patient.id.slice(prefix.length));
    if (Number.isFinite(serial) && serial > highest) highest = serial;
  }
  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
}

export function nextReceiptNo(existing: Patient[], date: string): string {
  const prefix = `RCP${compactDate(date)}`;
  let highest = 0;
  for (const patient of existing) {
    for (const payment of patient.payments) {
      if (!payment.receiptNo.startsWith(prefix)) continue;
      const serial = Number(payment.receiptNo.slice(prefix.length));
      if (Number.isFinite(serial) && serial > highest) highest = serial;
    }
  }
  return `${prefix}${String(highest + 1).padStart(3, "0")}`;
}

/** Cancelled tests are excluded from every total and from every receipt. */
export function activeCharges(patient: Patient): PatientCharge[] {
  return patient.charges.filter((charge) => charge.status !== "cancelled");
}

/** All ledger totals are kept in dinars, the currency the lab settles in. */
export function chargesTotal(patient: Patient): number {
  return activeCharges(patient).reduce(
    (sum, charge) => sum + charge.amountIqd,
    0,
  );
}

/**
 * What the performing labs and the bench cost PMP for this patient. DUO second
 * halves contribute nothing: their cost sits on the partner line.
 */
export function labCostTotal(patient: Patient): number {
  return activeCharges(patient).reduce(
    (sum, charge) => sum + (charge.duo ? 0 : charge.labCostIqd),
    0,
  );
}

export function paidTotal(patient: Patient): number {
  return patient.payments.reduce((sum, payment) => sum + payment.amountIqd, 0);
}

/** Cash handed back to the patient. Credit kept on account is not cash. */
export function refundedTotal(patient: Patient): number {
  return (patient.refunds ?? [])
    .filter((refund) => refund.mode === "refund")
    .reduce((sum, refund) => sum + refund.amountIqd, 0);
}

/** Money the lab kept against this patient's future work. */
export function creditTotal(patient: Patient): number {
  return (patient.refunds ?? [])
    .filter((refund) => refund.mode === "credit")
    .reduce((sum, refund) => sum + refund.amountIqd, 0);
}

/** What the lab is still holding: collected less anything handed back. */
export function netCollected(patient: Patient): number {
  return paidTotal(patient) - refundedTotal(patient);
}

/**
 * Positive means the patient still owes; negative means the lab is holding
 * money for them, which is what a credit looks like once its test is gone.
 */
export function balanceOf(patient: Patient): number {
  return chargesTotal(patient) - netCollected(patient);
}

/** Already given back or credited against this one test. */
export function settledOnCharge(patient: Patient, chargeId: string): number {
  return (patient.refunds ?? [])
    .filter((refund) => refund.chargeId === chargeId)
    .reduce((sum, refund) => sum + refund.amountIqd, 0);
}

export function refundsForCharge(
  patient: Patient,
  chargeId: string,
): PatientRefund[] {
  return (patient.refunds ?? []).filter(
    (refund) => refund.chargeId === chargeId,
  );
}

/**
 * The most that may be given back when this test is cancelled. Two limits
 * apply at once and the tighter one wins: never more than the cash still held
 * from this patient, and never more than this one test was charged at, less
 * whatever was already returned against it. Between them, a cancellation can
 * neither hand back money that was never taken nor reach across to a test the
 * patient is keeping.
 */
export function refundCapFor(patient: Patient, charge: PatientCharge): number {
  const cashHeld = netCollected(patient);
  const lineLeft = charge.amountIqd - settledOnCharge(patient, charge.id);
  return Math.max(0, Math.min(cashHeld, lineLeft));
}

/**
 * The line a zero-priced DUO half rides on: the same test, booked the same day
 * on this patient or on someone else in the household, at a real price.
 */
export function duoPartnerOf(
  all: Patient[],
  patient: Patient,
  charge: PatientCharge,
): { patient: Patient; charge: PatientCharge } | null {
  if (!charge.duo) return null;
  const headId = patient.householdOf ?? patient.id;
  const family = all.filter(
    (entry) =>
      entry.id === headId ||
      entry.householdOf === headId ||
      entry.id === patient.id,
  );

  for (const peer of family) {
    for (const line of peer.charges) {
      if (line.id === charge.id) continue;
      if (line.status === "cancelled") continue;
      if (line.testId !== charge.testId) continue;
      if (line.addedOn !== charge.addedOn) continue;
      if (line.duo) continue;
      return { patient: peer, charge: line };
    }
  }
  return null;
}

/** The receipt already issued to this patient on that day, if any. */
export function paymentOn(
  patient: Patient,
  date: string,
): PatientPayment | undefined {
  return patient.payments.find((payment) => payment.date === date);
}

export function fullName(patient: Patient, lang: "en" | "ar"): string {
  const given = lang === "ar" ? patient.given.ar : patient.given.en;
  const surname = lang === "ar" ? patient.surname.ar : patient.surname.en;
  return [given, surname].filter(Boolean).join(" ").trim();
}

export function ageFrom(dob: string, on = new Date()): number | null {
  if (!dob) return null;
  const birth = new Date(`${dob}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  let age = on.getFullYear() - birth.getFullYear();
  const monthDelta = on.getMonth() - birth.getMonth();
  if (monthDelta < 0 || (monthDelta === 0 && on.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

/** Results are always ordered by visit date, most recent first. */
export function sortByVisitDate(patients: Patient[]): Patient[] {
  return [...patients].sort((a, b) => {
    if (a.visitDate === b.visitDate) return b.id.localeCompare(a.id);
    return a.visitDate < b.visitDate ? 1 : -1;
  });
}

export type Household = { main: Patient; members: Patient[] };

export function membersOf(patients: Patient[], mainId: string): Patient[] {
  return sortByVisitDate(
    patients.filter((patient) => patient.householdOf === mainId),
  ).reverse();
}

/**
 * Everyone else filed under the same household, whether the patient in hand is
 * the one it was opened under or one of the relatives.
 */
export function householdPeers(
  patients: Patient[],
  patient: Patient,
): Patient[] {
  const headId = patient.householdOf ?? patient.id;
  return patients.filter(
    (entry) =>
      entry.id !== patient.id &&
      (entry.id === headId || entry.householdOf === headId),
  );
}

/**
 * Relatives are listed under the patient they were registered against. A
 * relative whose main record is gone is treated as its own head so it can
 * never drop out of the ledger.
 */
export function groupHouseholds(
  all: Patient[],
  visible: Patient[],
): Household[] {
  const byId = new Map(all.map((patient) => [patient.id, patient]));
  const heads = new Map<string, Patient>();

  for (const patient of visible) {
    const head =
      patient.householdOf && byId.has(patient.householdOf)
        ? byId.get(patient.householdOf)!
        : patient;
    heads.set(head.id, head);
  }

  return sortByVisitDate([...heads.values()]).map((main) => ({
    main,
    members: membersOf(all, main.id),
  }));
}

export function searchPatients(patients: Patient[], query: string): Patient[] {
  const raw = query.trim();
  if (!raw) return sortByVisitDate(patients);

  const latin = raw.toLowerCase();
  const arabic = normalizeArabic(raw);

  const matches = patients.filter((patient) => {
    const latinHay = [
      patient.id,
      patient.given.en,
      patient.surname.en,
      patient.mother.en,
      patient.spouse.en,
      patient.referringDoctor,
      patient.visitDate,
      patient.phone,
      patient.email,
      ...patient.payments.map((payment) => payment.receiptNo),
    ]
      .join(" ")
      .toLowerCase();

    if (latinHay.includes(latin)) return true;

    const arabicHay = normalizeArabic(
      [
        patient.given.ar,
        patient.surname.ar,
        patient.mother.ar,
        patient.spouse.ar,
      ].join(" "),
    );
    return arabic.length > 0 && arabicHay.includes(arabic);
  });

  return sortByVisitDate(matches);
}

function buildCharge(
  patientId: string,
  serial: number,
  draft: ChargeDraft,
  test: CatalogTest,
  addedOn: string,
): PatientCharge {
  // A line typed in at zero is the second half of a couple's DUO test: the
  // partner line already carries both the fee and the lab's invoice, so this
  // one must never add a cost of its own. Forcing it here rather than in the
  // form means no screen can book a double charge by accident.
  const duo = draft.price === 0;
  const labCost = duo ? 0 : draft.labCost;
  const labCurrency = duo ? draft.currency : draft.labCurrency;

  return {
    id: `${patientId}-C${String(serial).padStart(3, "0")}`,
    testId: test.id,
    code: test.code,
    name: test.name,
    nameAr: test.nameAr,
    provider: test.provider,
    providerAr: test.providerAr,
    kind: test.kind,
    price: draft.price,
    currency: draft.currency,
    amountIqd: toIqd(draft.price, draft.currency),
    labCost,
    labCurrency,
    labCostIqd: toIqd(labCost, labCurrency),
    duo,
    expectedRelease: draft.expectedRelease,
    addedOn,
    status: "active",
    cancelledOn: null,
    cancelReason: "",
    cancelledBy: "",
    cancelledByAr: "",
    cancelledPinRef: "",
    cancelledAt: null,
  };
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateKey(date);
}

export function seedPatients(): Patient[] {
  const drafts: {
    key: string;
    /** Key of the patient this relative was registered under. */
    under?: string;
    draft: Omit<PatientDraft, "householdOf">;
    tests: string[];
    cancelled?: number[];
    /** Indexes booked at zero — the second half of a couple's DUO test. */
    zero?: number[];
    paid: { amount: number; currency: Currency; method: PaymentMethod } | null;
  }[] = [
    {
      key: "ahmad",
      draft: {
        given: { ar: "أحمد", en: "Ahmad" },
        surname: { ar: "الحسن", en: "Al-Hassan" },
        mother: { ar: "سميرة", en: "Samira" },
        spouse: { ar: "رنا", en: "Rana" },
        dob: "1990-03-18",
        visitDate: daysAgo(0),
        referringDoctor: "Dr. Lina Darwish",
        phone: "+964 770 481 2233",
        email: "ahmad.hassan@example.iq",
      },
      tests: ["T-CBC", "T-LFT", "T-VITD", "T-FERR", "T-DUO"],
      cancelled: [3],
      paid: { amount: 60000, currency: "IQD", method: "cash" },
    },
    {
      key: "rana",
      under: "ahmad",
      draft: {
        given: { ar: "رنا", en: "Rana" },
        surname: { ar: "الحسن", en: "Al-Hassan" },
        mother: { ar: "نجاة", en: "Najat" },
        spouse: { ar: "أحمد", en: "Ahmad" },
        dob: "1992-07-05",
        visitDate: daysAgo(0),
        referringDoctor: "Dr. Lina Darwish",
        phone: "+964 770 481 2244",
        email: "",
      },
      tests: ["T-CBC", "T-VITB12", "T-DUO"],
      zero: [2],
      paid: null,
    },
    {
      key: "yousef",
      under: "ahmad",
      draft: {
        given: { ar: "يوسف", en: "Yousef" },
        surname: { ar: "الحسن", en: "Al-Hassan" },
        mother: { ar: "رنا", en: "Rana" },
        spouse: { ar: "", en: "" },
        dob: "2016-02-20",
        visitDate: daysAgo(0),
        referringDoctor: "Dr. Lina Darwish",
        phone: "+964 770 481 2233",
        email: "",
      },
      tests: ["T-GSE", "T-HPYL"],
      paid: null,
    },
    {
      key: "mariam",
      draft: {
        given: { ar: "مريم", en: "Mariam" },
        surname: { ar: "الخطيب", en: "Al-Khatib" },
        mother: { ar: "هدى", en: "Huda" },
        spouse: { ar: "", en: "" },
        dob: "1998-11-02",
        visitDate: daysAgo(0),
        referringDoctor: "Dr. Hisham Nassar",
        phone: "+964 751 902 6677",
        email: "mariam.khatib@example.iq",
      },
      tests: ["T-TSH", "T-CBC"],
      paid: { amount: 50000, currency: "IQD", method: "card" },
    },
    {
      key: "khaled",
      draft: {
        given: { ar: "خالد", en: "Khaled" },
        surname: { ar: "درويش", en: "Darwish" },
        mother: { ar: "فاطمة", en: "Fatima" },
        spouse: { ar: "ليلى", en: "Layla" },
        dob: "1975-06-27",
        visitDate: daysAgo(1),
        referringDoctor: "Dr. Lina Darwish",
        phone: "+964 780 334 1190",
        email: "khaled.darwish@example.iq",
      },
      tests: ["T-HBA1C", "T-LIPID", "T-RFT"],
      paid: { amount: 57500, currency: "IQD", method: "cash" },
    },
    {
      key: "nour",
      draft: {
        given: { ar: "نور", en: "Nour" },
        surname: { ar: "حداد", en: "Haddad" },
        mother: { ar: "عبير", en: "Abeer" },
        spouse: { ar: "سامي", en: "Sami" },
        dob: "1993-01-09",
        visitDate: daysAgo(3),
        referringDoctor: "Dr. Rami Kanaan",
        phone: "+964 771 556 8842",
        email: "nour.haddad@example.iq",
      },
      tests: ["T-CELIAC", "T-CBC"],
      paid: { amount: 40, currency: "USD", method: "transfer" },
    },
    {
      key: "abdullah",
      draft: {
        given: { ar: "عبدالله", en: "Abdullah" },
        surname: { ar: "المصري", en: "Al-Masri" },
        mother: { ar: "زينب", en: "Zainab" },
        spouse: { ar: "", en: "" },
        dob: "1962-08-14",
        visitDate: daysAgo(9),
        referringDoctor: "Dr. Hisham Nassar",
        phone: "+964 750 217 3308",
        email: "abdullah.masri@example.iq",
      },
      tests: ["T-PSA"],
      paid: { amount: 37500, currency: "IQD", method: "transfer" },
    },
  ];

  const patients: Patient[] = [];
  const idByKey = new Map<string, string>();

  for (const entry of drafts) {
    const id = nextPatientId(entry.draft.visitDate, patients);
    const visitDate = entry.draft.visitDate;
    idByKey.set(entry.key, id);

    const charges: PatientCharge[] = [];
    entry.tests.forEach((testId, index) => {
      const test = findTest(testId);
      if (!test) return;
      const free = entry.zero?.includes(index) ?? false;
      const charge = buildCharge(
        id,
        index + 1,
        {
          testId,
          price: free ? 0 : test.pmpPrice,
          currency: test.currency,
          labCost: test.providerPrice,
          labCurrency: test.currency,
          expectedRelease: addDays(visitDate, test.turnaroundDays),
        },
        test,
        visitDate,
      );
      if (entry.cancelled?.includes(index)) {
        charge.status = "cancelled";
        charge.cancelledOn = visitDate;
      }
      charges.push(charge);
    });

    const payments: PatientPayment[] = [];
    if (entry.paid) {
      payments.push({
        id: `${id}-P001`,
        receiptNo: nextReceiptNo(patients, visitDate),
        date: visitDate,
        amount: entry.paid.amount,
        currency: entry.paid.currency,
        amountIqd: toIqd(entry.paid.amount, entry.paid.currency),
        method: entry.paid.method,
        at: `${visitDate}T10:30:00`,
      });
    }

    patients.push({
      ...entry.draft,
      householdOf: entry.under ? (idByKey.get(entry.under) ?? null) : null,
      id,
      charges,
      payments,
      refunds: [],
      createdAt: `${visitDate}T09:15:00`,
      deletedAt: null,
      deletedBy: "",
      deletedByAr: "",
      deletedByRole: "",
      deletedPinRef: "",
      deletedWith: null,
    });
  }
  return patients;
}

/**
 * Fills in the lab-to-lab side of a line written before settlements existed.
 * The catalogue is the only reference available, so it is used as the agreed
 * cost — except on a zero-priced DUO half, which must stay costless.
 */
function migrateCharge(charge: PatientCharge): PatientCharge {
  const test = findTest(charge.testId);
  const duo = charge.duo ?? charge.price === 0;
  const kind =
    charge.kind ??
    test?.kind ??
    (charge.provider === "PMP In-house" ? "in_house" : "referral");

  if (charge.labCostIqd !== undefined && charge.duo !== undefined) {
    return { ...charge, kind };
  }

  const labCurrency = charge.labCurrency ?? test?.currency ?? charge.currency;
  const labCost = duo ? 0 : (charge.labCost ?? test?.providerPrice ?? 0);

  return {
    ...charge,
    kind,
    duo,
    labCost,
    labCurrency,
    labCostIqd: toIqd(labCost, labCurrency),
  };
}

function read(): Patient[] | null {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Patient[];
    if (!Array.isArray(parsed)) return null;
    // Records written before households, cancellations and lab costs existed
    // are still readable, so nothing typed at the counter is lost on upgrade.
    return parsed.map((patient) => ({
      ...patient,
      householdOf: patient.householdOf ?? null,
      phone: patient.phone ?? "",
      email: patient.email ?? "",
      charges: (patient.charges ?? []).map((charge) =>
        migrateCharge({
          ...charge,
          status: charge.status ?? "active",
          cancelledOn: charge.cancelledOn ?? null,
          cancelReason: charge.cancelReason ?? "",
          cancelledBy: charge.cancelledBy ?? "",
          cancelledByAr: charge.cancelledByAr ?? "",
          cancelledPinRef: charge.cancelledPinRef ?? "",
          cancelledAt: charge.cancelledAt ?? null,
        }),
      ),
      payments: patient.payments ?? [],
      refunds: patient.refunds ?? [],
      deletedAt: patient.deletedAt ?? null,
      deletedBy: patient.deletedBy ?? "",
      deletedByAr: patient.deletedByAr ?? "",
      deletedByRole: patient.deletedByRole ?? "",
      deletedPinRef: patient.deletedPinRef ?? "",
      deletedWith: patient.deletedWith ?? null,
    }));
  } catch {
    return null;
  }
}

export function usePatients() {
  const [all, setPatients] = useState<Patient[]>(() => {
    const stored = read();
    if (stored) return stored;
    const seeded = seedPatients();
    window.localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
    return seeded;
  });

  useEffect(() => {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(all));
  }, [all]);

  /**
   * The working list. Deleted files are held back here rather than at each
   * call site, so searches, ledgers, receipts, results and every report stop
   * seeing a deleted patient without any of them having to remember to ask.
   */
  const patients = useMemo(
    () => all.filter((patient) => !patient.deletedAt),
    [all],
  );

  /** The deleted file itself, newest first. Admin Ibrahim's alone to read. */
  const deleted = useMemo(
    () =>
      all
        .filter((patient) => Boolean(patient.deletedAt))
        .sort((a, b) => (b.deletedAt ?? "").localeCompare(a.deletedAt ?? "")),
    [all],
  );

  const create = useCallback(
    (draft: PatientDraft) => {
      const patient: Patient = {
        ...draft,
        id: nextPatientId(draft.visitDate, all),
        charges: [],
        payments: [],
        refunds: [],
        createdAt: new Date().toISOString(),
        deletedAt: null,
        deletedBy: "",
        deletedByAr: "",
        deletedByRole: "",
        deletedPinRef: "",
        deletedWith: null,
      };
      setPatients((prev) => [patient, ...prev]);
      return patient;
    },
    [all],
  );

  const update = useCallback((id: string, draft: PatientDraft) => {
    setPatients((prev) =>
      prev.map((patient) =>
        patient.id === id ? { ...patient, ...draft } : patient,
      ),
    );
  }, []);

  /**
   * The everyday delete. The file leaves the working list — searches, ledgers,
   * receipts and every report stop seeing it — but nothing is destroyed: it
   * moves to the deleted file, which only Admin Ibrahim can open.
   *
   * Relatives filed under the record go with it, marked so that putting the
   * household back restores exactly what was taken. A relative deleted on its
   * own goes alone and leaves the rest of the household standing.
   */
  const remove = useCallback(
    (id: string, by: Operator) => {
      const patient = patients.find((entry) => entry.id === id);
      if (!patient || patient.deletedAt) return;

      const at = new Date().toISOString();
      const withHead = patients.filter(
        (entry) => entry.householdOf === id && !entry.deletedAt,
      );

      setPatients((prev) =>
        prev.map((entry) => {
          const isHead = entry.id === id;
          const isRelative = entry.householdOf === id && !entry.deletedAt;
          if (!isHead && !isRelative) return entry;
          return {
            ...entry,
            deletedAt: at,
            deletedBy: by.name,
            deletedByAr: by.nameAr,
            deletedByRole: by.role,
            deletedPinRef: by.pinRef,
            deletedWith: isHead ? null : id,
          };
        }),
      );

      logAudit(
        {
          action: "remove",
          subject: "patient",
          ref: patient.id,
          label: `${fullName(patient, "en")}${
            withHead.length > 0 ? ` (+${withHead.length} in household)` : ""
          }`,
          labelAr: `${fullName(patient, "ar")}${
            withHead.length > 0 ? ` (+${withHead.length} من العائلة)` : ""
          }`,
          patientId: patient.id,
        },
        by,
      );
    },
    [patients],
  );

  /** Puts a deleted file, and whatever went with it, back on the floor. */
  const restore = useCallback(
    (id: string, by: Operator) => {
      // Looked up in `all`, not the working list: a deleted file is by
      // definition absent from the working list.
      const patient = all.find((entry) => entry.id === id);
      if (!patient || !patient.deletedAt) return;

      setPatients((prev) =>
        prev.map((entry) =>
          entry.id === id || entry.deletedWith === id
            ? {
                ...entry,
                deletedAt: null,
                deletedBy: "",
                deletedByAr: "",
                deletedByRole: "",
                deletedPinRef: "",
                deletedWith: null,
              }
            : entry,
        ),
      );

      logAudit(
        {
          action: "restore",
          subject: "patient",
          ref: patient.id,
          label: fullName(patient, "en"),
          labelAr: fullName(patient, "ar"),
          patientId: patient.id,
        },
        by,
      );
    },
    [all],
  );

  /**
   * Destroys the file for good. Admin Ibrahim alone reaches this, and only
   * from the deleted file — nothing is ever purged straight off the floor.
   */
  const purge = useCallback(
    (id: string, by: Operator) => {
      const patient = all.find((entry) => entry.id === id);
      if (!patient || !patient.deletedAt) return;

      const alsoGoing = all.filter((entry) => entry.deletedWith === id);

      setPatients((prev) =>
        prev
          .filter((entry) => entry.id !== id && entry.deletedWith !== id)
          // A relative that was deleted on its own outlives the head record and
          // becomes a file of its own rather than vanishing with it.
          .map((entry) =>
            entry.householdOf === id ? { ...entry, householdOf: null } : entry,
          ),
      );

      logAudit(
        {
          action: "purge",
          subject: "patient",
          ref: patient.id,
          label: `${fullName(patient, "en")}${
            alsoGoing.length > 0 ? ` (+${alsoGoing.length} in household)` : ""
          }`,
          labelAr: `${fullName(patient, "ar")}${
            alsoGoing.length > 0 ? ` (+${alsoGoing.length} من العائلة)` : ""
          }`,
          patientId: patient.id,
        },
        by,
      );
    },
    [all],
  );

  /**
   * A cancelled test keeps its line on the record for audit but leaves every
   * total and can never be printed on a receipt again.
   *
   * The refund, if any, is capped here rather than in the form: the amount is
   * clamped to what this one test can still give back, so no screen can hand
   * out more cash than was taken or borrow against a test being kept.
   */
  const cancelCharge = useCallback(
    (id: string, chargeId: string, draft: CancelDraft): CancelResult => {
      const patient = patients.find((entry) => entry.id === id);
      const charge = patient?.charges.find((entry) => entry.id === chargeId);
      if (!patient || !charge) return { ok: false, reason: "missing" };
      if (charge.status === "cancelled") return { ok: false, reason: "gone" };
      if (!draft.reason.trim()) return { ok: false, reason: "no-reason" };

      const cap = refundCapFor(patient, charge);
      const asked = Math.max(0, Math.round(draft.amountIqd));
      if (draft.mode !== "none" && asked > cap) {
        return { ok: false, reason: "over-cap", cap };
      }

      const now = new Date();
      const today = toDateKey(now);
      const at = now.toISOString();
      const given = draft.mode === "none" ? 0 : asked;

      const refund: PatientRefund | null =
        given > 0 && draft.mode !== "none"
          ? {
              id: `RF-${chargeId}-${patient.refunds.length + 1}`,
              chargeId,
              date: today,
              amountIqd: given,
              mode: draft.mode,
              reason: draft.reason.trim(),
              at,
              byName: draft.by.name,
              byNameAr: draft.by.nameAr,
              byRole: draft.by.role,
              pinRef: draft.by.pinRef,
            }
          : null;

      setPatients((prev) =>
        prev.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                charges: entry.charges.map((line) =>
                  line.id === chargeId
                    ? {
                        ...line,
                        status: "cancelled" as const,
                        cancelledOn: today,
                        cancelReason: draft.reason.trim(),
                        cancelledBy: draft.by.name,
                        cancelledByAr: draft.by.nameAr,
                        cancelledPinRef: draft.by.pinRef,
                        cancelledAt: at,
                      }
                    : line,
                ),
                refunds: refund ? [...entry.refunds, refund] : entry.refunds,
              }
            : entry,
        ),
      );

      return { ok: true, refund };
    },
    [patients],
  );

  /**
   * Deletes a test outright, taking its refunds with it. Everything owed on
   * account of this line disappears, and no other test on the record is
   * touched — the caller clears its supplier payments and its result to match.
   *
   * A test has no deleted file of its own, so the audit line is the only trace
   * left and is written before anything is removed.
   */
  const removeCharge = useCallback(
    (id: string, chargeId: string, by: Operator) => {
      const patient = all.find((entry) => entry.id === id);
      const charge = patient?.charges.find((line) => line.id === chargeId);
      if (!patient || !charge) return;

      logAudit(
        {
          action: "erase",
          subject: "charge",
          ref: charge.code,
          label: `${charge.name} — ${fullName(patient, "en")}`,
          labelAr: `${charge.nameAr} — ${fullName(patient, "ar")}`,
          patientId: patient.id,
        },
        by,
      );

      setPatients((prev) =>
        prev.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                charges: entry.charges.filter((line) => line.id !== chargeId),
                refunds: entry.refunds.filter(
                  (refund) => refund.chargeId !== chargeId,
                ),
              }
            : entry,
        ),
      );
    },
    [all],
  );

  /**
   * Books the tests chosen at the counter and, optionally, the single receipt
   * that patient may be issued on that day. A second receipt for the same day
   * is refused and the existing one is handed back so the desk can name it.
   */
  const addVisit = useCallback(
    (id: string, visit: VisitDraft): VisitResult => {
      const patient = patients.find((entry) => entry.id === id);
      if (!patient) return { ok: true, receiptNo: null };

      if (visit.payment) {
        const clash = paymentOn(patient, visit.payment.date);
        if (clash) return { ok: false, conflict: clash };
      }

      const today = toDateKey(new Date());
      let serial = patient.charges.length;
      const charges: PatientCharge[] = [];
      for (const draft of visit.charges) {
        const test = findTest(draft.testId);
        if (!test) continue;
        serial += 1;
        charges.push(buildCharge(id, serial, draft, test, today));
      }

      let receipt: PatientPayment | null = null;
      if (visit.payment) {
        receipt = {
          id: `${id}-P${String(patient.payments.length + 1).padStart(3, "0")}`,
          receiptNo: nextReceiptNo(patients, visit.payment.date),
          date: visit.payment.date,
          amount: visit.payment.amount,
          currency: visit.payment.currency,
          amountIqd: toIqd(visit.payment.amount, visit.payment.currency),
          method: visit.payment.method,
          at: new Date().toISOString(),
        };
      }

      setPatients((prev) =>
        prev.map((entry) =>
          entry.id === id
            ? {
                ...entry,
                charges: [...entry.charges, ...charges],
                payments: receipt
                  ? [...entry.payments, receipt]
                  : entry.payments,
              }
            : entry,
        ),
      );

      return { ok: true, receiptNo: receipt?.receiptNo ?? null };
    },
    [patients],
  );

  return {
    patients,
    deleted,
    create,
    update,
    remove,
    restore,
    purge,
    cancelCharge,
    removeCharge,
    addVisit,
  };
}
