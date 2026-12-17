// Small production-style server for the Stadium Seat View build: serves dist/ and a demo auth API.
// No runtime dependencies. Run after `npm run build`:  node server/index.mjs   (PORT, default 8080)
//
// Security notes
// - Passwords: scrypt (N=16384, r=8, p=1, 64-byte key) with a 16-byte random salt per user;
//   compared in constant time. Plaintext passwords are never stored or logged.
// - Sessions: 32 random bytes, HttpOnly, SameSite=Lax, Secure when served over HTTPS (or behind
//   a proxy that sets X-Forwarded-Proto: https), 7-day expiry, rotated on login.
// - Abuse: per-IP and per-email rate limits on auth routes, 10 KB JSON body cap, POSTs must be
//   JSON and same-origin (Origin header checked) as a CSRF guard.
// - Accounts live in a JSON file (AUTH_DB, default server/.data/users.json). This is a DEMO store:
//   swap it for a real database or identity provider before production.
// - Forgot password never says whether an email exists. Reset tokens are logged to the server
//   console instead of emailed (no mail provider is configured).

import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { randomBytes, randomUUID, scrypt as scryptCb, timingSafeEqual, createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const scrypt = promisify(scryptCb);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = resolve(ROOT, 'dist');
const DB_FILE = resolve(process.env.AUTH_DB || join(ROOT, 'server/.data/users.json'));
const PORT = Number(process.env.PORT || 8080);
const SESSION_DAYS = 7;
const COOKIE = 'ssv_session';
const DEMO_EMAIL = 'demo.user@example.com';

/* ---------- storage ---------- */

function loadDb() {
  try {
    return JSON.parse(readFileSync(DB_FILE, 'utf8'));
  } catch {
    return { users: [], resets: [] };
  }
}
const db = loadDb();
function saveDb() {
  mkdirSync(dirname(DB_FILE), { recursive: true });
  const tmp = `${DB_FILE}.tmp`;
  writeFileSync(tmp, JSON.stringify(db));
  renameSync(tmp, DB_FILE);
}
/** sessionId -> { userId, expires } (memory: a restart signs everyone out). */
const sessions = new Map();

/* ---------- crypto ---------- */

export async function hashPassword(password, salt = randomBytes(16)) {
  const key = await scrypt(password.normalize('NFKC'), salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
}
export async function verifyPassword(password, stored) {
  const [alg, salt, key] = String(stored).split('$');
  if (alg !== 'scrypt' || !salt || !key) return false;
  const expected = Buffer.from(key, 'base64');
  const got = await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(expected, got);
}
// Spend the same time on unknown emails as on wrong passwords.
const DUMMY_HASH = await hashPassword(randomBytes(12).toString('hex'));

/* ---------- validation ---------- */

const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
export function validateCredentials(email, password) {
  const errors = {};
  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim())) errors.email = 'Enter a valid email address.';
  if (typeof password !== 'string' || password.length < 8) errors.password = 'Use at least 8 characters.';
  else if (password.length > 200) errors.password = 'Use at most 200 characters.';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Use at least one letter and one number.';
  return errors;
}

/* ---------- rate limiting ---------- */

const buckets = new Map();
/** Fixed-window limiter: true if this key is still under `max` hits in the last `windowMs`. */
function allow(key, max, windowMs) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { n: 1, reset: now + windowMs });
    return true;
  }
  b.n++;
  return b.n <= max;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (b.reset < now) buckets.delete(k);
  for (const [k, s] of sessions) if (s.expires < now) sessions.delete(k);
}, 60_000).unref();

/* ---------- http helpers ---------- */

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
};
const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'geolocation=(self), camera=(), microphone=()',
};

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SECURITY_HEADERS, ...headers });
  res.end(JSON.stringify(body));
}
const clientIp = (req) => (req.headers['x-forwarded-for']?.split(',')[0] ?? req.socket.remoteAddress ?? '?').trim();
const isHttps = (req) => req.headers['x-forwarded-proto'] === 'https' || req.socket.encrypted;

