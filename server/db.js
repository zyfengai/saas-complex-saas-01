// Database schema + seed for Pioneer Lab (uses Node's built-in SQLite)
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new DatabaseSync(path.join(DATA_DIR, 'pioneer.db'));
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('admin','subadmin','technician','doctor','worker')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  pin_verified_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  contact TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  name_ar TEXT,
  supplier_id INTEGER REFERENCES suppliers(id),
  price_usd REAL NOT NULL DEFAULT 0,      -- patient catalog price (USD)
  pmp_price_usd REAL NOT NULL DEFAULT 0,  -- inter-lab / supplier cost (USD)
  expected_days INTEGER NOT NULL DEFAULT 1,
  is_internal INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS patients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_uid TEXT UNIQUE NOT NULL,       -- PMP + yyyymmdd + seq, no separators
  first_name_ar TEXT,
  first_name_en TEXT,
  last_name TEXT,
  mother_name TEXT,
  spouse_name TEXT,
  dob TEXT,
  visit_date TEXT NOT NULL,
  referring_doctor TEXT,
  phone TEXT,
  notes TEXT,
  family_of_id INTEGER REFERENCES patients(id),
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT,
  deleted_at TEXT, deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS patient_tests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  test_id INTEGER NOT NULL REFERENCES tests(id),
  price_usd REAL NOT NULL DEFAULT 0,      -- manual charged price (authoritative)
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','cancelled')),
  cancel_reason TEXT,
  refund_usd REAL NOT NULL DEFAULT 0,
  credit_usd REAL NOT NULL DEFAULT 0,
  cancelled_by TEXT, cancelled_at TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT UNIQUE NOT NULL,
  patient_id INTEGER NOT NULL REFERENCES patients(id),
  amount_usd REAL NOT NULL,
  method TEXT DEFAULT 'cash',
  note TEXT,
  payment_date TEXT NOT NULL,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  patient_id INTEGER UNIQUE NOT NULL REFERENCES patients(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','in_progress','completed','delivered')),
  values_text TEXT,
  file_url TEXT,
  approved_by TEXT, approved_at TEXT,
  delivered_by TEXT, delivered_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT
);
CREATE TABLE IF NOT EXISTS result_edits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  result_id INTEGER NOT NULL REFERENCES results(id),
  editor_name TEXT NOT NULL,
  editor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS supplier_payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  supplier_id INTEGER NOT NULL REFERENCES suppliers(id),
  amount_usd REAL NOT NULL,
  payment_date TEXT NOT NULL,
  note TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  expense_date TEXT NOT NULL,
  note TEXT,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  uploaded_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  deleted_at TEXT, deleted_by TEXT
);
CREATE TABLE IF NOT EXISTS audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  action TEXT NOT NULL,
  object_type TEXT NOT NULL,
  object_id TEXT,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
