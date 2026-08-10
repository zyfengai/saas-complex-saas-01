// Test catalog management.
import { Router } from 'express';
import { db, audit } from '../db.js';
import { requireAuth, requireRole } from '../auth.js';
import { usdToIqd } from '../util.js';

const r = Router();
r.use(requireAuth);

// Everyone authenticated can read the catalog (supplier prices visible to subadmin & workers per spec)
r.get('/tests', (req, res) => {
  const q = (req.query.q || '').trim();
  let sql = `SELECT t.*, s.name AS supplier_name FROM tests t LEFT JOIN suppliers s ON s.id=t.supplier_id
             WHERE t.deleted_at IS NULL AND t.active=1`;
  const params = [];
  if (q) { sql += ' AND (t.name LIKE ? OR t.name_ar LIKE ? OR s.name LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  sql += ' ORDER BY t.name';
  const rows = db.prepare(sql).all(...params)
    .map((t) => ({ ...t, price_iqd: usdToIqd(t.price_usd), pmp_price_iqd: usdToIqd(t.pmp_price_usd) }));
  res.json(rows);
});

r.post('/tests', requireRole('admin', 'subadmin'), (req, res) => {
  const b = req.body;
  if (!b.name) return res.status(400).json({ error: 'name required' });
  const info = db.prepare('INSERT INTO tests(name,name_ar,supplier_id,price_usd,pmp_price_usd,expected_days,is_internal) VALUES(?,?,?,?,?,?,?)')
    .run(b.name, b.name_ar || '', b.supplier_id || null, Number(b.price_usd) || 0, Number(b.pmp_price_usd) || 0, Number(b.expected_days) || 1, b.is_internal ? 1 : 0);
  audit('create', 'test', info.lastInsertRowid, req.auth.user, `Test "${b.name}"`);
  res.status(201).json(db.prepare('SELECT * FROM tests WHERE id=?').get(info.lastInsertRowid));
});

r.put('/tests/:id', requireRole('admin', 'subadmin'), (req, res) => {
  const t = db.prepare('SELECT * FROM tests WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  const b = req.body;
  db.prepare('UPDATE tests SET name=?,name_ar=?,supplier_id=?,price_usd=?,pmp_price_usd=?,expected_days=?,is_internal=?,active=? WHERE id=?')
    .run(b.name ?? t.name, b.name_ar ?? t.name_ar, b.supplier_id !== undefined ? b.supplier_id : t.supplier_id,
      b.price_usd ?? t.price_usd, b.pmp_price_usd ?? t.pmp_price_usd, b.expected_days ?? t.expected_days,
      b.is_internal !== undefined ? (b.is_internal ? 1 : 0) : t.is_internal, b.active !== undefined ? (b.active ? 1 : 0) : t.active, t.id);
  audit('update', 'test', t.id, req.auth.user, `Edited test "${b.name ?? t.name}"`);
  res.json(db.prepare('SELECT * FROM tests WHERE id=?').get(t.id));
});

r.delete('/tests/:id', requireRole('admin', 'subadmin'), (req, res) => {
  const t = db.prepare('SELECT * FROM tests WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  db.prepare("UPDATE tests SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.auth.user.display_name, t.id);
  audit('delete', 'test', t.id, req.auth.user, `Removed test "${t.name}" from catalog`);
  res.json({ ok: true });
});

export default r;
