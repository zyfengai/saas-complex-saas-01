// Admin: user & credential management, settings, audit log, deleted files, templates.
import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, audit, makeSecret, setSetting } from '../db.js';
import { requireAuth, requirePin, requireRole } from '../auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, `tpl-${Date.now()}${path.extname(file.originalname).toLowerCase()}`)
  }),
  limits: { fileSize: 25 * 1024 * 1024 }
});

const r = Router();
r.use(requireAuth);

// ---- users (admin only: only Admin Ibrahim changes passwords/PINs) ----
r.get('/users', requireRole('admin'), (_req, res) => {
  res.json(db.prepare('SELECT id,username,display_name,role,active,created_at FROM users ORDER BY id').all());
});
r.post('/users', requirePin, requireRole('admin'), (req, res) => {
  const { username, display_name, role, password, pin } = req.body;
  if (!username || !display_name || !role || !password || !pin) return res.status(400).json({ error: 'all fields required' });
  if (!/^\d{4,8}$/.test(String(pin))) return res.status(400).json({ error: 'PIN must be 4-8 digits' });
  const p = makeSecret(password); const p2 = makeSecret(String(pin));
  try {
    const info = db.prepare('INSERT INTO users(username,display_name,role,password_hash,password_salt,pin_hash,pin_salt) VALUES(?,?,?,?,?,?,?)')
      .run(username, display_name, role, p.hash, p.salt, p2.hash, p2.salt);
    audit('create', 'user', info.lastInsertRowid, req.auth.user, `Created ${role} ${username}`);
    res.status(201).json({ id: info.lastInsertRowid });
  } catch {
    res.status(409).json({ error: 'username already exists' });
  }
});
r.put('/users/:id', requirePin, requireRole('admin'), (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
  if (!u) return res.status(404).json({ error: 'not found' });
  const b = req.body;
  if (b.password) {
    const p = makeSecret(b.password);
    db.prepare('UPDATE users SET password_hash=?, password_salt=? WHERE id=?').run(p.hash, p.salt, u.id);
  }
  if (b.pin) {
    if (!/^\d{4,8}$/.test(String(b.pin))) return res.status(400).json({ error: 'PIN must be 4-8 digits' });
    const p2 = makeSecret(String(b.pin));
    db.prepare('UPDATE users SET pin_hash=?, pin_salt=? WHERE id=?').run(p2.hash, p2.salt, u.id);
  }
  if (b.display_name || b.role || b.active !== undefined) {
    db.prepare('UPDATE users SET display_name=?, role=?, active=? WHERE id=?')
      .run(b.display_name ?? u.display_name, b.role ?? u.role, b.active !== undefined ? (b.active ? 1 : 0) : u.active, u.id);
  }
  db.prepare('DELETE FROM sessions WHERE user_id=?').run(u.id); // force re-login after credential change
  audit('update', 'user', u.id, req.auth.user, `Updated credentials/settings for ${u.username}`);
  res.json({ ok: true });
});

// ---- settings ----
r.put('/settings', requirePin, requireRole('admin'), (req, res) => {
  for (const [k, v] of Object.entries(req.body || {})) setSetting(k, v);
  audit('settings', 'settings', '-', req.auth.user, JSON.stringify(req.body));
  res.json({ ok: true });
});

// ---- audit log & deleted files (admin only) ----
r.get('/audit-log', requireRole('admin'), (req, res) => {
  const action = req.query.action;
  let sql = 'SELECT * FROM audit_log';
  const params = [];
  if (action) { sql += ' WHERE action=?'; params.push(action); }
  sql += ' ORDER BY id DESC LIMIT 500';
  res.json(db.prepare(sql).all(...params));
});
r.get('/deletions', requireRole('admin'), (_req, res) => {
  res.json(db.prepare("SELECT * FROM audit_log WHERE action IN ('delete','hard_delete','cancel_test') ORDER BY id DESC LIMIT 300").all());
});

// ---- templates (upload open to staff; delete admin/subadmin) ----
r.get('/templates', (_req, res) => {
  res.json(db.prepare('SELECT * FROM templates WHERE deleted_at IS NULL ORDER BY id DESC').all());
});
r.post('/templates', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'file required' });
  const info = db.prepare('INSERT INTO templates(name,file_url,uploaded_by) VALUES(?,?,?)')
    .run(req.body.name || req.file.originalname, `/uploads/${req.file.filename}`, req.auth.user.display_name);
  audit('template_upload', 'template', info.lastInsertRowid, req.auth.user, req.file.originalname);
  res.status(201).json(db.prepare('SELECT * FROM templates WHERE id=?').get(info.lastInsertRowid));
});
r.delete('/templates/:id', requirePin, requireRole('admin', 'subadmin'), (req, res) => {
  const t = db.prepare('SELECT * FROM templates WHERE id=? AND deleted_at IS NULL').get(req.params.id);
  if (!t) return res.status(404).json({ error: 'not found' });
  db.prepare("UPDATE templates SET deleted_at=datetime('now'), deleted_by=? WHERE id=?").run(req.auth.user.display_name, t.id);
  audit('delete', 'template', t.id, req.auth.user, `Removed template ${t.name}`);
  res.json({ ok: true });
});

export default r;
