import { normalizeArabic } from "@/lib/transliterate";
import type { Currency } from "@/lib/money";

/** Work done on the bench, or a sample sent out to a performing lab. */
export type TestKind = "in_house" | "referral";

export const TEST_KINDS: TestKind[] = ["in_house", "referral"];

/**
 * A catalogue line is a reference sheet, not a price list the front desk is
 * held to. Two prices are kept apart on purpose: `providerPrice` is the
 * lab-to-lab price the performing lab bills PMP, and `pmpPrice` is what the
 * patient is quoted. Both are in the provider's currency, and the amounts
 * actually applied are typed in per visit.
 */
export type CatalogTest = {
  id: string;
  code: string;
  name: string;
  nameAr: string;
  provider: string;
  providerAr: string;
  kind: TestKind;
  currency: Currency;
  /** Lab-to-lab price: what the performing lab charges PMP. */
  providerPrice: number;
  /** Counter price: what the patient is quoted. */
  pmpPrice: number;
  /** Seeds the expected release date; the front desk can always override it. */
  turnaroundDays: number;
  /**
   * Sold once for a couple. The second half is booked at zero so it is never
   * billed or costed twice.
   */
  duoPair?: boolean;
};

export const CATALOG: CatalogTest[] = [
  {
    id: "T-CBC",
    code: "CBC",
    name: "Complete Blood Count",
    nameAr: "صورة دم كاملة",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 6000,
    pmpPrice: 10000,
    turnaroundDays: 0,
  },
  {
    id: "T-ESR",
    code: "ESR",
    name: "Erythrocyte Sedimentation Rate",
    nameAr: "سرعة ترسيب الدم",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 2500,
    pmpPrice: 5000,
    turnaroundDays: 0,
  },
  {
    id: "T-BLOODGRP",
    code: "ABO",
    name: "Blood Group and Rh",
    nameAr: "فصيلة الدم وعامل ريسوس",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 2000,
    pmpPrice: 5000,
    turnaroundDays: 0,
  },
  {
    id: "T-FBS",
    code: "FBS",
    name: "Fasting Blood Sugar",
    nameAr: "سكر الدم الصائم",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 2000,
    pmpPrice: 5000,
    turnaroundDays: 0,
  },
  {
    id: "T-HBA1C",
    code: "HbA1c",
    name: "Glycated Haemoglobin (HbA1c)",
    nameAr: "السكر التراكمي (HbA1c)",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 9000,
    pmpPrice: 17500,
    turnaroundDays: 1,
  },
  {
    id: "T-LIPID",
    code: "LIPID",
    name: "Lipid Profile",
    nameAr: "صورة الدهون",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 10000,
    pmpPrice: 20000,
    turnaroundDays: 1,
  },
  {
    id: "T-LFT",
    code: "LFT",
    name: "Liver Function Test",
    nameAr: "وظائف الكبد",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 11000,
    pmpPrice: 22500,
    turnaroundDays: 1,
  },
  {
    id: "T-RFT",
    code: "RFT",
    name: "Renal Function Test",
    nameAr: "وظائف الكلى",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 10000,
    pmpPrice: 20000,
    turnaroundDays: 1,
  },
  {
    id: "T-GUE",
    code: "GUE",
    name: "General Urine Examination",
    nameAr: "فحص إدرار عام",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 2500,
    pmpPrice: 6000,
    turnaroundDays: 0,
  },
  {
    id: "T-GSE",
    code: "GSE",
    name: "General Stool Examination",
    nameAr: "فحص براز عام",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 2500,
    pmpPrice: 6000,
    turnaroundDays: 0,
  },
  {
    id: "T-FERR",
    code: "FERR",
    name: "Serum Ferritin",
    nameAr: "الفيريتين في المصل",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 14000,
    pmpPrice: 25000,
    turnaroundDays: 1,
  },
  {
    id: "T-IRON",
    code: "IRON",
    name: "Iron Studies (Fe, TIBC)",
    nameAr: "دراسة الحديد (حديد، سعة الربط)",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 15000,
    pmpPrice: 28000,
    turnaroundDays: 1,
  },
  {
    id: "T-TSH",
    code: "TFT",
    name: "Thyroid Panel (TSH, T3, T4)",
    nameAr: "فحص الغدة الدرقية (TSH, T3, T4)",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 22000,
    pmpPrice: 40000,
    turnaroundDays: 2,
  },
  {
    id: "T-VITD",
    code: "VIT-D",
    name: "Vitamin D (25-OH)",
    nameAr: "فيتامين د (25-OH)",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 24000,
    pmpPrice: 42500,
    turnaroundDays: 2,
  },
  {
    id: "T-VITB12",
    code: "B12",
    name: "Vitamin B12",
    nameAr: "فيتامين ب 12",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 18000,
    pmpPrice: 32500,
    turnaroundDays: 2,
  },
  {
    id: "T-PSA",
    code: "PSA",
    name: "PSA (Total)",
    nameAr: "مستضد البروستاتا (PSA)",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 20000,
    pmpPrice: 37500,
    turnaroundDays: 2,
  },
  {
    id: "T-BHCG",
    code: "B-hCG",
    name: "Beta hCG (Quantitative)",
    nameAr: "هرمون الحمل الكمي (Beta hCG)",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 18000,
    pmpPrice: 32500,
    turnaroundDays: 1,
  },
  {
    id: "T-HORM",
    code: "HORM",
    name: "Female Hormone Panel (FSH, LH, E2, PRL)",
    nameAr: "فحص الهرمونات النسائية (FSH, LH, E2, PRL)",
    provider: "Baghdad Medical Reference",
    providerAr: "بغداد الطبي المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 45000,
    pmpPrice: 80000,
    turnaroundDays: 3,
  },
  {
    id: "T-HBSAG",
    code: "HBsAg",
    name: "Hepatitis B Surface Antigen",
    nameAr: "المستضد السطحي لالتهاب الكبد ب",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 7000,
    pmpPrice: 15000,
    turnaroundDays: 1,
  },
  {
    id: "T-HCV",
    code: "HCV",
    name: "Hepatitis C Antibody",
    nameAr: "الأجسام المضادة لالتهاب الكبد سي",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 8000,
    pmpPrice: 17500,
    turnaroundDays: 1,
  },
  {
    id: "T-HPYL",
    code: "H.PYL",
    name: "H. pylori Antigen (Stool)",
    nameAr: "مستضد الملوية البوابية (براز)",
    provider: "PMP In-house",
    providerAr: "مختبر PMP",
    kind: "in_house",
    currency: "IQD",
    providerPrice: 9000,
    pmpPrice: 18000,
    turnaroundDays: 1,
  },
  {
    id: "T-CULT",
    code: "C&S",
    name: "Culture and Sensitivity",
    nameAr: "زرع وحساسية",
    provider: "Baghdad Medical Reference",
    providerAr: "بغداد الطبي المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 20000,
    pmpPrice: 35000,
    turnaroundDays: 4,
  },
  {
    id: "T-HISTO",
    code: "HISTO",
    name: "Histopathology (Small Biopsy)",
    nameAr: "علم الأمراض النسيجي (خزعة صغيرة)",
    provider: "Baghdad Medical Reference",
    providerAr: "بغداد الطبي المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 70000,
    pmpPrice: 120000,
    turnaroundDays: 7,
  },
  {
    id: "T-PAP",
    code: "PAP",
    name: "Pap Smear (Cytology)",
    nameAr: "مسحة عنق الرحم (خلوي)",
    provider: "Baghdad Medical Reference",
    providerAr: "بغداد الطبي المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 32000,
    pmpPrice: 55000,
    turnaroundDays: 5,
  },
  {
    id: "T-ANA",
    code: "ANA",
    name: "Antinuclear Antibody (ANA)",
    nameAr: "الأجسام المضادة للنواة (ANA)",
    provider: "Gulf Diagnostics",
    providerAr: "الخليج للتشخيص",
    kind: "referral",
    currency: "USD",
    providerPrice: 22,
    pmpPrice: 38,
    turnaroundDays: 5,
  },
  {
    id: "T-CELIAC",
    code: "CELIAC",
    name: "Coeliac Panel (tTG IgA, IgG)",
    nameAr: "فحص الداء البطني (tTG IgA, IgG)",
    provider: "Gulf Diagnostics",
    providerAr: "الخليج للتشخيص",
    kind: "referral",
    currency: "USD",
    providerPrice: 30,
    pmpPrice: 52,
    turnaroundDays: 6,
  },
  {
    id: "T-KARYO",
    code: "KARYO",
    name: "Karyotyping (Peripheral Blood)",
    nameAr: "تحليل الصبغيات (دم محيطي)",
    provider: "Gulf Diagnostics",
    providerAr: "الخليج للتشخيص",
    kind: "referral",
    currency: "USD",
    providerPrice: 85,
    pmpPrice: 145,
    turnaroundDays: 21,
  },
  {
    id: "T-BRCA",
    code: "BRCA",
    name: "BRCA1/2 Sequencing",
    nameAr: "تسلسل جينات BRCA1/2",
    provider: "Anadolu Genetics",
    providerAr: "الأناضول للوراثة",
    kind: "referral",
    currency: "USD",
    providerPrice: 320,
    pmpPrice: 480,
    turnaroundDays: 28,
  },
  {
    id: "T-NIPT",
    code: "NIPT",
    name: "Non-Invasive Prenatal Test",
    nameAr: "فحص ما قبل الولادة غير الجراحي",
    provider: "Anadolu Genetics",
    providerAr: "الأناضول للوراثة",
    kind: "referral",
    currency: "USD",
    providerPrice: 210,
    pmpPrice: 340,
    turnaroundDays: 14,
  },
  {
    id: "T-ALLERGY",
    code: "ALRG",
    name: "Allergy Screen (40 Allergens)",
    nameAr: "فحص الحساسية (40 مثيرًا)",
    provider: "Gulf Diagnostics",
    providerAr: "الخليج للتشخيص",
    kind: "referral",
    currency: "USD",
    providerPrice: 60,
    pmpPrice: 98,
    turnaroundDays: 8,
  },
  {
    id: "T-DUO",
    code: "DUO",
    name: "Couple Karyotype (DUO)",
    nameAr: "تحليل الصبغيات للزوجين (DUO)",
    provider: "Gulf Diagnostics",
    providerAr: "الخليج للتشخيص",
    kind: "referral",
    currency: "USD",
    providerPrice: 150,
    pmpPrice: 240,
    turnaroundDays: 21,
    duoPair: true,
  },
  {
    id: "T-DUO-THAL",
    code: "DUO-THAL",
    name: "Couple Thalassaemia Screen (DUO)",
    nameAr: "فحص الثلاسيميا للزوجين (DUO)",
    provider: "Al-Rafidain Reference Lab",
    providerAr: "مختبر الرافدين المرجعي",
    kind: "referral",
    currency: "IQD",
    providerPrice: 38000,
    pmpPrice: 65000,
    turnaroundDays: 4,
    duoPair: true,
  },
];

export function findTest(id: string): CatalogTest | undefined {
  return CATALOG.find((test) => test.id === id);
}

/** The performing labs PMP actually settles invoices with. */
export function referralProviders(): { en: string; ar: string }[] {
  const seen = new Map<string, string>();
  for (const test of CATALOG) {
    if (test.kind !== "referral") continue;
    if (!seen.has(test.provider)) seen.set(test.provider, test.providerAr);
  }
  return [...seen].map(([en, ar]) => ({ en, ar }));
}

/** Matches the code, either name, or the performing provider. */
export function searchCatalog(query: string): CatalogTest[] {
  const raw = query.trim();
  if (!raw) return CATALOG;

  const latin = raw.toLowerCase();
  const arabic = normalizeArabic(raw);

  return CATALOG.filter((test) => {
    const latinHay = [test.code, test.name, test.provider]
      .join(" ")
      .toLowerCase();
    if (latinHay.includes(latin)) return true;

    const arabicHay = normalizeArabic(`${test.nameAr} ${test.providerAr}`);
    return arabic.length > 0 && arabicHay.includes(arabic);
  });
}
