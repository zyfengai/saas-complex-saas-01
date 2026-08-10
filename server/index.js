// Pioneer Lab server entrypoint.
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { db, getSetting } from './db.js';
import { login, verifyPin, requireAuth, publicUser, pinFreshSeconds } from './auth.js';
import patientsRouter from './routes/patients.js';
import testsRouter from './routes/tests.js';
import resultsRouter from './routes/results.js';
import suppliersRouter from './routes/suppliers.js';
import financeRouter from './routes/finance.js';
import adminRouter from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ---- auth endpoints ----
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const out = login(username || '', password || '');
  if (!out) return res.status(401).json({ error: 'invalid credentials' });
  res.json({ ...out, pin_required: true });
});
app.post('/api/auth/pin', requireAuth, (req, res) => {
  if (!verifyPin(req.auth.token, req.body.pin)) return res.status(401).json({ error: 'invalid PIN' });
  res.json({ ok: true, pin_ttl_seconds: 120 });
});
app.post('/api/auth/logout', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE token=?').run(req.auth.token);
  res.json({ ok: true });
});
app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.auth.user), pin_fresh_seconds: pinFreshSeconds(req.auth.session) });
});
app.get('/api/meta', requireAuth, (_req, res) => {
  res.json({
    lab_name: getSetting('lab_name'), lab_name_ar: getSetting('lab_name_ar'),
    usd_iqd_rate: Number(getSetting('usd_iqd_rate', '1480')),
    roles: ['admin', 'subadmin', 'technician', 'doctor', 'worker']
  });
});

app.use('/api', patientsRouter);
app.use('/api', testsRouter);
app.use('/api', resultsRouter);
app.use('/api', suppliersRouter);
app.use('/api', financeRouter);
app.use('/api', adminRouter);

// ---- serve built frontend ----
const distDir = path.join(__dirname, '..', 'web', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get(/^(?!\/api|\/uploads).*/, (_req, res) => res.sendFile(path.join(distDir, 'index.html')));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.message?.includes('Only Word') ? 400 : 500).json({ error: err.message || 'server error' });
});

const PORT = process.env.PORT || 4173;
app.listen(PORT, () => console.log(`Pioneer Lab server running at http://localhost:${PORT}`));
