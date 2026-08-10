// Suppliers: payable (from referral patient tests), paid, balance, ledger, payments.
import { Router } from 'express';
import { db, audit } from '../db.js';
import { requireAuth, requirePin, requireRole } from '../auth.js';
import { round2, todayStr, usdToIqd } from '../util.js';

const r = Router();
r.use(requireAuth);

// Payable per supplier = PMP price of each active, non-zero-priced referral test.
// Zero-priced entries (e.g. the spouse side of a DUO couple test) never double-count.
function supplierPayable(supplierId) {
  return db.prepare(`
    SELECT COALESCE(SUM(t.pmp_price_usd),0) total
    FROM patient_tests pt JOIN tests t ON t.id=pt.test_id
    WHERE t.supplier_id=? AND pt.status='active' AND pt.price_usd > 0`).get(supplierId).total;
}
const supplierPaid = (supplierId) =>
  db.prepare('SELECT COALESCE(SUM(amount_usd),0) p FROM supplier_payments WHERE supplier_id=? AND deleted_at IS NULL').get(supplierId).p;

r.get('/suppliers', (req, res) => {
  const rows = db.prepare('SELECT * FROM suppliers ORDER BY name').all().map((s) => {
    const payable = round2(supplierPayable(s.id));
    const paid = round2(supplierPaid(s.id));
    return {
      ...s, payable_usd: payable, paid_usd: paid, balance_usd: round2(payable - paid),
      payable_iqd: usdToIqd(payable), paid_iqd: usdToIqd(paid), balance_iqd: usdToIqd(payable - paid)
    };
  });
  res.json(rows);
});

r.post('/suppliers', requireRole('admin', 'subadmin'), (req, res) => {
  if (!req.body.name) return res.status(400).json({ error: 'name required' });
  const info = db.prepare('INSERT INTO suppliers(name,contact) VALUES(?,?)').run(req.body.name, req.body.contact || '');
  audit('create', 'supplier', info.lastInsertRowid, req.auth.user, req.body.name);
  res.status(201).json(db.prepare('SELECT * FROM suppliers WHERE id=?').get(info.lastInsertRowid));
});

// Ledger: which patient tests contribute to this supplier's payable
r.get('/suppliers/:id/ledger', (req, res) => {
  const rows = db.prepare(`
    SELECT pt.id, pt.price_usd, pt.created_at, t.name AS test_name, t.pmp_price_usd,
           p.patient_uid, p.first_name_en, p.first_name_ar, p.last_name
    FROM patient_tests pt JOIN tests t ON t.id=pt.test_id JOIN patients p ON p.id=pt.patient_id
    WHERE t.supplier_id=? AND pt.status='active' AND pt.price_usd > 0
    ORDER BY pt.id DESC`).all(req.params.id);
  const payments = db.prepare('SELECT * FROM supplier_payments WHERE supplier_id=? AND deleted_at IS NULL ORDER BY payment_date DESC').all(req.params.id);
  const payable = round2(supplierPayable(req.params.id));
  const paid = round2(supplierPaid(req.params.id));
  res.json({ entries: rows, payments, payable_usd: payable, paid_usd: paid, balance_usd: round2(payable - paid) });
});

// Recording supplier payments is open to more roles (per spec); full finance stays admin-only.
r.post('/suppliers/:id/payments', requirePin, requireRole('admin', 'subadmin', 'worker'), (req, res) => {
  const s = db.prepare('SELECT * FROM suppliers WHERE id=?').get(req.params.id);
  if (!s) return res.status(404).json({ error: 'not found' });
  const amount = round2(req.body.amount_usd || 0);
  if (!(amount > 0)) return res.status(400).json({ error: 'amount must be positive' });
  const info = db.prepare('INSERT INTO supplier_payments(supplier_id,amount_usd,payment_date,note,created_by) VALUES(?,?,?,?,?)')
    .run(s.id, amount, req.body.payment_date || todayStr(), req.body.note || '', req.auth.user.display_name);
  audit('supplier_payment', 'supplier', s.id, req.auth.user, `$${amount} to ${s.name}`);
  res.status(201).json(db.prepare('SELECT * FROM supplier_payments WHERE id=?').get(info.lastInsertRowid));
});

r.delete('/supplier-payments/:id', requirePin, requireRole('admin', 'subadmin'), (req, res) => {
  const sp = db.prepare('SELECT * FROM supplier_payments WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!sp) return res.status(404).json({ error: 'not found' });
  db.prepare("UPDATE supplier_payments SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.auth.user.display_name, sp.id);
  audit('delete', 'supplier_payment', sp.id, req.auth.user, `Voided supplier payment $${sp.amount_usd}`);
  res.json({ ok: true });
});

export default r;
