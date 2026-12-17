import type { DataConfidence, Sourced } from '../model';

export function esc(text: unknown): string {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Tagged template that escapes every interpolated value unless it is wrapped with raw(). */
export class Raw {
  constructor(readonly html: string) {}
}
export const raw = (html: string) => new Raw(html);
export function html(strings: TemplateStringsArray, ...values: unknown[]): Raw {
  let out = strings[0];
  values.forEach((v, i) => {
    const part = Array.isArray(v) ? v.map((x) => (x instanceof Raw ? x.html : esc(x))).join('') : v instanceof Raw ? v.html : v === false || v == null ? '' : esc(v);
    out += part + strings[i + 1];
  });
  return new Raw(out);
}

export function mount(host: HTMLElement, content: Raw): void {
  host.innerHTML = content.html;
}

export const $ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => root.querySelector<T & Element>(sel) as T | null;
export const $$ = <T extends Element = HTMLElement>(root: ParentNode, sel: string) => [...root.querySelectorAll(sel)] as T[];

export const CONFIDENCE: Record<DataConfidence, { label: string; icon: string; tone: string; text: string }> = {
  verified: { label: 'Verified', icon: '✓', tone: 'ok', text: 'Checked against a source' },
  approximate: { label: 'Approximate', icon: '≈', tone: 'info', text: 'Sourced, but rounded or estimated' },
  unverified: { label: 'Unverified', icon: '?', tone: 'warn', text: 'Not confirmed, or sources disagree' },
  'synthetic-demo': { label: 'Demo data', icon: '◇', tone: 'demo', text: 'Made up for this prototype; not the real venue' },
};

export function badge(c: DataConfidence, prefix = ''): Raw {
  const b = CONFIDENCE[c];
  return html`<span class="x-badge x-badge--${b.tone}" title="${b.text}"><span aria-hidden="true">${b.icon}</span> ${prefix}${b.label}</span>`;
}

/** A sourced value with its confidence, or a plain "unavailable" line. */
export function sourced<T>(s: Sourced<T>, fmt: (v: T) => string, missing: string): Raw {
  if (s.value == null) return html`<span class="x-missing">${missing}</span> ${badge(s.confidence)}${s.source !== missing ? html`<span class="x-src">${s.source}</span>` : ''}`;
  return html`${fmt(s.value)} ${badge(s.confidence)}`;
}

/** Inline SVG icons (decorative: every use sits next to a text label). */
export const ICON = {
  fork: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10"/><path d="M17 21V3c-2 1-3.5 3.5-3.5 7 0 2 1.5 3 3.5 3"/></svg>',
  wc: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><circle cx="7" cy="4.5" r="2"/><circle cx="17" cy="4.5" r="2"/><path d="M5 8h4l1 7H8.5v6h-3v-6H4zM15 8h4l2 8h-2.5v5h-3v-5H13z"/></svg>',
  aid: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>',
  access: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="4" r="1.6" fill="currentColor"/><path d="M12 7v6h5l2 6M12 10h5M9.5 10.5a6 6 0 1 0 6.8 7.8"/></svg>',
  vip: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>',
  gate: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 21V9l8-5 8 5v12M9 21v-7h6v7"/></svg>',
  pin: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>',
  seat: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M6 4h12v8H6zM4 13h16v3H4zM6 16h2v5H6zm10 0h2v5h-2z"/></svg>',
  shade: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M2 11a10 10 0 0 1 20 0zM11 11h2v8a3 3 0 0 1-6 0h2a1 1 0 0 0 2 0z"/></svg>',
  star: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5L12 17l-6.5 4 2-7.5L2 9h7z"/></svg>',
  check: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
  cross: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  clock: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
};
export const icon = (name: keyof typeof ICON) => raw(ICON[name]);

/** Prefers-reduced-motion, or the app's own "Reduce 3D effects" switch. */
export function reducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches || prefs.reduce3d;
}

const PREFS = 'blr-explorer-prefs';
export const prefs: { reduce3d: boolean } = (() => {
  try {
    return { reduce3d: false, ...(JSON.parse(localStorage.getItem(PREFS) ?? '{}') as object) };
  } catch {
    return { reduce3d: false };
  }
})();
export function savePrefs(): void {
  try {
    localStorage.setItem(PREFS, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

/** Polite announcement for screen readers. */
export function announce(text: string): void {
  const el = document.getElementById('x-live');
  if (!el) return;
  el.textContent = '';
  setTimeout(() => (el.textContent = text), 30);
}
