/** Fixed exchange rate: 1 USD = 1480 IQD. */
export const USD_TO_IQD = 1480

/** Whether a test is performed in-house or referred out to a partner lab. */
export type TestType = "internal" | "referral"

export interface CatalogTest {
  id: string
  nameEn: string
  nameAr: string
  provider: string
  /** Internal: performed at PMP. Referral: sent to the provider lab. */
  type: TestType
  /** Reference price in USD, if the provider bills in USD (patient-facing). */
  priceUsd?: number
  /** Reference price in IQD, if the provider bills in IQD (patient-facing). */
  priceIqd?: number
  /** PMP (in-house) price charged to the patient, in IQD. */
  pmpPriceIqd: number
  /** Lab-to-lab cost in IQD: what PMP owes the referral lab (0 for internal tests). */
  labPriceIqd: number
  /** Manually maintained expected release date. */
  expectedRelease: string
}

export const TEST_CATALOG: CatalogTest[] = [
  { id: "T01", nameEn: "Complete Blood Count (CBC)", nameAr: "صورة دم كاملة", provider: "PMP In-house Lab", type: "internal", priceIqd: 10000, pmpPriceIqd: 8000, labPriceIqd: 0, expectedRelease: "Same day" },
  { id: "T02", nameEn: "Fasting Blood Glucose", nameAr: "سكر الدم صائم", provider: "PMP In-house Lab", type: "internal", priceIqd: 6000, pmpPriceIqd: 5000, labPriceIqd: 0, expectedRelease: "Same day" },
  { id: "T03", nameEn: "HbA1c", nameAr: "الهيموغلوبين السكري", provider: "Al-Razi Reference Lab", type: "referral", priceUsd: 12, pmpPriceIqd: 15000, labPriceIqd: 12000, expectedRelease: "Aug 11, 2026" },
  { id: "T04", nameEn: "Lipid Profile", nameAr: "تحليل الدهون", provider: "Al-Razi Reference Lab", type: "referral", priceUsd: 10, pmpPriceIqd: 14000, labPriceIqd: 10500, expectedRelease: "Aug 11, 2026" },
  { id: "T05", nameEn: "Thyroid Profile (T3, T4, TSH)", nameAr: "تحليل الغدة الدرقية", provider: "Baghdad Central Lab", type: "referral", priceUsd: 18, pmpPriceIqd: 22000, labPriceIqd: 17500, expectedRelease: "Aug 12, 2026" },
  { id: "T06", nameEn: "Liver Function Test (LFT)", nameAr: "وظائف الكبد", provider: "Al-Razi Reference Lab", type: "referral", priceUsd: 9, pmpPriceIqd: 12000, labPriceIqd: 9000, expectedRelease: "Aug 11, 2026" },
  { id: "T07", nameEn: "Kidney Function Test (KFT)", nameAr: "وظائف الكلى", provider: "Baghdad Central Lab", type: "referral", priceUsd: 9, pmpPriceIqd: 12000, labPriceIqd: 9000, expectedRelease: "Aug 11, 2026" },
  { id: "T08", nameEn: "Vitamin D (25-OH)", nameAr: "فيتامين د", provider: "Baghdad Central Lab", type: "referral", priceUsd: 20, pmpPriceIqd: 25000, labPriceIqd: 19000, expectedRelease: "Aug 13, 2026" },
  { id: "T09", nameEn: "Urine Routine Analysis", nameAr: "تحليل بول كامل", provider: "PMP In-house Lab", type: "internal", priceIqd: 7000, pmpPriceIqd: 5000, labPriceIqd: 0, expectedRelease: "Same day" },
  { id: "T10", nameEn: "Blood Group & Rh", nameAr: "فصيلة الدم", provider: "PMP In-house Lab", type: "internal", priceIqd: 5000, pmpPriceIqd: 4000, labPriceIqd: 0, expectedRelease: "Same day" },
  { id: "T11", nameEn: "CRP (C-Reactive Protein)", nameAr: "بروتين سي التفاعلي", provider: "Al-Razi Reference Lab", type: "referral", priceUsd: 8, pmpPriceIqd: 10000, labPriceIqd: 7500, expectedRelease: "Aug 11, 2026" },
  { id: "T12", nameEn: "Hepatitis B Surface Antigen", nameAr: "التهاب الكبد ب", provider: "Baghdad Central Lab", type: "referral", priceUsd: 15, pmpPriceIqd: 18000, labPriceIqd: 13500, expectedRelease: "Aug 12, 2026" },
]
