import { Link } from 'react-router';
import type { Match } from '../lib/sportsdb';

const STATUS_STYLE: Record<Match['status'], string> = {
  live: 'bg-rose-500 text-white',
  upcoming: 'bg-electric/20 text-blue-200',
  completed: 'bg-white/10 text-slate-300',
  postponed: 'bg-amber-500/20 text-amber-200',
};

const STATUS_TEXT: Record<Match['status'], string> = { live: 'Live', upcoming: 'Upcoming', completed: 'Full time', postponed: 'Postponed' };

function Badge({ src, name }: { src?: string; name: string }) {
  return src ? (
    <img src={`${src}/small`} onError={(e) => ((e.currentTarget as HTMLImageElement).src = src)} alt="" className="size-10 object-contain" loading="lazy" />
  ) : (
    <span className="grid size-10 place-items-center rounded-full bg-white/10 text-sm font-bold">{name.slice(0, 2).toUpperCase()}</span>
  );
}

export function MatchCard({ m }: { m: Match }) {
  const showScore = m.homeScore != null && m.status !== 'upcoming';
  return (
    <Link to={`/matches/${m.id}`} className="glass group block rounded-2xl p-4 transition hover:border-white/25 hover:bg-white/[0.07]">
      <div className="mb-3 flex items-center justify-between gap-2 text-xs">
        <span className="truncate text-slate-400">{m.league}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${STATUS_STYLE[m.status]}`}>
          {m.status === 'live' && <span className="mr-1 inline-block size-1.5 animate-pulse rounded-full bg-white align-middle" />}
          {m.status === 'live' && m.progress ? `${m.progress}'` : STATUS_TEXT[m.status]}
        </span>
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <div className="flex flex-col items-center gap-1 text-center">
          <Badge src={m.homeBadge} name={m.home} />
          <span className="line-clamp-2 text-sm font-medium">{m.home}</span>
        </div>
        <div className="font-display text-2xl tabular-nums">
          {showScore ? `${m.homeScore} – ${m.awayScore ?? 0}` : <span className="text-base text-slate-400">vs</span>}
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          {m.away && <Badge src={m.awayBadge} name={m.away} />}
          <span className="line-clamp-2 text-sm font-medium">{m.away}</span>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/5 pt-3 text-xs text-slate-400">
        <span className="truncate">📍 {m.venue || 'Venue to be confirmed'}{m.country ? `, ${m.country}` : ''}</span>
        {m.start && (
          <time dateTime={m.start.toISOString()} className="shrink-0">
            {m.start.toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
          </time>
        )}
      </div>
    </Link>
  );
}
