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

/**
 * True when this browser can create a hardware-accelerated WebGL context. WebGL may be off, blocked
 * or unsupported, and where it only runs in software (no GPU, remote desktops, some VMs) a full 3D
 * scene can freeze or crash the whole tab, so we treat that as "no WebGL" too.
 */
export function hasWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const opts = { failIfMajorPerformanceCaveat: true };
    const gl = (c.getContext('webgl2', opts) || c.getContext('webgl', opts)) as WebGLRenderingContext | null;
    if (!gl) return false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    const software = /swiftshader|llvmpipe|softpipe|software|basic render driver/i.test(renderer);
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return !software;
  } catch {
    return false;
  }
}
