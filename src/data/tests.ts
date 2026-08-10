/** Fixed exchange rate: 1 USD = 1480 IQD. */
export const USD_TO_IQD = 1480

export interface CatalogTest {
  id: string
  nameEn: string
  nameAr: string
  provider: string
  /** Reference price in USD, if the provider bills in USD. */
  priceUsd?: number
  /** Reference price in IQD, if the provider bills in IQD. */
  priceIqd?: number
  /** PMP (in-house) price in IQD. */
  pmpPriceIqd: number
  /** Manually maintained expected release date. */
  expectedRelease: string
}

export const TEST_CATALOG: CatalogTest[] = [
  { id: "T01", nameEn: "Complete Blood Count (CBC)", nameAr: "صورة دم كاملة", provider: "PMP In-house Lab", priceIqd: 10000, pmpPriceIqd: 8000, expectedRelease: "Same day" },
  { id: "T02", nameEn: "Fasting Blood Glucose", nameAr: "سكر الدم صائم", provider: "PMP In-house Lab", priceIqd: 6000, pmpPriceIqd: 5000, expectedRelease: "Same day" },
  { id: "T03", nameEn: "HbA1c", nameAr: "الهيموغلوبين السكري", provider: "Al-Razi Reference Lab", priceUsd: 12, pmpPriceIqd: 15000, expectedRelease: "Aug 11, 2026" },
  { id: "T04", nameEn: "Lipid Profile", nameAr: "تحليل الدهون", provider: "Al-Razi Reference Lab", priceUsd: 10, pmpPriceIqd: 14000, expectedRelease: "Aug 11, 2026" },
  { id: "T05", nameEn: "Thyroid Profile (T3, T4, TSH)", nameAr: "تحليل الغدة الدرقية", provider: "Baghdad Central Lab", priceUsd: 18, pmpPriceIqd: 22000, expectedRelease: "Aug 12, 2026" },
  { id: "T06", nameEn: "Liver Function Test (LFT)", nameAr: "وظائف الكبد", provider: "Al-Razi Reference Lab", priceUsd: 9, pmpPriceIqd: 12000, expectedRelease: "Aug 11, 2026" },
  { id: "T07", nameEn: "Kidney Function Test (KFT)", nameAr: "وظائف الكلى", provider: "Baghdad Central Lab", priceUsd: 9, pmpPriceIqd: 12000, expectedRelease: "Aug 11, 2026" },
  { id: "T08", nameEn: "Vitamin D (25-OH)", nameAr: "فيتامين د", provider: "Baghdad Central Lab", priceUsd: 20, pmpPriceIqd: 25000, expectedRelease: "Aug 13, 2026" },
  { id: "T09", nameEn: "Urine Routine Analysis", nameAr: "تحليل بول كامل", provider: "PMP In-house Lab", priceIqd: 7000, pmpPriceIqd: 5000, expectedRelease: "Same day" },
  { id: "T10", nameEn: "Blood Group & Rh", nameAr: "فصيلة الدم", provider: "PMP In-house Lab", priceIqd: 5000, pmpPriceIqd: 4000, expectedRelease: "Same day" },
  { id: "T11", nameEn: "CRP (C-Reactive Protein)", nameAr: "بروتين سي التفاعلي", provider: "Al-Razi Reference Lab", priceUsd: 8, pmpPriceIqd: 10000, expectedRelease: "Aug 11, 2026" },
  { id: "T12", nameEn: "Hepatitis B Surface Antigen", nameAr: "التهاب الكبد ب", provider: "Baghdad Central Lab", priceUsd: 15, pmpPriceIqd: 18000, expectedRelease: "Aug 12, 2026" },
]
