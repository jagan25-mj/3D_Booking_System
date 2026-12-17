import { lazy, type ComponentType } from 'react';

const KEY = 'chunk-reload-at';

/**
 * After a redeploy the old hashed JS files are gone, so a tab opened before the deploy cannot load a
 * page it has not visited yet. Reload once to pick up the new build instead of failing.
 * Returns true when a reload was started.
 */
export function reloadForNewBuild(): boolean {
  try {
    const last = Number(sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < 30_000) return false; // already tried: let the error show
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/** React.lazy that reloads once when a page's code file has gone missing after a deploy. */
export function lazyPage<T extends ComponentType<object>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().catch((err: unknown) => {
      if (reloadForNewBuild()) return new Promise<{ default: T }>(() => {}); // page is reloading
      throw err;
    }),
  );
}

/** True when this browser can create a WebGL context (it may be off, blocked or unsupported). */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