function cookieOf(req) {
  const m = (req.headers.cookie ?? '').match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]+)`));
  return m ? m[1] : null;
}
function sessionCookie(req, id, maxAge) {
  return `${COOKIE}=${id}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${isHttps(req) ? '; Secure' : ''}`;
}
function startSession(req, user) {
  const old = cookieOf(req);
  if (old) sessions.delete(old);
  const id = randomBytes(32).toString('base64url');
  sessions.set(id, { userId: user.id, expires: Date.now() + SESSION_DAYS * 864e5 });
  return sessionCookie(req, id, SESSION_DAYS * 86400);
}
function currentUser(req) {
  const id = cookieOf(req);
  const s = id && sessions.get(id);
  if (!s || s.expires < Date.now()) return null;
  return db.users.find((u) => u.id === s.userId) ?? null;
}
const publicUser = (u) => ({ id: u.id, email: u.email, name: u.name, isDemo: !!u.isDemo });

async function readJson(req) {
  if (!(req.headers['content-type'] ?? '').startsWith('application/json')) throw Object.assign(new Error('JSON only'), { status: 415 });
  let size = 0;
  const chunks = [];
  for await (const c of req) {
    size += c.length;
    if (size > 10_240) throw Object.assign(new Error('Too large'), { status: 413 });
    chunks.push(c);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
  } catch {
    throw Object.assign(new Error('Bad JSON'), { status: 400 });
  }
}
function sameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // non-browser clients
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

/* ---------- auth routes ---------- */

const GENERIC_LOGIN = 'Email or password is incorrect.';
const LIMITED = { error: 'Too many attempts. Please wait a few minutes and try again.' };

async function ensureDemoUser() {
  let u = db.users.find((x) => x.email === DEMO_EMAIL);
  if (!u) {
    u = { id: randomUUID(), email: DEMO_EMAIL, name: 'Demo reviewer', isDemo: true, hash: await hashPassword(randomBytes(24).toString('hex')), createdAt: Date.now() };
    db.users.push(u);
    saveDb();
  }
  return u;
}

async function auth(req, res, path) {
  if (req.method === 'GET' && path === '/api/auth/me') {
    const u = currentUser(req);
    return send(res, 200, { user: u ? publicUser(u) : null });
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!sameOrigin(req)) return send(res, 403, { error: 'Cross-site request refused.' });
  const ip = clientIp(req);
  if (!allow(`ip:${ip}`, 30, 15 * 60_000)) return send(res, 429, LIMITED, { 'Retry-After': '900' });
  const body = await readJson(req);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';

  if (path === '/api/auth/logout') {
    const id = cookieOf(req);
    if (id) sessions.delete(id);
    return send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req, '', 0) });
  }
  if (path === '/api/auth/demo') {
    const u = await ensureDemoUser();
    return send(res, 200, { user: publicUser(u) }, { 'Set-Cookie': startSession(req, u) });
  }
  if (email && !allow(`email:${createHash('sha256').update(email).digest('hex')}`, 8, 15 * 60_000)) return send(res, 429, LIMITED, { 'Retry-After': '900' });

  if (path === '/api/auth/signup') {
    const errors = validateCredentials(email, body.password);
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 80) : '';
    if (!name) errors.name = 'Enter your name.';
    if (Object.keys(errors).length) return send(res, 400, { error: 'Check the highlighted fields.', fields: errors });
    if (db.users.some((u) => u.email === email)) {
      // Same wording whatever the reason, so the form can't be used to test which emails exist.
      return send(res, 400, { error: "We couldn't create an account with those details. If you already have one, log in or reset your password." });
    }
    const u = { id: randomUUID(), email, name, hash: await hashPassword(body.password), createdAt: Date.now() };
    db.users.push(u);
    saveDb();
    return send(res, 201, { user: publicUser(u) }, { 'Set-Cookie': startSession(req, u) });
  }
  if (path === '/api/auth/login') {
    if (typeof body.password !== 'string' || !email) return send(res, 400, { error: GENERIC_LOGIN });
    const u = db.users.find((x) => x.email === email && !x.isDemo);
    const ok = await verifyPassword(body.password, u?.hash ?? DUMMY_HASH);
    if (!u || !ok) return send(res, 401, { error: GENERIC_LOGIN });
    return send(res, 200, { user: publicUser(u) }, { 'Set-Cookie': startSession(req, u) });
  }
  if (path === '/api/auth/forgot') {
    const u = db.users.find((x) => x.email === email && !x.isDemo);
    if (u) {
      const token = randomBytes(24).toString('base64url');
      db.resets = (db.resets ?? []).filter((r) => r.userId !== u.id && r.expires > Date.now());
      db.resets.push({ userId: u.id, tokenHash: createHash('sha256').update(token).digest('hex'), expires: Date.now() + 30 * 60_000 });
      saveDb();
      console.log(`[auth] password reset link (demo, not emailed): /#/reset?token=${token}`);
    }
    return send(res, 200, { ok: true, message: 'If an account exists for that email, a reset link has been sent.' });
  }
  if (path === '/api/auth/reset') {
    const tokenHash = createHash('sha256').update(String(body.token ?? '')).digest('hex');
    const r = (db.resets ?? []).find((x) => x.tokenHash === tokenHash && x.expires > Date.now());
    const errors = validateCredentials('x@example.com', body.password);
    if (!r) return send(res, 400, { error: 'This reset link is invalid or has expired.' });
    if (errors.password) return send(res, 400, { error: 'Check the highlighted fields.', fields: { password: errors.password } });
    const u = db.users.find((x) => x.id === r.userId);
    u.hash = await hashPassword(body.password);
    db.resets = db.resets.filter((x) => x !== r);
    for (const [k, s] of sessions) if (s.userId === u.id) sessions.delete(k);
    saveDb();
    return send(res, 200, { ok: true });
  }
  return send(res, 404, { error: 'Not found' });
}

/* ---------- static files ---------- */

function serveStatic(req, res, path) {
  let file = normalize(join(DIST, decodeURIComponent(path)));
  if (!file.startsWith(DIST)) return send(res, 400, { error: 'Bad path' });
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(DIST, 'index.html');
  if (!existsSync(file)) return send(res, 503, { error: 'Build not found: run npm run build' });
  const hashed = /\/assets\//.test(file);
  res.writeHead(200, {
    'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
    'Cache-Control': hashed ? 'public, max-age=31536000, immutable' : 'no-cache',
    ...SECURITY_HEADERS,
  });
  createReadStream(file).pipe(res);
}

export const server = createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', 'http://x').pathname;
  try {
    if (path === '/api/health') return send(res, 200, { ok: true, auth: 'server' });
    if (path.startsWith('/api/auth/')) return await auth(req, res, path);
    if (path.startsWith('/api/')) return send(res, 404, { error: 'Not found' });
    serveStatic(req, res, path);
  } catch (err) {
    const status = err.status ?? 500;
    if (status === 500) console.error(err);
    send(res, status, { error: status === 500 ? 'Something went wrong. Please try again.' : err.message });
  }
});

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => console.log(`Stadium Seat View on http://localhost:${PORT} (auth store: ${DB_FILE})`));
}
