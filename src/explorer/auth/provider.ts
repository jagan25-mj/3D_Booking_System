import type { User } from '../model';
import { emailError, passwordError } from './validation';

export interface AuthResult {
  user?: User | null;
  error?: string;
  fields?: Record<string, string>;
  message?: string;
}

/**
 * What the UI needs from any identity backend. Two implementations: the app's own server
 * (server/index.mjs: scrypt hashes, HttpOnly cookies, rate limits) and, when the site is
 * hosted statically with no API, a browser-only demo provider. Swap in a real identity
 * provider by implementing this interface.
 */
export interface AuthProvider {
  readonly kind: 'server' | 'browser-demo';
  me(): Promise<User | null>;
  signup(name: string, email: string, password: string): Promise<AuthResult>;
  login(email: string, password: string): Promise<AuthResult>;
  logout(): Promise<void>;
  forgot(email: string): Promise<AuthResult>;
  demo(): Promise<AuthResult>;
}

const FORGOT_MSG = 'If an account exists for that email, a reset link has been sent.';
const LOGIN_MSG = 'Email or password is incorrect.';

class ServerAuth implements AuthProvider {
  readonly kind = 'server' as const;
  private async call(path: string, body?: object): Promise<AuthResult> {
    try {
      const res = await fetch(`/api/auth/${path}`, {
        method: body ? 'POST' : 'GET',
        credentials: 'same-origin',
        headers: body ? { 'Content-Type': 'application/json' } : {},
        body: body ? JSON.stringify(body) : undefined,
      });
      return (await res.json()) as AuthResult;
    } catch {
      return { error: 'Could not reach the server. Check your connection and try again.' };
    }
  }
  async me() {
    return (await this.call('me')).user ?? null;
  }
  signup(name: string, email: string, password: string) {
    return this.call('signup', { name, email, password });
  }
  login(email: string, password: string) {
    return this.call('login', { email, password });
  }
  async logout() {
    await this.call('logout', {});
  }
  forgot(email: string) {
    return this.call('forgot', { email });
  }
  demo() {
    return this.call('demo', {});
  }
}

/* ---------- browser-only demo provider ---------- */

interface StoredUser extends User {
  salt: string;
  hash: string;
}
const USERS = 'blr-demo-users';
const SESSION = 'blr-demo-session';
const ITER = 210_000;
const b64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf as ArrayBuffer)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function pbkdf2(password: string, salt: Uint8Array): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations: ITER }, key, 256);
  return b64(bits);
}

function safeGet(store: Storage, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}
function safeSet(store: Storage, key: string, value: string | null): void {
  try {
    if (value == null) store.removeItem(key);
    else store.setItem(key, value);
  } catch {
    /* private mode: the session lasts as long as the page */
  }
}

/**
 * For static hosting only. Passwords are salted PBKDF2-SHA256 hashes (never plaintext), but they
 * live in this browser's localStorage, so this is NOT production auth: there is no server to
 * enforce sessions, rate limits or resets. The UI says so whenever this provider is active.
 */
class BrowserDemoAuth implements AuthProvider {
  readonly kind = 'browser-demo' as const;
  private attempts: number[] = [];
  private users(): StoredUser[] {
    try {
      return JSON.parse(safeGet(localStorage, USERS) ?? '[]') as StoredUser[];
    } catch {
      return [];
    }
  }
  private start(u: User): AuthResult {
    safeSet(localStorage, SESSION, JSON.stringify({ id: u.id, expires: Date.now() + 7 * 864e5 }));
    return { user: { id: u.id, email: u.email, name: u.name, isDemo: u.isDemo } };
  }
  private limited(): boolean {
    const now = Date.now();
    this.attempts = this.attempts.filter((t) => now - t < 15 * 60_000);
    this.attempts.push(now);
    return this.attempts.length > 8;
  }
  async me() {
    try {
      const s = JSON.parse(safeGet(localStorage, SESSION) ?? 'null') as { id: string; expires: number } | null;
      if (!s || s.expires < Date.now()) return null;
      if (s.id === 'demo') return DEMO_USER;
      const u = this.users().find((x) => x.id === s.id);
      return u ? { id: u.id, email: u.email, name: u.name, isDemo: false } : null;
    } catch {
      return null;
    }
  }
  async signup(name: string, email: string, password: string): Promise<AuthResult> {
    const fields: Record<string, string> = {};
    const e = emailError(email);
    const p = passwordError(password);
    if (e) fields.email = e;
    if (p) fields.password = p;
    if (!name.trim()) fields.name = 'Enter your name.';
    if (Object.keys(fields).length) return { error: 'Check the highlighted fields.', fields };
    if (this.limited()) return { error: 'Too many attempts. Please wait a few minutes and try again.' };
    const users = this.users();
    const norm = email.trim().toLowerCase();
    if (users.some((u) => u.email === norm)) return { error: "We couldn't create an account with those details. If you already have one, log in or reset your password." };
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const u: StoredUser = { id: crypto.randomUUID(), email: norm, name: name.trim().slice(0, 80), isDemo: false, salt: b64(salt), hash: await pbkdf2(password, salt) };
    safeSet(localStorage, USERS, JSON.stringify([...users, u]));
    return this.start(u);
  }
  async login(email: string, password: string): Promise<AuthResult> {
    if (this.limited()) return { error: 'Too many attempts. Please wait a few minutes and try again.' };
    const u = this.users().find((x) => x.email === email.trim().toLowerCase());
    const hash = await pbkdf2(password, u ? unb64(u.salt) : new Uint8Array(16));
    if (!u || hash !== u.hash) return { error: LOGIN_MSG };
    return this.start(u);
  }
  async logout() {
    safeSet(localStorage, SESSION, null);
  }
  async forgot(): Promise<AuthResult> {
    return { message: `${FORGOT_MSG} (Browser demo mode: no email is sent.)` };
  }
  async demo() {
    return this.start(DEMO_USER);
  }
}

const DEMO_USER: User = { id: 'demo', email: 'demo.user@example.com', name: 'Demo reviewer', isDemo: true };

let chosen: Promise<AuthProvider> | null = null;

/** Uses the server when /api/health answers, otherwise the browser demo provider. */
export function authProvider(): Promise<AuthProvider> {
  chosen ??= (async () => {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1500);
      const res = await fetch('/api/health', { signal: ctrl.signal });
      clearTimeout(t);
      const body = (await res.json()) as { auth?: string };
      if (res.ok && body.auth === 'server') return new ServerAuth();
    } catch {
      /* static hosting */
    }
    return new BrowserDemoAuth();
  })();
  return chosen;
}
