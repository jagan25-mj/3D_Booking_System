import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  /** What to show instead of the children after they throw. Gets the error and a retry callback. */
  fallback: ReactNode | ((error: Error, retry: () => void) => ReactNode);
  children: ReactNode;
}

/** Keeps one failing part of the page (a 3D scene, a map, a page) from blanking the whole site. */
export class ErrorBoundary extends Component<Props, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Section failed to render:', error, info.componentStack);
  }

  retry = () => this.setState({ error: null });

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const { fallback } = this.props;
    return typeof fallback === 'function' ? fallback(error, this.retry) : fallback;
  }
}

/** Full-page fallback used around each route. */
export function PageError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <div className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-6 text-center">
      <div>
        <p className="font-display text-3xl uppercase tracking-wide text-white">This page hit a problem</p>
        <p className="mt-3 text-slate-400">Something on this page failed to load. The rest of the site still works.</p>
        <p className="mt-2 break-words font-mono text-xs text-slate-500">{error.message}</p>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={retry} className="glow-btn rounded-full px-5 py-2 text-sm font-semibold">Try again</button>
          <button onClick={() => location.reload()} className="rounded-full border border-white/15 px-5 py-2 text-sm text-slate-200 hover:bg-white/5">Reload</button>
          <a href="/" className="rounded-full border border-white/15 px-5 py-2 text-sm text-slate-200 hover:bg-white/5">Home</a>
        </div>
      </div>
    </div>
  );
}
