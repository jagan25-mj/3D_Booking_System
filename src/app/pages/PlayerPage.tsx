import { Link, useParams } from 'react-router';
import { SaveButton } from '../components/SaveButton';
import { StadiumCard } from '../components/StadiumCard';
import { DataStamp, SectionHeader, Skeleton } from '../components/ui';
import { WikiImage } from '../components/WikiImage';
import { playerById } from '../data/players';
import { sportById } from '../data/sports';
import { stadiumById, type Stadium } from '../data/stadiums';
import { findPlayer } from '../lib/sportsdb';
import { useAsync } from '../lib/useAsync';
import { wikiSummary } from '../lib/wiki';
import NotFoundPage from './NotFoundPage';

export default function PlayerPage() {
  const { id } = useParams();
  const p = playerById(id);
  const bio = useAsync(() => (p ? wikiSummary(p.wiki) : Promise.reject(new Error('none'))), [p?.id]);
  const live = useAsync(() => (p ? findPlayer(p.name) : Promise.resolve(null)), [p?.id]);
  if (!p) return <NotFoundPage />;
  const sport = sportById(p.sport);
  const stadiums = p.stadiums.map(stadiumById).filter((s): s is Stadium => !!s);
  return (
    <div className="mx-auto max-w-7xl px-4 pt-24 sm:px-6">
      <div className="grid items-center gap-10 lg:grid-cols-[420px_1fr]">
        <div className="relative">
          <div className="absolute -inset-6 -z-10 rounded-[3rem] opacity-60 blur-3xl" style={{ background: `radial-gradient(circle, ${sport?.color}, transparent 70%)` }} />
          <WikiImage title={p.wiki} width={800} alt={p.name} eager className="aspect-[3/4] rounded-3xl border border-white/10" imgClassName="object-top" />
        </div>
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-volt">{sport?.icon} {sport?.name} · {p.flag} {p.country}</p>
          <div className="flex items-center gap-4">
            <h1 className="font-display text-5xl font-bold uppercase leading-none sm:text-7xl">{p.name}</h1>
            <SaveButton id={`player:${p.id}`} label={p.name} className="size-11 shrink-0" />
          </div>
          <dl className="mt-6 grid max-w-lg grid-cols-2 gap-3 text-sm">
            <div className="glass rounded-xl p-3"><dt className="text-xs text-slate-500">Position</dt><dd>{p.role}</dd></div>
            <div className="glass rounded-xl p-3">
              <dt className="text-xs text-slate-500">Team</dt>
              <dd>{p.retired ? 'Retired' : live.status === 'ok' && live.data?.team ? live.data.team : live.status === 'loading' ? '…' : '—'}</dd>
            </div>
            {live.status === 'ok' && live.data?.born && <div className="glass rounded-xl p-3"><dt className="text-xs text-slate-500">Born</dt><dd>{new Date(live.data.born).toLocaleDateString([], { dateStyle: 'long' })}</dd></div>}
            <div className="glass rounded-xl p-3"><dt className="text-xs text-slate-500">Nationality</dt><dd>{p.country}</dd></div>
          </dl>
          <h2 className="mt-8 font-display text-xl uppercase tracking-wide">Career highlights</h2>
          <ul className="mt-3 space-y-2">
            {p.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-slate-300"><span className="text-gold">★</span>{h}</li>
            ))}
          </ul>
          <div className="mt-6 max-w-2xl text-sm leading-relaxed text-slate-400">
            {bio.status === 'loading' && <Skeleton className="h-20" />}
            {bio.status === 'ok' && (
              <p>
                {bio.data.extract} <a href={bio.data.url} target="_blank" rel="noreferrer" className="text-volt hover:underline">Wikipedia</a>
              </p>
            )}
          </div>
          <div className="mt-3"><DataStamp source="Wikipedia and TheSportsDB" /></div>
        </div>
      </div>
      {stadiums.length > 0 && (
        <section className="mt-20">
          <SectionHeader eyebrow="Related stadiums" title={`Where to see ${p.name.split(' ').slice(-1)[0]}'s legacy`} action={<Link to="/matches" className="text-sm text-volt hover:underline">Upcoming matches →</Link>} />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{stadiums.map((s) => <StadiumCard key={s.id} s={s} />)}</div>
        </section>
      )}
    </div>
  );
}
