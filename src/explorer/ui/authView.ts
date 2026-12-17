import { emailError, passwordError } from '../auth/validation';
import { session, setUser } from '../context';
import { $, $$, html, icon, mount, type Raw } from './dom';
import type { Route } from './shared';

type Mode = 'login' | 'signup' | 'forgot' | 'reset';

function field(id: string, label: string, type: string, auto: string, hint = ''): Raw {
  const pw = type === 'password';
  return html`
    <div class="x-field">
      <label for="${id}" class="x-label">${label}</label>
      <div class="${pw ? 'x-pw' : ''}">
        <input id="${id}" name="${id}" type="${type}" class="x-input" autocomplete="${auto}" required aria-describedby="${id}-err ${hint ? `${id}-hint` : ''}">
        ${pw ? html`<button type="button" class="x-pw__toggle" data-toggle="${id}" aria-pressed="false" aria-label="Show password">Show</button>` : ''}
      </div>
      ${hint ? html`<p id="${id}-hint" class="x-hint">${hint}</p>` : ''}
      <p id="${id}-err" class="x-error" aria-live="polite"></p>
    </div>`;
}

const TITLE: Record<Mode, string> = { login: 'Sign in', signup: 'Create an account', forgot: 'Reset your password', reset: 'Choose a new password' };

export async function renderAuth(host: HTMLElement, route: Route, mode: Mode): Promise<void> {
  await session.ready;
  const next = route.params.get('next') ?? '/bookings';
  const provider = session.provider!;
  if (session.user && mode !== 'reset') {
    location.hash = `#${next}`;
    return;
  }
  const q = `?next=${encodeURIComponent(next)}`;
  mount(
    host,
    html`
    <div class="x-card x-narrow x-auth">
      <h1 class="x-h2">${TITLE[mode]}</h1>
      ${route.params.get('next') ? html`<p class="x-notice">Sign in to hold seats and pay. You can keep browsing stadiums and seats without an account.</p>` : ''}
      ${provider.kind === 'browser-demo' ? html`<p class="x-proto" role="note">Browser demo mode: no auth server is connected, so accounts are stored (hashed) in this browser only. Run <code>server/index.mjs</code> for server-side auth.</p>` : ''}
      <div id="form-error" class="x-alert" role="alert" hidden></div>
      <form id="auth-form" novalidate>
        ${mode === 'signup' ? field('name', 'Name', 'text', 'name') : ''}
        ${mode !== 'reset' ? field('email', 'Email', 'email', 'email') : ''}
        ${mode !== 'forgot' ? field('password', mode === 'reset' ? 'New password' : 'Password', 'password', mode === 'login' ? 'current-password' : 'new-password', mode === 'login' ? '' : 'At least 8 characters, with a letter and a number.') : ''}
        <button class="x-btn x-btn--primary x-btn--block x-btn--lg" type="submit">${mode === 'forgot' ? 'Send reset link' : TITLE[mode]}</button>
      </form>
      ${mode === 'login' || mode === 'signup' ? html`<div class="x-or"><span>or</span></div><button type="button" class="x-btn x-btn--block" id="demo">${icon('check')} Continue with the demo account</button><p class="x-hint">For reviewers: signs in as demo.user@example.com, no password needed.</p>` : ''}
      <p class="x-authlinks">
        ${mode === 'login' ? html`<a href="#/forgot${q}">Forgot password?</a> · <a href="#/signup${q}">Create an account</a>` : html`<a href="#/login${q}">Back to sign in</a>`}
        · <a href="#/city/bengaluru">Keep browsing as a guest</a>
      </p>
    </div>`,
  );

  const form = $<HTMLFormElement>(host, '#auth-form')!;
  const showErr = (id: string, msg: string | null) => {
    const input = $<HTMLInputElement>(host, `#${id}`);
    const out = $(host, `#${id}-err`);
    if (!input || !out) return;
    out.textContent = msg ?? '';
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  };
  const check = (id: string): string | null => {
    const v = $<HTMLInputElement>(host, `#${id}`)?.value ?? '';
    if (id === 'email') return emailError(v);
    if (id === 'password') return mode === 'login' ? (v ? null : 'Enter your password.') : passwordError(v);
    if (id === 'name') return v.trim() ? null : 'Enter your name.';
    return null;
  };
  $$<HTMLInputElement>(form, 'input').forEach((i) => i.addEventListener('blur', () => i.value && showErr(i.id, check(i.id))));
  $$<HTMLButtonElement>(form, '[data-toggle]').forEach((b) =>
    b.addEventListener('click', () => {
      const input = $<HTMLInputElement>(host, `#${b.dataset.toggle}`)!;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      b.textContent = show ? 'Hide' : 'Show';
      b.setAttribute('aria-pressed', String(show));
      b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }),
  );
  const alertBox = $(host, '#form-error')!;
  const fail = (msg: string, fields?: Record<string, string>) => {
    alertBox.hidden = false;
    alertBox.textContent = msg;
    alertBox.className = 'x-alert';
    Object.entries(fields ?? {}).forEach(([k, v]) => showErr(k, v));
    ($<HTMLInputElement>(host, '[aria-invalid="true"]') ?? alertBox).focus?.();
  };
  const done = (u: typeof session.user) => {
    setUser(u);
    location.hash = `#${next}`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ids = $$<HTMLInputElement>(form, 'input').map((i) => i.id);
    const errs = Object.fromEntries(ids.map((id) => [id, check(id)]).filter(([, m]) => m)) as Record<string, string>;
    ids.forEach((id) => showErr(id, errs[id] ?? null));
    if (Object.keys(errs).length) return fail('Check the highlighted fields.');
    const val = (id: string) => $<HTMLInputElement>(host, `#${id}`)?.value ?? '';
    const btn = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
    btn.disabled = true;
    btn.setAttribute('aria-busy', 'true');
    try {
      if (mode === 'login') {
        const r = await provider.login(val('email'), val('password'));
        return r.user ? done(r.user) : fail(r.error ?? 'Email or password is incorrect.');
      }
      if (mode === 'signup') {
        const r = await provider.signup(val('name'), val('email'), val('password'));
        return r.user ? done(r.user) : fail(r.error ?? 'Could not create the account.', r.fields);
      }
      if (mode === 'forgot') {
        const r = await provider.forgot(val('email'));
        alertBox.hidden = false;
        alertBox.className = 'x-alert x-alert--ok';
        alertBox.textContent = r.message ?? r.error ?? 'If an account exists for that email, a reset link has been sent.';
        return;
      }
      const res = await fetch('/api/auth/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: route.params.get('token'), password: val('password') }) }).then((r) => r.json() as Promise<{ ok?: boolean; error?: string; fields?: Record<string, string> }>).catch(() => ({ error: 'Password reset needs the auth server.' }) as { ok?: boolean; error?: string; fields?: Record<string, string> });
      if (res.ok) location.hash = '#/login';
      else fail(res.error ?? 'Could not reset the password.', res.fields);
    } finally {
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    }
  });
  $(host, '#demo')?.addEventListener('click', async () => {
    const r = await provider.demo();
    if (r.user) done(r.user);
    else fail(r.error ?? 'Demo sign-in failed.');
  });
}
