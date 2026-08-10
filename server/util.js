// Shared helpers: patient UID, receipt numbers, Arabic -> English transliteration, money.
import { db, IQD_RATE } from './db.js';

export function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function nextPatientUid(visitDate) {
  const prefix = 'PMP' + visitDate.replaceAll('-', '');
  const row = db.prepare("SELECT COUNT(*) c FROM patients WHERE patient_uid LIKE ?").get(prefix + '%');
  return prefix + String(row.c + 1).padStart(3, '0');
}

export function nextReceiptNo(paymentDate) {
  const prefix = 'RCPT-' + paymentDate.replaceAll('-', '') + '-';
  const row = db.prepare("SELECT COUNT(*) c FROM payments WHERE receipt_no LIKE ?").get(prefix + '%');
  return prefix + String(row.c + 1).padStart(4, '0');
}

export const usdToIqd = (usd) => Math.round(usd * IQD_RATE());
export const iqdToUsd = (iqd) => Math.round((iqd / IQD_RATE()) * 100) / 100;

// ---- Arabic -> English transliteration (common-name dictionary + letter fallback) ----
const NAME_DICT = {
  'محمد': 'Mohammed', 'احمد': 'Ahmed', 'أحمد': 'Ahmed', 'علي': 'Ali', 'حسين': 'Hussein',
  'حسن': 'Hassan', 'إبراهيم': 'Ibrahim', 'ابراهيم': 'Ibrahim', 'مصطفى': 'Mustafa',
  'فاطمة': 'Fatima', 'زينب': 'Zainab', 'مريم': 'Maryam', 'عائشة': 'Aisha', 'خديجة': 'Khadija',
  'زهراء': 'Zahra', 'كرار': 'Karar', 'جليلة': 'Jalila', 'عمر': 'Omar', 'عثمان': 'Othman',
  'خالد': 'Khaled', 'سعاد': 'Suad', 'ليلى': 'Layla', 'نور': 'Noor', 'هدى': 'Huda',
  'سالم': 'Salem', 'سلمى': 'Salma', 'يوسف': 'Yusuf', 'عبدالله': 'Abdullah', 'عبد الله': 'Abdullah',
  'رقية': 'Ruqayya', 'سارا': 'Sara', 'أمينة': 'Amina', 'امينة': 'Amina', 'آمنة': 'Amina'
};
const LETTER_MAP = {
  'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j',
  'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'dh', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh',
  'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q',
  'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 'a', 'و': 'w', 'ؤ': 'u',
  'ي': 'y', 'ى': 'a', 'ئ': 'i', 'ء': '', ' ': ' ', '-': '-'
};
const DIACRITICS = /[ً-ْٰ]/g;

export function translateArabicName(arName) {
  if (!arName) return '';
  const cleaned = arName.replace(DIACRITICS, '').trim();
  if (NAME_DICT[cleaned]) return NAME_DICT[cleaned];
  const words = cleaned.split(/\s+/).map((w) => {
    if (NAME_DICT[w]) return NAME_DICT[w];
    let out = '';
    for (const ch of w) out += LETTER_MAP[ch] ?? '';
    return out ? out[0].toUpperCase() + out.slice(1) : '';
  });
  return words.join(' ').trim();
}

// Patient balance model:
//   due  = sum of ACTIVE test prices (cancelled tests are fully removed from the bill)
//   paid = sum of payments minus refunds already returned to the patient
//   balance = due - paid  (negative = credit in the patient's favor, e.g. retained credit)
export function patientFinancials(patientId) {
  const due = db.prepare("SELECT COALESCE(SUM(price_usd),0) d FROM patient_tests WHERE patient_id=? AND status='active'").get(patientId).d;
  const payments = db.prepare('SELECT COALESCE(SUM(amount_usd),0) p FROM payments WHERE patient_id=? AND deleted_at IS NULL').get(patientId).p;
  const refunds = db.prepare("SELECT COALESCE(SUM(refund_usd),0) r FROM patient_tests WHERE patient_id=? AND status='cancelled'").get(patientId).r;
  const credit = db.prepare("SELECT COALESCE(SUM(credit_usd),0) c FROM patient_tests WHERE patient_id=? AND status='cancelled'").get(patientId).c;
  const paid = round2(payments - refunds);
  return { due: round2(due), paid, balance: round2(due - paid), credit: round2(credit) };
}

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

export function ensureResultRow(patientId) {
  db.prepare("INSERT INTO results(patient_id,status) VALUES(?, 'pending') ON CONFLICT(patient_id) DO NOTHING").run(patientId);
}
