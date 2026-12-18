import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import '@fontsource/noto-music/music.css';
import './styles.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support and updates come from a service worker that is only
// generated for production builds. The dev server stays untouched.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    let currentController = navigator.serviceWorker.controller;
    let reloading = false;

    // A new worker took over a controlled page: reload once to show the new
    // version. The first install only claims this page, so it does not reload.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      const nextController = navigator.serviceWorker.controller;
      const wasControlled = currentController !== null;
      currentController = nextController;
      if (!wasControlled || reloading) return;
      reloading = true;
      try {
        window.sessionStorage.setItem('klaeff-updated', '1');
      } catch {
        // Session storage can be unavailable.
      }
      window.location.reload();
    });

    const swUrl = new URL('sw.js', document.baseURI).href;
    const scope = new URL('./', document.baseURI).href;

    navigator.serviceWorker
      .register(swUrl, { scope, updateViaCache: 'none' })
      .then((registration) => {
        const checkForUpdate = () => {
          if (document.visibilityState !== 'visible') return;
          if (!navigator.onLine) return;
          void registration.update().catch(() => {
            // Offline or the server is unreachable. Keep the current version.
          });
        };

        // Take over at once when a new worker finishes installing.
        registration.addEventListener('updatefound', () => {
          const worker = registration.installing;
          if (!worker) return;
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' && registration.waiting) {
              registration.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        // Check now, when the app returns to the foreground, when the network
        // comes back, and every few minutes while it stays open.
        checkForUpdate();
        document.addEventListener('visibilitychange', checkForUpdate);
        window.addEventListener('focus', checkForUpdate);
        window.addEventListener('pageshow', checkForUpdate);
        window.addEventListener('online', checkForUpdate);
        window.setInterval(checkForUpdate, 5 * 60 * 1000);
      })
      .catch(() => {
        // The app still works online without the service worker.
      });
  });
}
