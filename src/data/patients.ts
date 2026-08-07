import { useCallback, useEffect, useState } from "react";
import { normalizeArabic } from "@/lib/transliterate";

const STORE_KEY = "lm.patients.v1";

/** A name recorded in both scripts; the Latin form is transliterated on entry. */
export type BiName = { ar: string; en: string };

export type PatientCharge = {
  id: string;
  name: string;
  nameAr: string;
  qty: number;
  unitPrice: number;
};

export type PaymentMethod = "cash" | "card" | "transfer";

export type PatientPayment = {
  id: string;
  receiptNo: string;
  amount: number;
  method: PaymentMethod;
  at: string;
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
  charges: PatientCharge[];
  payments: PatientPayment[];
  createdAt: string;
};

export type PatientDraft = Omit<
  Patient,
  "id" | "charges" | "payments" | "createdAt"
>;

export const EMPTY_DRAFT: PatientDraft = {
  given: { ar: "", en: "" },
  surname: { ar: "", en: "" },
  mother: { ar: "", en: "" },
  spouse: { ar: "", en: "" },
  dob: "",
  visitDate: "",
  referringDoctor: "",
};

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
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

export function nextReceiptNo(existing: Patient[], at: Date): string {
  const prefix = `RCP${compactDate(toDateKey(at))}`;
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

export function chargesTotal(patient: Patient): number {
  return patient.charges.reduce(
    (sum, charge) => sum + charge.qty * charge.unitPrice,
    0,
  );
}

export function paidTotal(patient: Patient): number {
  return patient.payments.reduce((sum, payment) => sum + payment.amount, 0);
}

export function balanceOf(patient: Patient): number {
  return chargesTotal(patient) - paidTotal(patient);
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

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toDateKey(date);
}

function seedPatients(): Patient[] {
  const drafts: {
    draft: PatientDraft;
    charges: PatientCharge[];
    paid: { amount: number; method: PaymentMethod; daysAgo: number }[];
  }[] = [
    {
      draft: {
        given: { ar: "أحمد", en: "Ahmad" },
        surname: { ar: "الحسن", en: "Al-Hassan" },
        mother: { ar: "سميرة", en: "Samira" },
        spouse: { ar: "رنا", en: "Rana" },
        dob: "1990-03-18",
        visitDate: daysAgo(0),
        referringDoctor: "Dr. Lina Darwish",
      },
      charges: [
        {
          id: "T-CBC",
          name: "Complete Blood Count (CBC)",
          nameAr: "صورة دم كاملة (CBC)",
          qty: 1,
          unitPrice: 45,
        },
        {
          id: "T-LFT",
          name: "Liver Function Test (LFT)",
          nameAr: "وظائف الكبد (LFT)",
          qty: 1,
          unitPrice: 65,
        },
        {
          id: "T-VITD",
          name: "Vitamin D (25-OH)",
          nameAr: "فيتامين د (25-OH)",
          qty: 1,
          unitPrice: 80,
        },
        {
          id: "T-FERR",
          name: "Serum Ferritin",
          nameAr: "الفيريتين في المصل",
          qty: 1,
          unitPrice: 55,
        },
      ],
      paid: [{ amount: 150, method: "cash", daysAgo: 0 }],
    },
    {
      draft: {
        given: { ar: "مريم", en: "Mariam" },
        surname: { ar: "الخطيب", en: "Al-Khatib" },
        mother: { ar: "هدى", en: "Huda" },
        spouse: { ar: "", en: "" },
        dob: "1998-11-02",
        visitDate: daysAgo(0),
        referringDoctor: "Dr. Hisham Nassar",
      },
      charges: [
        {
          id: "T-TSH",
          name: "Thyroid Panel (TSH, T3, T4)",
          nameAr: "فحص الغدة الدرقية (TSH, T3, T4)",
          qty: 1,
          unitPrice: 95,
        },
        {
          id: "T-CBC",
          name: "Complete Blood Count (CBC)",
          nameAr: "صورة دم كاملة (CBC)",
          qty: 1,
          unitPrice: 45,
        },
      ],
      paid: [{ amount: 140, method: "card", daysAgo: 0 }],
    },
    {
      draft: {
        given: { ar: "خالد", en: "Khaled" },
        surname: { ar: "درويش", en: "Darwish" },
        mother: { ar: "فاطمة", en: "Fatima" },
        spouse: { ar: "ليلى", en: "Layla" },
        dob: "1975-06-27",
        visitDate: daysAgo(1),
        referringDoctor: "Dr. Lina Darwish",
      },
      charges: [
        {
          id: "T-HBA1C",
          name: "HbA1c",
          nameAr: "السكر التراكمي (HbA1c)",
          qty: 1,
          unitPrice: 60,
        },
        {
          id: "T-LIPID",
          name: "Lipid Profile",
          nameAr: "صورة الدهون",
          qty: 1,
          unitPrice: 70,
        },
        {
          id: "T-RFT",
          name: "Renal Function Test",
          nameAr: "وظائف الكلى",
          qty: 1,
          unitPrice: 65,
        },
      ],
      paid: [{ amount: 195, method: "cash", daysAgo: 1 }],
    },
    {
      draft: {
        given: { ar: "نور", en: "Nour" },
        surname: { ar: "حداد", en: "Haddad" },
        mother: { ar: "عبير", en: "Abeer" },
        spouse: { ar: "سامي", en: "Sami" },
        dob: "1993-01-09",
        visitDate: daysAgo(3),
        referringDoctor: "Dr. Rami Kanaan",
      },
      charges: [
        {
          id: "T-CBC",
          name: "Complete Blood Count (CBC)",
          nameAr: "صورة دم كاملة (CBC)",
          qty: 1,
          unitPrice: 45,
        },
        {
          id: "T-IRON",
          name: "Iron Studies",
          nameAr: "دراسة الحديد",
          qty: 1,
          unitPrice: 75,
        },
      ],
      paid: [{ amount: 60, method: "cash", daysAgo: 3 }],
    },
    {
      draft: {
        given: { ar: "عبدالله", en: "Abdullah" },
        surname: { ar: "المصري", en: "Al-Masri" },
        mother: { ar: "زينب", en: "Zainab" },
        spouse: { ar: "", en: "" },
        dob: "1962-08-14",
        visitDate: daysAgo(9),
        referringDoctor: "Dr. Hisham Nassar",
      },
      charges: [
        {
          id: "T-PSA",
          name: "PSA (Total)",
          nameAr: "مستضد البروستاتا (PSA)",
          qty: 1,
          unitPrice: 85,
        },
      ],
      paid: [{ amount: 85, method: "transfer", daysAgo: 9 }],
    },
  ];

  const patients: Patient[] = [];
  let paymentSerial = 0;
  for (const entry of drafts) {
    const id = nextPatientId(entry.draft.visitDate, patients);
    const payments: PatientPayment[] = [];
    for (const payment of entry.paid) {
      const at = new Date();
      at.setDate(at.getDate() - payment.daysAgo);
      paymentSerial += 1;
      payments.push({
        id: `PM-${String(paymentSerial).padStart(3, "0")}`,
        receiptNo: nextReceiptNo(
          [
            ...patients,
            { ...entry.draft, id, charges: [], payments, createdAt: "" },
          ],
          at,
        ),
        amount: payment.amount,
        method: payment.method,
        at: at.toISOString(),
      });
    }
    patients.push({
      ...entry.draft,
      id,
      charges: entry.charges,
      payments,
      createdAt: new Date().toISOString(),
    });
  }
  return patients;
}

function read(): Patient[] | null {
  try {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Patient[];
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function usePatients() {
  const [patients, setPatients] = useState<Patient[]>(() => {
    const stored = read();
    if (stored) return stored;
    const seeded = seedPatients();
    window.localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
    return seeded;
  });

  useEffect(() => {
    window.localStorage.setItem(STORE_KEY, JSON.stringify(patients));
  }, [patients]);

  const create = useCallback(
    (draft: PatientDraft) => {
      const patient: Patient = {
        ...draft,
        id: nextPatientId(draft.visitDate, patients),
        charges: [],
        payments: [],
        createdAt: new Date().toISOString(),
      };
      setPatients((prev) => [patient, ...prev]);
      return patient;
    },
    [patients],
  );

  const update = useCallback((id: string, draft: PatientDraft) => {
    setPatients((prev) =>
      prev.map((patient) =>
        patient.id === id ? { ...patient, ...draft } : patient,
      ),
    );
  }, []);

  const remove = useCallback((id: string) => {
    setPatients((prev) => prev.filter((patient) => patient.id !== id));
  }, []);

  return { patients, create, update, remove };
}
