import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { DishCard } from '../components/DishCard';
import { MatchCard } from '../components/MatchCard';
import { RoutePlanner } from '../components/RoutePlanner';
import { SaveButton } from '../components/SaveButton';
import { DataStamp, EmptyState, ErrorState, Reveal, SectionHeader, Skeleton } from '../components/ui';
import { WikiImage } from '../components/WikiImage';
import { DISHES } from '../data/food';
import { PLAYERS } from '../data/players';
import { sportById } from '../data/sports';
import { COUNTRY_INFO, stadiumById, stadiumTimeZone, type Stadium } from '../data/stadiums';
import { money, rates } from '../lib/currency';
import { engineUrl, hasOwnModel } from '../lib/links';
import { usePrefs } from '../lib/prefs';
import { teamFixtures } from '../lib/sportsdb';
import { useAsync } from '../lib/useAsync';
import { weather, weatherIcon } from '../lib/weather';
import { wikiSummary } from '../lib/wiki';
import NotFoundPage from './NotFoundPage';

function LocalClock({ tz }: { tz: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return <>{now.toLocaleTimeString([], { timeZone: tz, hour: '2-digit', minute: '2-digit' })}</>;
}

function VisitorInfo({ s }: { s: Stadium }) {
  const info = COUNTRY_INFO[s.cc];
  const tz = stadiumTimeZone(s);
  const { currency } = usePrefs();
  const w = useAsync(() => weather(s), [s.id]);
  const fx = useAsync(() => (info && info.currency !== currency ? rates(currency) : Promise.resolve(null)), [currency, info?.currency]);
  const rate = fx.status === 'ok' && fx.data && info ? fx.data.rates[info.currency] : null;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div className="glass rounded-2xl p-4">
        <p className="text-xs uppercase tracking-widest text-slate-500">Local time</p>
        <p className="mt-1 font-display text-3xl"><LocalClock tz={tz} /></p>
        <p className="text-xs text-slate-400">{tz.replace(/_/g, ' ')}</p>
      </div>
      <div className="glass rounded-2xl p-4">
        <p className="text-xs uppercase tracking-widest text-slate-500">Weather now</p>
        {w.status === 'loading' && <Skeleton className="mt-2 h-10" />}
        {w.status === 'error' && <p className="mt-1 text-sm text-slate-400">Unavailable</p>}
        {w.status === 'ok' && (
          <>
            <p className="mt-1 font-display text-3xl">
              {weatherIcon(w.data.code).icon} {Math.round(w.data.tempC)}°C
            </p>
            <p className="text-xs text-slate-400">
              {weatherIcon(w.data.code).text} · wind {Math.round(w.data.windKmh)} km/h ·{' '}
              {w.data.days.slice(1).map((d) => `${new Date(d.date).toLocaleDateString([], { weekday: 'short' })} ${weatherIcon(d.code).icon} ${Math.round(d.max)}°`).join('  ')}
            </p>
          </>
        )}
      </div>
      <div className="glass rounded-2xl p-4">
        <p className="text-xs uppercase tracking-widest text-slate-500">Currency</p>
        <p className="mt-1 font-display text-3xl">{info?.currency ?? '—'}</p>
        <p className="text-xs text-slate-400">
          {rate ? `${money(1, currency)} = ${money(rate, info!.currency)} (ECB rate, ${fx.status === 'ok' && fx.data?.date})` : info?.currency === currency ? 'Same as your currency' : fx.status === 'loading' ? 'Loading rate…' : 'Rate unavailable'}
        </p>
      </div>
      <div className="glass rounded-2xl p-4">
        <p className="text-xs uppercase tracking-widest text-slate-500">Language</p>
        <p className="mt-1 text-lg">{info?.language ?? '—'}</p>
        <a className="text-xs text-volt hover:underline" href={`https://translate.google.com/?sl=auto&tl=${(navigator.language || 'en').split('-')[0]}`} target="_blank" rel="noreferrer">
          Open a translator →
        </a>
      </div>
    </div>
  );
}

function Fixtures({ s }: { s: Stadium }) {
  const res = useAsync(() => (s.teams?.length ? teamFixtures(s.teams) : Promise.resolve(null)), [s.id]);
  if (!s.teams?.length)
    return (
      <EmptyState>
        We don't have a live fixture feed for this venue yet. See <Link className="text-volt hover:underline" to="/matches">today's matches worldwide</Link>.
      </EmptyState>
    );
  if (res.status === 'loading') return <div className="grid gap-4 sm:grid-cols-2"><Skeleton className="h-40" /><Skeleton className="h-40" /></div>;
  if (res.status === 'error' || !res.data) return <ErrorState detail="Fixture data is unavailable right now. We never show made-up fixtures." onRetry={res.reload} />;
  const { upcoming, recent } = res.data.data;
  return (
    <div className="space-y-6">
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">Next up</h3>
        {upcoming.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{upcoming.map((m) => <MatchCard key={m.id} m={m} />)}</div> : <EmptyState>No upcoming fixtures published yet.</EmptyState>}
      </div>
      {recent.length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-400">Recent results</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{recent.slice(0, 3).map((m) => <MatchCard key={m.id} m={m} />)}</div>
        </div>
      )}
      <DataStamp source="TheSportsDB" href="https://www.thesportsdb.com" at={res.data.fetchedAt} />
    </div>
  );
}

