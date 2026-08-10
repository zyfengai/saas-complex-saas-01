// Patients, family members, test selection, payments, receipts, cancellations.
import { Router } from 'express';
import { db, audit, getSetting } from '../db.js';
import { requireAuth, requirePin, requireRole } from '../auth.js';
import {
  nextPatientUid, nextReceiptNo, todayStr, translateArabicName,
  patientFinancials, round2, usdToIqd, iqdToUsd, ensureResultRow
} from '../util.js';

const r = Router();
r.use(requireAuth);

const CAN_MANAGE = ['admin', 'subadmin', 'worker'];

// ---- translate helper (auto English name from Arabic) ----
r.post('/translate', (req, res) => {
  res.json({ name_en: translateArabicName(req.body.name_ar || '') });
});

// ---- list / search patients (sorted by visit date, newest first) ----
r.get('/patients', (req, res) => {
  const q = (req.query.q || '').trim();
  const includeDeleted = req.query.include_deleted === '1' && req.auth.user.role === 'admin';
  let sql = `SELECT * FROM patients WHERE ${includeDeleted ? 'deleted_at IS NOT NULL' : 'deleted_at IS NULL'}`;
  const params = [];
  if (q) {
    sql += ` AND (patient_uid LIKE ? OR first_name_en LIKE ? OR first_name_ar LIKE ? OR last_name LIKE ? OR referring_doctor LIKE ?)`;
    const like = `%${q}%`;
    params.push(like, like, like, like, like);
  }
  sql += ' ORDER BY visit_date DESC, id DESC LIMIT 200';
  const rows = db.prepare(sql).all(...params);
  res.json(rows.map((p) => ({
    ...p,
    financials: patientFinancials(p.id),
    receipt_no: db.prepare('SELECT receipt_no FROM payments WHERE patient_id=? AND deleted_at IS NULL ORDER BY id DESC LIMIT 1').get(p.id)?.receipt_no || '',
    family_size: p.family_of_id ? 0 : db.prepare('SELECT COUNT(*) c FROM patients WHERE family_of_id=? AND deleted_at IS NULL').get(p.id).c
  })));
});

// ---- create patient ----
r.post('/patients', requireRole(...CAN_MANAGE), (req, res) => {
  const b = req.body;
  if (!b.visit_date) return res.status(400).json({ error: 'visit_date required' });
  const uid = nextPatientUid(b.visit_date);
  const nameEn = b.first_name_en || translateArabicName(b.first_name_ar || '');
  const info = db.prepare(`INSERT INTO patients(patient_uid,first_name_ar,first_name_en,last_name,mother_name,spouse_name,dob,visit_date,referring_doctor,phone,notes,family_of_id,created_by)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`)
    .run(uid, b.first_name_ar || '', nameEn, b.last_name || '', b.mother_name || '', b.spouse_name || '',
      b.dob || null, b.visit_date, b.referring_doctor || '', b.phone || '', b.notes || '', b.family_of_id || null, req.auth.user.display_name);
  audit('create', 'patient', info.lastInsertRowid, req.auth.user, `Registered ${uid}`);
  res.status(201).json(db.prepare('SELECT * FROM patients WHERE id=?').get(info.lastInsertRowid));
});

// ---- patient detail ----
r.get('/patients/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  if (p.deleted_at && req.auth.user.role !== 'admin') return res.status(403).json({ error: 'forbidden' });
  const tests = db.prepare(`
    SELECT pt.*, t.name, t.name_ar, t.expected_days, t.is_internal, s.name AS supplier_name
    FROM patient_tests pt JOIN tests t ON t.id=pt.test_id LEFT JOIN suppliers s ON s.id=t.supplier_id
    WHERE pt.patient_id=? ORDER BY pt.id`).all(p.id);
  const payments = db.prepare('SELECT * FROM payments WHERE patient_id=? AND deleted_at IS NULL ORDER BY payment_date DESC, id DESC').all(p.id);
  const result = db.prepare('SELECT * FROM results WHERE patient_id=?').get(p.id) || null;
  const family = p.family_of_id
    ? db.prepare('SELECT id,patient_uid,first_name_en,first_name_ar,last_name,dob FROM patients WHERE id=? OR family_of_id=? AND deleted_at IS NULL').all(p.family_of_id, p.family_of_id)
    : db.prepare('SELECT id,patient_uid,first_name_en,first_name_ar,last_name,dob FROM patients WHERE family_of_id=? AND deleted_at IS NULL').all(p.id);
  const financials = patientFinancials(p.id);
  res.json({
    ...p, tests, payments, result, family, financials,
    financials_iqd: { due: usdToIqd(financials.due), paid: usdToIqd(financials.paid), balance: usdToIqd(financials.balance) },
    can_notify: result?.status === 'delivered' && financials.balance <= 0
  });
});

