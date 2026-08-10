// Finance: expenses + revenue / profit reports. Full data admin-only; subadmin sees revenue totals.
import { Router } from 'express';
import { db, audit } from '../db.js';
import { requireAuth, requirePin, requireRole } from '../auth.js';
import { round2, todayStr, usdToIqd } from '../util.js';

const r = Router();
r.use(requireAuth);

r.get('/expenses', requireRole('admin', 'subadmin'), (req, res) => {
  res.json(db.prepare('SELECT * FROM expenses WHERE deleted_at IS NULL ORDER BY expense_date DESC, id DESC').all());
});

r.post('/expenses', requirePin, requireRole('admin', 'subadmin'), (req, res) => {
  const amount = round2(req.body.amount_usd || 0);
  if (!req.body.type || !(amount > 0)) return res.status(400).json({ error: 'type and positive amount required' });
  const info = db.prepare('INSERT INTO expenses(type,amount_usd,expense_date,note,created_by) VALUES(?,?,?,?,?)')
    .run(req.body.type, amount, req.body.expense_date || todayStr(), req.body.note || '', req.auth.user.display_name);
  audit('expense', 'expense', info.lastInsertRowid, req.auth.user, `${req.body.type} $${amount}`);
  res.status(201).json(db.prepare('SELECT * FROM expenses WHERE id=?').get(info.lastInsertRowid));
});

r.delete('/expenses/:id', requirePin, requireRole('admin'), (req, res) => {
  const e = db.prepare('SELECT * FROM expenses WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!e) return res.status(404).json({ error: 'not found' });
  db.prepare("UPDATE expenses SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.auth.user.display_name, e.id);
  audit('delete', 'expense', e.id, req.auth.user, `Removed expense ${e.type} $${e.amount_usd}`);
  res.json({ ok: true });
});

function revenueByMonth(year) {
  return db.prepare(`
    SELECT substr(payment_date,1,7) month, ROUND(SUM(amount_usd),2) revenue_usd, COUNT(*) payments
    FROM payments WHERE deleted_at IS NULL AND substr(payment_date,1,4)=?
    GROUP BY month ORDER BY month`).all(String(year));
}
const supplierCostForPeriod = (from, to) => db.prepare(`
  SELECT COALESCE(SUM(t.pmp_price_usd),0) c
  FROM patient_tests pt JOIN tests t ON t.id=pt.test_id
  WHERE pt.status='active' AND pt.price_usd>0 AND t.is_internal=0
    AND substr(pt.created_at,1,10) BETWEEN ? AND ?`).get(from, to).c;
const expensesForPeriod = (from, to) =>
  db.prepare('SELECT COALESCE(SUM(amount_usd),0) e FROM expenses WHERE deleted_at IS NULL AND expense_date BETWEEN ? AND ?').get(from, to).e;
const revenueForPeriod = (from, to) =>
  db.prepare('SELECT COALESCE(SUM(amount_usd),0) v FROM payments WHERE deleted_at IS NULL AND payment_date BETWEEN ? AND ?').get(from, to).v;

// Monthly + annual revenue (admin full; subadmin revenue-only)
r.get('/finance/report', requireRole('admin', 'subadmin'), (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const monthly = revenueByMonth(year).map((m) => ({ ...m, revenue_iqd: usdToIqd(m.revenue_usd) }));
  const annualRevenue = round2(monthly.reduce((s, m) => s + m.revenue_usd, 0));
  const base = { year, monthly, annual_revenue_usd: annualRevenue, annual_revenue_iqd: usdToIqd(annualRevenue) };
  if (req.auth.user.role !== 'admin') return res.json({ ...base, restricted: true });

  const from = `${year}-01-01`, to = `${year}-12-31`;
  const supplierCost = round2(supplierCostForPeriod(from, to));
  const expenses = round2(expensesForPeriod(from, to));
  const supplierDebts = db.prepare('SELECT id,name FROM suppliers ORDER BY name').all().map((s) => {
    const payable = db.prepare(`
      SELECT COALESCE(SUM(t.pmp_price_usd),0) t FROM patient_tests pt JOIN tests t ON t.id=pt.test_id
      WHERE t.supplier_id=? AND pt.status='active' AND pt.price_usd>0`).get(s.id).t;
    const paid = db.prepare('SELECT COALESCE(SUM(amount_usd),0) p FROM supplier_payments WHERE supplier_id=? AND deleted_at IS NULL').get(s.id).p;
    return { ...s, payable_usd: round2(payable), paid_usd: round2(paid), balance_usd: round2(payable - paid) };
  });
  const patientDebts = db.prepare(`
    SELECT p.patient_uid, p.first_name_en, p.first_name_ar, p.last_name,
      ROUND((SELECT COALESCE(SUM(price_usd),0) FROM patient_tests WHERE patient_id=p.id AND status='active')
           -(SELECT COALESCE(SUM(amount_usd),0) FROM payments WHERE patient_id=p.id AND deleted_at IS NULL)
           +(SELECT COALESCE(SUM(refund_usd),0) FROM patient_tests WHERE patient_id=p.id AND status='cancelled'),2) balance
    FROM patients p WHERE p.deleted_at IS NULL`).all().filter((d) => d.balance > 0);
  res.json({
    ...base, restricted: false,
    supplier_cost_usd: supplierCost, expenses_usd: expenses,
    profit_usd: round2(annualRevenue - supplierCost - expenses),
    profit_iqd: usdToIqd(annualRevenue - supplierCost - expenses),
    supplier_debts: supplierDebts, patient_debts: patientDebts
  });
});

// Period profit report (admin only)
r.get('/finance/profit', requireRole('admin'), (req, res) => {
  const from = req.query.from || `${new Date().getFullYear()}-01-01`;
  const to = req.query.to || todayStr();
  const revenue = round2(revenueForPeriod(from, to));
  const supplierCost = round2(supplierCostForPeriod(from, to));
  const expenses = round2(expensesForPeriod(from, to));
  res.json({
    from, to, revenue_usd: revenue, supplier_cost_usd: supplierCost, expenses_usd: expenses,
    profit_usd: round2(revenue - supplierCost - expenses),
    profit_iqd: usdToIqd(revenue - supplierCost - expenses), revenue_iqd: usdToIqd(revenue)
  });
});

export default r;