`);

// ---------- helpers ----------
export function getSetting(key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key=?').get(key);
  return row ? row.value : fallback;
}
export function setSetting(key, value) {
  db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value));
}
export const IQD_RATE = () => Number(getSetting('usd_iqd_rate', '1480')) || 1480;

export function audit(action, objectType, objectId, user, detail = '') {
  db.prepare('INSERT INTO audit_log(action,object_type,object_id,actor_name,actor_role,detail) VALUES(?,?,?,?,?,?)')
    .run(action, objectType, String(objectId ?? ''), user.display_name, user.role, detail);
}

function hashSecret(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(secret, salt, 32).toString('hex');
  return { salt, hash };
}
export function makeSecret(secret) { return hashSecret(secret); }
export function verifySecret(secret, salt, expectedHash) {
  const hash = crypto.scryptSync(secret, salt, 32);
  const expected = Buffer.from(expectedHash, 'hex');
  return hash.length === expected.length && crypto.timingSafeEqual(hash, expected);
}

// ---------- seed ----------
const userCount = db.prepare('SELECT COUNT(*) c FROM users').get().c;
if (userCount === 0) {
  setSetting('usd_iqd_rate', '1480');
  setSetting('lab_name', 'Pioneer Medical Lab');
  setSetting('lab_name_ar', 'مختبر بايونير الطبي');

  const addUser = (username, display_name, role, password, pin) => {
    const p = hashSecret(password); const p2 = hashSecret(pin);
    db.prepare('INSERT INTO users(username,display_name,role,password_hash,password_salt,pin_hash,pin_salt) VALUES(?,?,?,?,?,?,?)')
      .run(username, display_name, role, p.hash, p.salt, p2.hash, p2.salt);
  };
  addUser('ibrahim', 'Ibrahim (Super Admin)', 'admin', 'admin123', '1234');
  addUser('subadmin', 'Sub Admin', 'subadmin', 'sub123', '2222');
  addUser('karar', 'Karar (Technician)', 'technician', 'tech123', '3333');
  addUser('jalila', 'Jalila (Technician)', 'technician', 'tech123', '4444');
  addUser('drban', 'Dr. Ban', 'doctor', 'doc123', '5555');
  addUser('drmustafa', 'Dr. Mustafa', 'doctor', 'doc123', '6666');
  addUser('dribrahim', 'Dr. Ibrahim', 'doctor', 'doc123', '7777');
  addUser('worker', 'Lab Worker', 'worker', 'work123', '8888');

  const addSupplier = (name, contact) =>
    db.prepare('INSERT INTO suppliers(name,contact) VALUES(?,?)').run(name, contact).lastInsertRowid;
  const s1 = addSupplier('Al-Zahrawi Reference Lab', '+964 770 000 1111');
  const s2 = addSupplier('Baghdad Central Laboratory', '+964 771 000 2222');
  const s3 = addSupplier('MedLab Iraq', '+964 772 000 3333');

  const addTest = (name, name_ar, supplier_id, price, pmp, days, internal) =>
    db.prepare('INSERT INTO tests(name,name_ar,supplier_id,price_usd,pmp_price_usd,expected_days,is_internal) VALUES(?,?,?,?,?,?,?)')
      .run(name, name_ar, supplier_id, price, pmp, days, internal);
  addTest('Complete Blood Count (CBC)', 'تحليل الدم الشامل', null, 8, 0, 1, 1);
  addTest('Blood Glucose (Fasting)', 'سكر الدم صائم', null, 5, 0, 1, 1);
  addTest('HbA1c', 'السكر التراكمي', null, 15, 0, 1, 1);
  addTest('Lipid Profile', 'دهون الدم', null, 18, 0, 2, 1);
  addTest('Liver Function Panel', 'وظائف الكبد', null, 20, 0, 2, 1);
  addTest('Kidney Function Panel', 'وظائف الكلى', null, 20, 0, 2, 1);
  addTest('Urinalysis', 'تحليل البول', null, 6, 0, 1, 1);
  addTest('Thyroid TSH', 'هرمون الغدة الدرقية', s1, 25, 12, 3, 0);
  addTest('Vitamin D (25-OH)', 'فيتامين د', s1, 35, 18, 4, 0);
  addTest('Fertility Hormone Panel', 'هرمونات الخصوبة', s2, 60, 32, 5, 0);
  addTest('Semen Analysis', 'تحليل السائل المنوي', s2, 30, 15, 3, 0);
  addTest('DUO Couple Screening', 'فحص الزوجين', s3, 90, 45, 5, 0);
  addTest('PCR COVID-19', 'فحص كورونا', s3, 40, 22, 2, 0);

  // Sample patients
  const today = new Date();
  const dstr = (d) => d.toISOString().slice(0, 10);
  const uidFor = (visitDate, seq) => 'PMP' + visitDate.replaceAll('-', '') + String(seq).padStart(3, '0');
  const addPatient = (uid, ar, en, last, mother, spouse, dob, visit, ref, phone, familyOf) =>
    db.prepare(`INSERT INTO patients(patient_uid,first_name_ar,first_name_en,last_name,mother_name,spouse_name,dob,visit_date,referring_doctor,phone,family_of_id,created_by)
      VALUES(?,?,?,?,?,?,?,?,?,?,?,?)`)
      .run(uid, ar, en, last, mother, spouse, dob, visit, ref, phone, familyOf, 'Ibrahim (Super Admin)').lastInsertRowid;

  const p1 = addPatient(uidFor(dstr(today), 1), 'محمد', 'Mohammed', 'Al-Hassani', 'Fatima', 'Zahra', '1985-03-14', dstr(today), 'Dr. Ban', '+964 780 123 4567', null);
  const p2 = addPatient(uidFor(dstr(today), 2), 'زهراء', 'Zahra', 'Al-Hassani', 'Amina', 'Mohammed', '1990-07-02', dstr(today), 'Dr. Ban', '+964 780 123 4568', p1);
  const y = new Date(today); y.setDate(y.getDate() - 1);
  const p3 = addPatient(uidFor(dstr(y), 1), 'علي', 'Ali', 'Kareem', 'Layla', null, '1978-11-25', dstr(y), 'Dr. Mustafa', '+964 781 222 3344', null);

  const addPT = (pid, tid, price, by = 'Ibrahim (Super Admin)') =>
    db.prepare('INSERT INTO patient_tests(patient_id,test_id,price_usd,created_by) VALUES(?,?,?,?)').run(pid, tid, price, by).lastInsertRowid;
  addPT(p1, 12, 45);       // DUO husband full price
  addPT(p2, 12, 0);        // DUO wife zero (no double supplier charge)
  addPT(p1, 1, 8);
  addPT(p3, 8, 25);
  addPT(p3, 3, 15);

  const addPayment = (pid, amount, date, by = 'Lab Worker') => {
    const seq = db.prepare("SELECT COUNT(*) c FROM payments WHERE payment_date=?").get(date).c + 1;
    const receipt = 'RCPT-' + date.replaceAll('-', '') + '-' + String(seq).padStart(4, '0');
    db.prepare('INSERT INTO payments(receipt_no,patient_id,amount_usd,payment_date,created_by) VALUES(?,?,?,?,?)')
      .run(receipt, pid, amount, date, by);
  };
  addPayment(p1, 50, dstr(today));
  addPayment(p3, 20, dstr(y));

  const addResult = (pid, status) =>
    db.prepare('INSERT INTO results(patient_id,status) VALUES(?,?) ON CONFLICT(patient_id) DO NOTHING').run(pid, status);
  addResult(p1, 'in_progress'); addResult(p2, 'pending'); addResult(p3, 'completed');
  db.prepare("UPDATE results SET approved_by='Dr. Mustafa', approved_at=datetime('now') WHERE patient_id=?").run(p3);

  db.prepare("INSERT INTO expenses(type,amount_usd,expense_date,note,created_by) VALUES('reagents',120,?,?,?)")
    .run(dstr(y), 'CBC reagents restock', 'Ibrahim (Super Admin)');

  console.log('[db] seeded users, suppliers, tests, sample patients');
}
