import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.AUTH_DB = join(mkdtempSync(join(tmpdir(), 'auth-')), 'users.json');
const { server, hashPassword, verifyPassword, validateCredentials } = await import('../server/index.mjs');

let base = '';
beforeAll(async () => {
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
});
afterAll(() => server.close());

const post = (path, body, cookie = '') =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });

describe('auth server', () => {
  it('hashes with a salt and never stores the password', async () => {
    const a = await hashPassword('secret123');
    const b = await hashPassword('secret123');
    expect(a).not.toBe(b);
    expect(a).not.toContain('secret123');
    expect(await verifyPassword('secret123', a)).toBe(true);
    expect(await verifyPassword('wrong1234', a)).toBe(false);
  });
  it('validates input', () => {
    expect(Object.keys(validateCredentials('nope', 'short'))).toEqual(['email', 'password']);
  });
  it('signs up, sets an HttpOnly cookie, and knows the user', async () => {
    const res = await post('/api/auth/signup', { name: 'Asha', email: 'asha@example.com', password: 'cricket2027' });
    expect(res.status).toBe(201);
    const cookie = res.headers.get('set-cookie');
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Lax/);
    const me = await (await fetch(`${base}/api/auth/me`, { headers: { cookie: cookie.split(';')[0] } })).json();
    expect(me.user.email).toBe('asha@example.com');
  });
  it('gives the same login error for an unknown email and a wrong password', async () => {
    const a = await (await post('/api/auth/login', { email: 'nobody@example.com', password: 'whatever1' })).json();
    const b = await (await post('/api/auth/login', { email: 'asha@example.com', password: 'whatever1' })).json();
    expect(a.error).toBe(b.error);
  });
  it('does not reveal whether an email exists on forgot password', async () => {
    const a = await (await post('/api/auth/forgot', { email: 'nobody@example.com' })).json();
    const b = await (await post('/api/auth/forgot', { email: 'asha@example.com' })).json();
    expect(a).toEqual(b);
  });
  it('refuses cross-site posts and non-JSON bodies', async () => {
    const x = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
    expect(x.status).toBe(403);
    const y = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'a' });
    expect(y.status).toBe(415);
  });
  it('rate-limits repeated attempts on one email', async () => {
    let last = 0;
    for (let i = 0; i < 10; i++) last = (await post('/api/auth/login', { email: 'target@example.com', password: 'guess1234' })).status;
    expect(last).toBe(429);
  });
  it('signs in the demo reviewer account', async () => {
    const res = await post('/api/auth/demo', {});
    expect((await res.json()).user.isDemo).toBe(true);
  });
});