// ---- update patient ----
r.put('/patients/:id', requireRole(...CAN_MANAGE), (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  const b = req.body;
  db.prepare(`UPDATE patients SET first_name_ar=?,first_name_en=?,last_name=?,mother_name=?,spouse_name=?,dob=?,visit_date=?,referring_doctor=?,phone=?,notes=?,updated_at=datetime('now') WHERE id=?`)
    .run(b.first_name_ar ?? p.first_name_ar, b.first_name_en ?? p.first_name_en, b.last_name ?? p.last_name,
      b.mother_name ?? p.mother_name, b.spouse_name ?? p.spouse_name, b.dob ?? p.dob, b.visit_date ?? p.visit_date,
      b.referring_doctor ?? p.referring_doctor, b.phone ?? p.phone, b.notes ?? p.notes, p.id);
  audit('update', 'patient', p.id, req.auth.user, `Edited ${p.patient_uid}`);
  res.json(db.prepare('SELECT * FROM patients WHERE id=?').get(p.id));
});

// ---- soft delete (admin/subadmin) / hard delete (admin only) ----
r.delete('/patients/:id', requirePin, requireRole('admin', 'subadmin'), (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  db.prepare("UPDATE patients SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.auth.user.display_name, p.id);
  audit('delete', 'patient', p.id, req.auth.user, `Soft-deleted patient file ${p.patient_uid} (${p.first_name_en || ''} ${p.last_name || ''})`);
  res.json({ ok: true });
});
r.delete('/patients/:id/hard', requirePin, requireRole('admin'), (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  for (const t of ['result_edits', 'results', 'patient_tests', 'payments']) {
    if (t === 'result_edits') db.prepare('DELETE FROM result_edits WHERE result_id IN (SELECT id FROM results WHERE patient_id=?)').run(p.id);
    else db.prepare(`DELETE FROM ${t} WHERE patient_id=?`).run(p.id);
  }
  db.prepare('DELETE FROM patients WHERE id=? OR family_of_id=?').run(p.id, p.id);
  audit('hard_delete', 'patient', p.id, req.auth.user, `Permanently deleted ${p.patient_uid}`);
  res.json({ ok: true });
});

// ---- add test to patient visit (manual price is authoritative) ----
r.post('/patients/:id/tests', requireRole(...CAN_MANAGE), (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  const { test_id, price_usd } = req.body;
  const t = db.prepare('SELECT * FROM tests WHERE id=? AND deleted_at IS NULL AND active=1').get(test_id);
  if (!t) return res.status(400).json({ error: 'invalid test' });
  const dup = db.prepare("SELECT id FROM patient_tests WHERE patient_id=? AND test_id=? AND status='active'").get(p.id, test_id);
  if (dup) return res.status(409).json({ error: 'duplicate', message: 'This test is already added for this visit.' });
  const price = price_usd === undefined || price_usd === null || price_usd === '' ? t.price_usd : round2(price_usd);
  const info = db.prepare('INSERT INTO patient_tests(patient_id,test_id,price_usd,created_by) VALUES(?,?,?,?)')
    .run(p.id, test_id, price, req.auth.user.display_name);
  ensureResultRow(p.id);
  audit('add_test', 'patient', p.id, req.auth.user, `Added test ${t.name} @ $${price}`);
  res.status(201).json(db.prepare('SELECT * FROM patient_tests WHERE id=?').get(info.lastInsertRowid));
});

// ---- cancel test: partial/full refund or retained credit ----
r.post('/patient-tests/:id/cancel', requirePin, requireRole('admin', 'subadmin', 'worker'), (req, res) => {
  const pt = db.prepare("SELECT * FROM patient_tests WHERE id=? AND status='active'").get(req.params.id);
  if (!pt) return res.status(404).json({ error: 'not found' });
  const refund = round2(req.body.refund_usd || 0);
  const credit = round2(req.body.credit_usd || 0);
  const reason = (req.body.reason || '').trim();
  if (!reason) return res.status(400).json({ error: 'cancel reason required' });
  if (refund < 0 || credit < 0 || round2(refund + credit) > pt.price_usd) {
    return res.status(400).json({ error: 'refund + credit cannot exceed the test price' });
  }
  const { paid } = patientFinancials(pt.patient_id);
  if (refund > paid) return res.status(400).json({ error: 'refund cannot exceed the amount already paid' });
  db.prepare(`UPDATE patient_tests SET status='cancelled', cancel_reason=?, refund_usd=?, credit_usd=?, cancelled_by=?, cancelled_at=datetime('now') WHERE id=?`)
    .run(reason, refund, credit, req.auth.user.display_name, pt.id);
  audit('cancel_test', 'patient_test', pt.id, req.auth.user, `reason="${reason}" refund=$${refund} credit=$${credit}`);
  res.json(db.prepare('SELECT * FROM patient_tests WHERE id=?').get(pt.id));
});

// ---- payments: one payment per patient per day ----
r.post('/patients/:id/payments', requirePin, requireRole(...CAN_MANAGE), (req, res) => {
  const p = db.prepare('SELECT * FROM patients WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  const date = todayStr();
  const existing = db.prepare('SELECT id, receipt_no FROM payments WHERE patient_id=? AND payment_date=? AND deleted_at IS NULL').get(p.id, date);
  if (existing) {
    return res.status(409).json({ error: 'duplicate_payment', message: `A payment was already submitted today for this patient (${existing.receipt_no}). Only one payment per day is allowed.` });
  }
  let amountUsd = round2(req.body.amount || 0);
  if (req.body.currency === 'IQD') amountUsd = iqdToUsd(Number(req.body.amount || 0));
  if (!(amountUsd > 0)) return res.status(400).json({ error: 'amount must be positive' });
  const receiptNo = nextReceiptNo(date);
  const info = db.prepare('INSERT INTO payments(receipt_no,patient_id,amount_usd,method,note,payment_date,created_by) VALUES(?,?,?,?,?,?,?)')
    .run(receiptNo, p.id, amountUsd, req.body.method || 'cash', req.body.note || '', date, req.auth.user.display_name);
  audit('payment', 'payment', info.lastInsertRowid, req.auth.user, `${receiptNo} $${amountUsd} for ${p.patient_uid}`);
  res.status(201).json(db.prepare('SELECT * FROM payments WHERE id=?').get(info.lastInsertRowid));
});

// ---- delete (void) a payment ----
r.delete('/payments/:id', requirePin, requireRole('admin', 'subadmin'), (req, res) => {
  const pay = db.prepare('SELECT * FROM payments WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!pay) return res.status(404).json({ error: 'not found' });
  db.prepare("UPDATE payments SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.auth.user.display_name, pay.id);
  audit('delete', 'payment', pay.id, req.auth.user, `Voided receipt ${pay.receipt_no}`);
  res.json({ ok: true });
});

// ---- receipt data (single A4 page; cancelled tests excluded; includes family) ----
r.get('/payments/:id/receipt', (req, res) => {
  const pay = db.prepare('SELECT * FROM payments WHERE id=?').get(req.params.id);
  if (!pay) return res.status(404).json({ error: 'not found' });
  const p = db.prepare('SELECT * FROM patients WHERE id=?').get(pay.patient_id);
  const tests = db.prepare(`
    SELECT pt.price_usd, t.name, t.name_ar FROM patient_tests pt JOIN tests t ON t.id=pt.test_id
    WHERE pt.patient_id=? AND pt.status='active' ORDER BY pt.id`).all(p.id);
  const rootId = p.family_of_id || p.id;
  const family = db.prepare('SELECT patient_uid, first_name_en, first_name_ar, last_name, dob FROM patients WHERE (id=? OR family_of_id=?) AND id!=? AND deleted_at IS NULL')
    .all(rootId, rootId, p.id);
  const fin = patientFinancials(p.id);
  res.json({
    receipt_no: pay.receipt_no, payment_date: pay.payment_date, amount_usd: pay.amount_usd,
    amount_iqd: usdToIqd(pay.amount_usd), method: pay.method, cashier: pay.created_by,
    lab_name: getSetting('lab_name'), lab_name_ar: getSetting('lab_name_ar'), rate: 1480,
    patient: { uid: p.patient_uid, name_en: `${p.first_name_en || ''} ${p.last_name || ''}`.trim(), name_ar: p.first_name_ar, dob: p.dob, visit_date: p.visit_date, referring_doctor: p.referring_doctor },
    tests, family,
    total_due_usd: fin.due, total_paid_usd: fin.paid, balance_usd: fin.balance,
    total_due_iqd: usdToIqd(fin.due), balance_iqd: usdToIqd(fin.balance)
  });
});

export default r;
