import { AnimatePresence, motion } from 'framer-motion';
import { Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { ErrorBoundary, PageError } from './components/ErrorBoundary';
import { lazyPage } from './lib/lazyPage';
import { Spinner } from './components/ui';
import { HomePage } from './pages/HomePage';

const ExplorePage = lazyPage(() => import('./pages/ExplorePage'));
const StadiumsPage = lazyPage(() => import('./pages/StadiumsPage'));
const StadiumPage = lazyPage(() => import('./pages/StadiumPage'));
const MatchesPage = lazyPage(() => import('./pages/MatchesPage'));
const MatchPage = lazyPage(() => import('./pages/MatchPage'));
const PlayersPage = lazyPage(() => import('./pages/PlayersPage'));
const PlayerPage = lazyPage(() => import('./pages/PlayerPage'));
const FoodPage = lazyPage(() => import('./pages/FoodPage'));
const SavedPage = lazyPage(() => import('./pages/SavedPage'));
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage'));

export function App() {
  const location = useLocation();
  // Braces matter: newer browsers return a Promise from scrollTo, and React treats a returned value as a cleanup function.
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);
  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar />
      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <ErrorBoundary key={location.pathname} fallback={(error, retry) => <PageError error={error} retry={retry} />}>
            <Suspense fallback={<div className="grid min-h-[60vh] place-items-center"><Spinner label="Loading" /></div>}>
              <Routes location={location}>
                <Route path="/" element={<HomePage />} />
                <Route path="/explore" element={<ExplorePage />} />
                <Route path="/stadiums" element={<StadiumsPage />} />
                <Route path="/stadiums/:id" element={<StadiumPage />} />
                <Route path="/matches" element={<MatchesPage />} />
                <Route path="/matches/:id" element={<MatchPage />} />
                <Route path="/players" element={<PlayersPage />} />
                <Route path="/players/:id" element={<PlayerPage />} />
                <Route path="/food" element={<FoodPage />} />
                <Route path="/saved" element={<SavedPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            </ErrorBoundary>
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
