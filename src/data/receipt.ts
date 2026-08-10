export type ReceiptLanguage = "en" | "ar" | "both"

export interface ReceiptConfig {
  clinicNameEn: string
  clinicNameAr: string
  addressLineEn: string
  addressLineAr: string
  phone: string
  footerNoteEn: string
  footerNoteAr: string
  /** Default receipt language; staff can override per receipt. */
  language: ReceiptLanguage
  /** Show the manually maintained expected release date column. */
  showExpectedRelease: boolean
  /** Pre-check "include family members" when opening a receipt. */
  includeFamilyByDefault: boolean
}

const KEY = "alshifa.receiptConfig.v1"

export const DEFAULT_RECEIPT_CONFIG: ReceiptConfig = {
  clinicNameEn: "Al-Shifa Laboratory",
  clinicNameAr: "مختبر الشفاء",
  addressLineEn: "Al Nahda Dist., Jeddah, KSA",
  addressLineAr: "حي النهضة، جدة، المملكة العربية السعودية",
  phone: "+966 12 000 0000",
  footerNoteEn: "Thank you for your trust. Results are released per the expected dates above.",
  footerNoteAr: "شكرًا لثقتكم. تصدر النتائج وفق المواعيد المتوقعة أعلاه.",
  language: "both",
  showExpectedRelease: true,
  includeFamilyByDefault: false,
}

export function loadReceiptConfig(): ReceiptConfig {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return { ...DEFAULT_RECEIPT_CONFIG, ...(JSON.parse(raw) as Partial<ReceiptConfig>) }
  } catch {
    /* fall through */
  }
  return DEFAULT_RECEIPT_CONFIG
}

export function saveReceiptConfig(cfg: ReceiptConfig) {
  localStorage.setItem(KEY, JSON.stringify(cfg))
}
