// Auth: password login -> session token; PIN verification with 2-minute freshness window.
import crypto from 'node:crypto';
import { db, verifySecret } from './db.js';

export const PIN_TTL_SECONDS = 120; // 2 minutes

export function login(username, password) {
  const user = db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(username);
  if (!user) return null;
  if (!verifySecret(password, user.password_salt, user.password_hash)) return null;
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO sessions(token,user_id) VALUES(?,?)').run(token, user.id);
  return { token, user: publicUser(user) };
}

export function verifyPin(token, pin) {
  const session = db.prepare('SELECT * FROM sessions WHERE token=?').get(token);
  if (!session) return false;
  const user = db.prepare('SELECT * FROM users WHERE id=? AND active=1').get(session.user_id);
  if (!user) return false;
  if (!verifySecret(String(pin), user.pin_salt, user.pin_hash)) return false;
  db.prepare("UPDATE sessions SET pin_verified_at=datetime('now') WHERE token=?").run(token);
  return true;
}

export function publicUser(u) {
  return { id: u.id, username: u.username, display_name: u.display_name, role: u.role };
}

function getSession(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  const session = db.prepare('SELECT * FROM sessions WHERE token=?').get(token);
  if (!session) return null;
  const user = db.prepare('SELECT * FROM users WHERE id=? AND active=1').get(session.user_id);
  if (!user) return null;
  return { token, session, user };
}

export function pinFreshSeconds(session) {
  if (!session.pin_verified_at) return null;
  const verifiedAt = new Date(session.pin_verified_at.replace(' ', 'T') + 'Z').getTime();
  const age = (Date.now() - verifiedAt) / 1000;
  return Math.floor(Math.max(0, PIN_TTL_SECONDS - age));
}

export function requireAuth(req, res, next) {
  const ctx = getSession(req);
  if (!ctx) return res.status(401).json({ error: 'unauthenticated' });
  req.auth = ctx;
  next();
}

// Sensitive mutations require a PIN verified within the last 2 minutes.
export function requirePin(req, res, next) {
  const remaining = pinFreshSeconds(req.auth.session);
  if (remaining === null || remaining <= 0) {
    return res.status(428).json({ error: 'pin_required', message: 'PIN verification required (2-minute window expired).' });
  }
  next();
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.auth.user.role)) {
      return res.status(403).json({ error: 'forbidden', message: 'Insufficient role permissions.' });
    }
    next();
  };
}