export default function StadiumPage() {
  const { id } = useParams();
  const { hash } = useLocation();
  const s = stadiumById(id);
  const about = useAsync(() => (s ? wikiSummary(s.wiki) : Promise.reject(new Error('none'))), [s?.id]);
  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 400);
  }, [hash]);
  if (!s) return <NotFoundPage />;
  const info = COUNTRY_INFO[s.cc];
  const dishes = DISHES.filter((d) => d.cuisine === info?.cuisine);
  const players = PLAYERS.filter((p) => p.stadiums.includes(s.id));
  return (
    <div>
      <section className="relative isolate flex min-h-[70vh] items-end overflow-hidden pt-16">
        <WikiImage title={s.wiki} width={1920} alt={s.name} eager className="absolute inset-0 -z-10" imgClassName="opacity-70" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-night/50 to-night/10" />
        <div className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6">
          <nav className="mb-4 text-sm text-slate-400">
            <Link to="/explore" className="hover:text-white">World map</Link> / <Link to={`/stadiums?sport=${s.sports[0]}`} className="hover:text-white">{sportById(s.sports[0])?.name}</Link>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-2 flex flex-wrap gap-2">
                {s.sports.map((sp) => (
                  <span key={sp} className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-slate-900" style={{ background: sportById(sp)?.color }}>
                    {sportById(sp)?.icon} {sportById(sp)?.name}
                  </span>
                ))}
              </p>
              <h1 className="font-display text-5xl font-bold uppercase leading-none sm:text-7xl">{s.name}</h1>
              <p className="mt-2 text-lg text-slate-300">{info?.flag} {s.city}, {s.country}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <SaveButton id={`stadium:${s.id}`} label={s.name} className="size-12" />
              <a href={`#getting-there`} className="rounded-full border border-white/20 bg-white/5 px-6 py-3 font-semibold backdrop-blur hover:bg-white/10">Plan my trip</a>
              <a href={engineUrl(s)} className="glow-btn rounded-full px-6 py-3 font-semibold">Explore in 3D &amp; pick seats</a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-20 px-4 sm:px-6">
        <section className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <Reveal>
            <SectionHeader eyebrow="About the venue" title="The stadium" />
            {about.status === 'ok' ? (
              <p className="leading-relaxed text-slate-300">
                {about.data.extract}{' '}
                <a href={about.data.url} target="_blank" rel="noreferrer" className="text-volt hover:underline">Read more on Wikipedia</a>
              </p>
            ) : about.status === 'loading' ? (
              <Skeleton className="h-24" />
            ) : null}
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {s.features.map((f) => (
                <li key={f} className="glass rounded-xl px-4 py-3 text-sm">✦ {f}</li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1}>
            <dl className="glass grid grid-cols-2 gap-px overflow-hidden rounded-2xl text-sm">
              {[
                ['Capacity', s.capacity ? s.capacity.toLocaleString() : '—'],
                ['Opened', s.opened ?? '—'],
                ['City', s.city],
                ['Country', s.country],
                ['Coordinates', `${s.lat.toFixed(4)}, ${s.lng.toFixed(4)}`],
                ['Continent', s.continent],
              ].map(([k, v]) => (
                <div key={k} className="bg-night/40 p-4">
                  <dt className="text-xs text-slate-500">{k}</dt>
                  <dd className="mt-0.5">{v}</dd>
                </div>
              ))}
              <div className="col-span-2 bg-night/40 p-4">
                <dt className="text-xs text-slate-500">Address</dt>
                <dd className="mt-0.5">{s.address}</dd>
              </div>
            </dl>
            <div className="glass mt-4 rounded-2xl p-4 text-sm">
              <p className="font-semibold">🏟️ 3D seat view</p>
              <p className="mt-1 text-slate-400">
                {hasOwnModel(s)
                  ? 'Modelled seat by seat: open any seat to see its view of the pitch, compare prices and hold it while you check out.'
                  : `Opens our ${sportById(s.sports[0])?.name.toLowerCase()} venue model: the real seat plan for ${s.name} is coming. Seat views, VIP boxes and the demo checkout all work.`}
              </p>
              <a href={engineUrl(s)} className="mt-3 inline-block text-volt hover:underline">Open the 3D view →</a>
            </div>
          </Reveal>
        </section>

        <section>
          <SectionHeader eyebrow="Matches" title="Fixtures and results" />
          <Fixtures s={s} />
        </section>

        <section>
          <SectionHeader eyebrow="Match-day planner" title="Before you go" />
          <VisitorInfo s={s} />
        </section>

        <section id="getting-there" className="scroll-mt-20">
          <SectionHeader eyebrow="Getting there" title="Route from your town" />
          <RoutePlanner s={s} />
        </section>

        {dishes.length > 0 && (
          <section>
            <SectionHeader eyebrow="Eat like a local" title={`Food in ${s.city}`} action={<Link to="/food" className="text-sm text-volt hover:underline">World food guide →</Link>} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {dishes.map((d) => <DishCard key={d.id} d={d} />)}
            </div>
            <p className="mt-3 text-xs text-slate-500">Typical local and stadium food. In-seat ordering from the venue's vendors is available in the 3D view after booking (demo).</p>
          </section>
        )}

        {players.length > 0 && (
          <section>
            <SectionHeader eyebrow="Legends of this ground" title="Players" />
            <div className="flex flex-wrap gap-3">
              {players.map((p) => (
                <Link key={p.id} to={`/players/${p.id}`} className="glass flex items-center gap-3 rounded-full py-1.5 pr-5 pl-1.5 hover:bg-white/10">
                  <WikiImage title={p.wiki} width={120} alt="" credit={false} className="size-10 rounded-full" imgClassName="object-top" />
                  <span className="text-sm">{p.flag} {p.name}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
