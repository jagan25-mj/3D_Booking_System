import { motion } from 'framer-motion';
import { Suspense, useMemo } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { hasWebGL, lazyPage } from '../lib/lazyPage';
import { Link } from 'react-router';
import { MatchCard } from '../components/MatchCard';
import { PlayerCard } from '../components/PlayerCard';
import { StadiumCard } from '../components/StadiumCard';
import { DataStamp, EmptyState, ErrorState, Reveal, SectionHeader, Skeleton } from '../components/ui';
import { WikiImage } from '../components/WikiImage';
import { PLAYERS } from '../data/players';
import { SPORTS } from '../data/sports';
import { STADIUMS, stadiumById } from '../data/stadiums';
import { fixturesAtFeatured, matchesAround } from '../lib/matches';
import { hasLiveScores } from '../lib/sportsdb';
import { useAsync } from '../lib/useAsync';

const HeroScene = lazyPage(() => import('../components/HeroScene'));

const FLASHES = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${55 + ((i * 53) % 40)}%`,
  delay: `${(i * 0.73) % 6}s`,
}));

function Hero() {
  // Only start the 3D scene where WebGL works and the scene is shown (it is hidden below lg).
  const webgl = useMemo(() => hasWebGL() && matchMedia('(min-width: 1024px)').matches, []);
  const countries = new Set(STADIUMS.map((s) => s.country)).size;
  return (
    <section className="relative isolate flex min-h-[100svh] items-center overflow-hidden">
      <WikiImage title="Wembley Stadium" width={1920} alt="" credit={false} eager className="absolute inset-0 -z-20" imgClassName="opacity-40 scale-105" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-night via-night/85 to-night/30" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-night via-transparent to-night/60" />
      <div className="floodlight left-[8%] -z-10" />
      <div className="floodlight right-[6%] -z-10" style={{ animationDelay: '-4s' }} />
      {FLASHES.map((f, i) => (
        <span key={i} className="crowd-flash -z-10" style={{ left: f.left, top: f.top, animationDelay: f.delay }} />
      ))}
      <div className="pointer-events-none absolute inset-y-0 right-0 -z-10 hidden w-[58%] opacity-90 lg:block">
        {webgl && (
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <HeroScene />
            </Suspense>
          </ErrorBoundary>
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-night via-transparent to-transparent" />
      </div>

      <div className="mx-auto w-full max-w-7xl px-4 pt-24 pb-16 sm:px-6">
        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs uppercase tracking-[0.25em] text-slate-300">
          <span className="size-1.5 animate-pulse rounded-full bg-volt" /> {STADIUMS.length} stadiums · {countries} countries · {SPORTS.length} sports
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="max-w-3xl font-display text-5xl leading-[0.95] font-bold uppercase sm:text-7xl lg:text-8xl"
        >
          <span className="text-gradient">Step inside</span>
          <br />
          any stadium
          <br />
          on earth
        </motion.h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="mt-6 max-w-xl text-lg text-slate-300">
          Find stadiums worldwide, see the real view from your seat in 3D, then plan the whole match day: the route from your town, the weather, the food and where to stay.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="mt-8 flex flex-wrap gap-3">
          <Link to="/explore" className="glow-btn rounded-full px-7 py-3.5 font-semibold">
            Explore stadiums
          </Link>
          <a href="/stadium-3d.html" className="rounded-full border border-white/20 bg-white/5 px-7 py-3.5 font-semibold backdrop-blur hover:bg-white/10">
            Try the 3D seat view
          </a>
        </motion.div>
      </div>
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs tracking-[0.3em] text-slate-500 uppercase">Scroll</div>
    </section>
  );
}

function SportsStrip() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal>
        <SectionHeader eyebrow="Thirteen sports" title="Pick your game" />
      </Reveal>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {SPORTS.map((s, i) => (
          <Reveal key={s.id} delay={i * 0.03}>
            <Link to={`/stadiums?sport=${s.id}`} className="group relative block overflow-hidden rounded-2xl border border-white/10">
              <WikiImage title={s.wiki} width={400} alt={s.name} credit={false} className="aspect-[4/3]" imgClassName="opacity-60 transition duration-700 group-hover:scale-110 group-hover:opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-t from-night/95 to-transparent" />
              <div className="absolute bottom-3 left-3">
                <span className="text-2xl">{s.icon}</span>
                <p className="font-display text-lg uppercase tracking-wide">{s.name}</p>
                <p className="text-xs text-slate-400">{STADIUMS.filter((x) => x.sports.includes(s.id)).length} venues</p>
              </div>
              <span className="absolute inset-x-0 bottom-0 h-0.5 scale-x-0 transition group-hover:scale-x-100" style={{ background: s.color }} />
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function MatchesSection() {
  const res = useAsync(() => matchesAround(), []);
  const groups = useMemo(() => {
    if (res.status !== 'ok') return null;
    const now = Date.now();
    const all = res.data.data;
    return {
      live: all.filter((m) => m.status === 'live'),
      upcoming: all.filter((m) => m.status === 'upcoming' && (m.start?.getTime() ?? 0) > now - 3 * 3600_000).slice(0, 6),
      done: all.filter((m) => m.status === 'completed').slice(-3).reverse(),
    };
  }, [res]);
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal>
        <SectionHeader
          eyebrow="Around the world"
          title="Live and upcoming"
          action={<Link to="/matches" className="text-sm text-volt hover:underline">All matches →</Link>}
        />
      </Reveal>
      {res.status === 'loading' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => <Skeleton key={i} className="h-40" />)}
        </div>
      )}
      {res.status === 'error' && <ErrorState detail="Match data is temporarily unavailable. We never show made-up scores." onRetry={res.reload} />}
      {groups && (
        <div className="space-y-8">
          <div>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase tracking-widest text-rose-300">
              <span className="size-2 animate-pulse rounded-full bg-rose-500" /> Live now
            </h3>
            {groups.live.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{groups.live.map((m) => <MatchCard key={m.id} m={m} />)}</div>
            ) : (
              <EmptyState>
                No live matches in our feed right now.
                {!hasLiveScores && ' Real-time scores switch on when a premium sports-data key is added.'}
              </EmptyState>
            )}
          </div>
          <div>
            <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-200">Upcoming</h3>
            {groups.upcoming.length ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{groups.upcoming.map((m) => <MatchCard key={m.id} m={m} />)}</div>
            ) : (
              <EmptyState>No fixtures listed for the next 48 hours.</EmptyState>
            )}
          </div>
          {groups.done.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-400">Latest results</h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{groups.done.map((m) => <MatchCard key={m.id} m={m} />)}</div>
            </div>
          )}
          {res.status === 'ok' && <DataStamp source="TheSportsDB" href="https://www.thesportsdb.com" at={res.data.fetchedAt} />}
        </div>
      )}
    </section>
  );
}

function GlobalEvents() {
  const res = useAsync(() => fixturesAtFeatured(), []);
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal>
        <SectionHeader eyebrow="Global sports events" title="Coming up at famous venues" />
      </Reveal>
      {res.status === 'loading' && <Skeleton className="h-32" />}
      {res.status === 'error' && <ErrorState detail="Fixture data is unavailable right now." onRetry={res.reload} />}
      {res.status === 'ok' &&
        (res.data.data.length ? (
          <div className="glass divide-y divide-white/5 overflow-hidden rounded-2xl">
            {res.data.data.map(({ stadiumId, match }) => {
              const s = stadiumById(stadiumId)!;
              return (
                <Link key={match.id} to={`/matches/${match.id}`} className="flex flex-wrap items-center gap-x-6 gap-y-1 px-5 py-4 hover:bg-white/5">
                  <time className="w-36 shrink-0 text-sm text-volt">
                    {match.start?.toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </time>
                  <span className="flex-1 font-medium">{match.title}</span>
                  <span className="text-sm text-slate-400">{s.name}, {s.city}</span>
                  <span className="text-xs text-slate-500">{match.league}</span>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState>No fixtures published yet for these venues.</EmptyState>
        ))}
      {res.status === 'ok' && <div className="mt-3"><DataStamp source="TheSportsDB" href="https://www.thesportsdb.com" at={res.data.fetchedAt} /></div>}
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { icon: '🌍', title: 'Find a stadium', text: 'Search the world map by country, city, sport or size, or see what is near you.' },
    { icon: '🏟️', title: 'Step inside in 3D', text: 'Orbit the bowl, zoom into a section and open the real view from any seat.' },
    { icon: '🎟️', title: 'Pick your seats', text: 'Compare prices by zone, upgrade to a VIP box and hold seats while you check out.' },
    { icon: '🧭', title: 'Plan match day', text: 'Route from your town, transport, hotels, weather, local time and the food on offer.' },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal>
        <SectionHeader eyebrow="The signature experience" title="From your sofa to your seat" />
      </Reveal>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <Reveal key={s.title} delay={i * 0.08}>
            <div className="glass h-full rounded-2xl p-6">
              <div className="mb-4 flex items-center justify-between">
                <span className="text-3xl">{s.icon}</span>
                <span className="font-display text-4xl text-white/10">0{i + 1}</span>
              </div>
              <h3 className="font-display text-xl uppercase tracking-wide">{s.title}</h3>
              <p className="mt-2 text-sm text-slate-400">{s.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const trending = STADIUMS.filter((s) => s.featured);
  return (
    <div className="space-y-24">
      <Hero />
      <SportsStrip />
      <MatchesSection />
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHeader eyebrow="Trending stadiums" title="Iconic venues" action={<Link to="/explore" className="text-sm text-volt hover:underline">Open the world map →</Link>} />
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trending.map((s, i) => (
            <Reveal key={s.id} delay={(i % 3) * 0.08}>
              <StadiumCard s={s} />
            </Reveal>
          ))}
        </div>
      </section>
      <GlobalEvents />
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHeader eyebrow="Legends and stars" title="Popular players" action={<Link to="/players" className="text-sm text-volt hover:underline">All players →</Link>} />
        </Reveal>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {PLAYERS.slice(0, 8).map((p, i) => (
            <Reveal key={p.id} delay={(i % 4) * 0.06}>
              <PlayerCard p={p} />
            </Reveal>
          ))}
        </div>
      </section>
      <HowItWorks />
    </div>
  );
}
