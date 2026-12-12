import { escapeHtml } from './labels';

export interface IntroTitle {
  /** Fade the title out (once). */
  hide(): void;
}

/**
 * Title card shown over the opening flight: the venue's name and what you can do here. Fades out
 * when the flight ends or is skipped; any click, tap, wheel or key press skips it.
 */
export function mountIntro(stage: HTMLElement, venue: string, onSkip: () => void): IntroTitle {
  const el = document.createElement('div');
  el.className = 'intro';
  el.setAttribute('role', 'status');
  el.innerHTML = `
    <p class="intro-kicker">Welcome to</p>
    <h2 class="intro-title">${escapeHtml(venue)}</h2>
    <p class="intro-steps">${['Pick a block', 'Choose your seat', 'See your view', 'Go VIP']
      .map((t) => `<span>${t}</span>`)
      .join(' <span aria-hidden="true">·</span> ')}</p>
    <p class="intro-skip">${matchMedia('(pointer: coarse)').matches ? 'Tap to skip' : 'Click or press any key to skip'}</p>`;
  stage.append(el);

  let done = false;
  const skip = () => {
    if (done) return;
    onSkip();
    hide();
  };
  const events = ['pointerdown', 'wheel', 'keydown'] as const;
  const hide = () => {
    if (done) return;
    done = true;
    events.forEach((e) => window.removeEventListener(e, skip, true));
    el.classList.add('is-hidden');
    el.addEventListener('transitionend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 1500);
  };
  events.forEach((e) => window.addEventListener(e, skip, { capture: true, passive: true }));
  return { hide };
}
