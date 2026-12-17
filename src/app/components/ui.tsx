import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

export function Spinner({ label }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 text-sm text-slate-400">
      <span className="size-5 animate-spin rounded-full border-2 border-slate-600 border-t-volt" aria-hidden />
      {label && <span>{label}…</span>}
    </div>
  );
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded-xl bg-white/5 ${className}`} aria-hidden />;
}

export function SectionHeader({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-volt">{eyebrow}</p>}
        <h2 className="font-display text-3xl font-semibold uppercase tracking-wide sm:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5, delay, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  );
}

export function ErrorState({ title = 'Could not load this right now', detail, onRetry }: { title?: string; detail?: string; onRetry?: () => void }) {
  return (
    <div className="glass rounded-2xl p-6 text-sm">
      <p className="font-semibold text-rose-300">{title}</p>
      {detail && <p className="mt-1 text-slate-400">{detail}</p>}
      {onRetry && (
        <button onClick={onRetry} className="mt-3 rounded-full bg-white/10 px-4 py-1.5 text-slate-100 hover:bg-white/20">
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="glass rounded-2xl p-6 text-sm text-slate-400">{children}</div>;
}

/** Says where data came from and when it was fetched. */
export function DataStamp({ source, at, href }: { source: string; at?: Date; href?: string }) {
  return (
    <p className="text-xs text-slate-500">
      Data:{' '}
      {href ? (
        <a className="underline decoration-dotted hover:text-slate-300" href={href} target="_blank" rel="noreferrer">
          {source}
        </a>
      ) : (
        source
      )}
      {at && <> · updated {at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</>}
    </p>
  );
}

export function Chip({ active, onClick, children, color }: { active?: boolean; onClick?: () => void; children: ReactNode; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm transition ${
        active ? 'border-transparent bg-white text-slate-900' : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
      }`}
      style={active && color ? { background: color, color: '#0b1020' } : undefined}
    >
      {children}
    </button>
  );
}
