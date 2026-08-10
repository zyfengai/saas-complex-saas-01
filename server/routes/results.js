// Results workflow: pending -> in_progress -> completed (doctor approval) -> delivered.
// Every edit records editor identity + timestamp. PIN freshness required for mutations.
import { Router } from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, audit } from '../db.js';
import { requireAuth, requirePin, requireRole } from '../auth.js';
import { patientFinancials } from '../util.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `result-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
    }
  }),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg'].includes(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Only Word / PDF / image result files are allowed'), ok);
  }
});

const r = Router();
r.use(requireAuth);

function logEdit(resultId, user, action, detail = '') {
  db.prepare('INSERT INTO result_edits(result_id,editor_name,editor_role,action,detail) VALUES(?,?,?,?,?)')
    .run(resultId, user.display_name, user.role, action, detail);
}

r.get('/results', (req, res) => {
  const status = req.query.status;
  let sql = `SELECT r.*, p.patient_uid, p.first_name_en, p.first_name_ar, p.last_name, p.visit_date, p.phone
             FROM results r JOIN patients p ON p.id=r.patient_id WHERE p.deleted_at IS NULL`;
  const params = [];
  if (status) { sql += ' AND r.status=?'; params.push(status); }
  sql += ' ORDER BY r.updated_at DESC, r.id DESC LIMIT 300';
  const rows = db.prepare(sql).all(...params).map((row) => ({ ...row, financials: patientFinancials(row.patient_id) }));
  res.json(rows);
});

// Technician uploads result file / values -> in_progress
r.post('/results/:patientId/upload', requirePin, requireRole('technician', 'admin', 'subadmin'), upload.single('file'), (req, res) => {
  const patient = db.prepare('SELECT * FROM patients WHERE id=? AND deleted_at IS NULL').get(req.params.patientId);
  if (!patient) return res.status(404).json({ error: 'patient not found' });
  db.prepare("INSERT INTO results(patient_id,status) VALUES(?, 'pending') ON CONFLICT(patient_id) DO NOTHING").run(patient.id);
  const result = db.prepare('SELECT * FROM results WHERE patient_id=?').get(patient.id);
  const fileUrl = req.file ? `/uploads/${req.file.filename}` : result.file_url;
  db.prepare("UPDATE results SET status='in_progress', file_url=?, values_text=COALESCE(?, values_text), updated_at=datetime('now') WHERE id=?")
    .run(fileUrl, req.body.values_text || null, result.id);
  logEdit(result.id, req.auth.user, 'upload', req.file ? `Uploaded ${req.file.originalname}` : 'Entered result values');
  audit('result_upload', 'result', result.id, req.auth.user, `for ${patient.patient_uid}`);
  res.json(db.prepare('SELECT * FROM results WHERE id=?').get(result.id));
});

// Doctor approval -> completed
r.post('/results/:id/approve', requirePin, requireRole('doctor', 'admin'), (req, res) => {
  const result = db.prepare('SELECT * FROM results WHERE id=?').get(req.params.id);
  if (!result) return res.status(404).json({ error: 'not found' });
  if (result.status !== 'in_progress') return res.status(409).json({ error: 'only in-progress results can be approved' });
  db.prepare("UPDATE results SET status='completed', approved_by=?, approved_at=datetime('now'), updated_at=datetime('now') WHERE id=?")
    .run(req.auth.user.display_name, result.id);
  logEdit(result.id, req.auth.user, 'approve', 'Result reviewed and approved');
  res.json(db.prepare('SELECT * FROM results WHERE id=?').get(result.id));
});

// Mark delivered (after approval). Notification allowed only when balance is zero.
r.post('/results/:id/deliver', requirePin, requireRole('admin', 'subadmin', 'worker'), (req, res) => {
  const result = db.prepare('SELECT * FROM results WHERE id=?').get(req.params.id);
  if (!result) return res.status(404).json({ error: 'not found' });
  if (result.status !== 'completed') return res.status(409).json({ error: 'result must be doctor-approved (completed) before delivery' });
  db.prepare("UPDATE results SET status='delivered', delivered_by=?, delivered_at=datetime('now'), updated_at=datetime('now') WHERE id=?")
    .run(req.auth.user.display_name, result.id);
  logEdit(result.id, req.auth.user, 'deliver', 'Result delivered to patient');
  res.json(db.prepare('SELECT * FROM results WHERE id=?').get(result.id));
});

// Edit values / reject back to in_progress
r.put('/results/:id', requirePin, requireRole('technician', 'doctor', 'admin'), (req, res) => {
  const result = db.prepare('SELECT * FROM results WHERE id=?').get(req.params.id);
  if (!result) return res.status(404).json({ error: 'not found' });
  const b = req.body;
  const newStatus = b.status && ['pending', 'in_progress'].includes(b.status) ? b.status : result.status;
  db.prepare("UPDATE results SET values_text=COALESCE(?, values_text), status=?, updated_at=datetime('now') WHERE id=?")
    .run(b.values_text ?? null, newStatus, result.id);
  logEdit(result.id, req.auth.user, 'edit', b.note || 'Edited result values');
  res.json(db.prepare('SELECT * FROM results WHERE id=?').get(result.id));
});

r.get('/results/:id/history', (req, res) => {
  res.json(db.prepare('SELECT * FROM result_edits WHERE result_id=? ORDER BY id DESC').all(req.params.id));
});

export default r;
