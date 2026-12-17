import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import { App } from './App';
import { ErrorBoundary, PageError } from './components/ErrorBoundary';
import { reloadForNewBuild } from './lib/lazyPage';
import { PrefsProvider } from './lib/prefs';
import './index.css';

// A code file from an older deploy failed to load: reload once to get the current build.
window.addEventListener('vite:preloadError', (e) => {
  if (reloadForNewBuild()) e.preventDefault();
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ErrorBoundary fallback={(error, retry) => <PageError error={error} retry={retry} />}>
        <PrefsProvider>
          <App />
        </PrefsProvider>
      </ErrorBoundary>
    </BrowserRouter>
  </StrictMode>,
);
