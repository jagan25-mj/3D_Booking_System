import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { Spinner } from './components/ui';
import { HomePage } from './pages/HomePage';

const ExplorePage = lazy(() => import('./pages/ExplorePage'));
const StadiumsPage = lazy(() => import('./pages/StadiumsPage'));
const StadiumPage = lazy(() => import('./pages/StadiumPage'));
const MatchesPage = lazy(() => import('./pages/MatchesPage'));
const MatchPage = lazy(() => import('./pages/MatchPage'));
const PlayersPage = lazy(() => import('./pages/PlayersPage'));
const PlayerPage = lazy(() => import('./pages/PlayerPage'));
const FoodPage = lazy(() => import('./pages/FoodPage'));
const SavedPage = lazy(() => import('./pages/SavedPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

export function App() {
  const location = useLocation();
  useEffect(() => window.scrollTo({ top: 0 }), [location.pathname]);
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
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  );
}
