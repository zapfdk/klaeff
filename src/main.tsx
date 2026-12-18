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
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;

    // A new worker took over: reload once to show the new version.
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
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
          void registration.update().catch(() => {
            // Offline or the server is unreachable. Keep the current version.
          });
        };

        // Check for a new deploy when the app comes back to the foreground.
        document.addEventListener('visibilitychange', checkForUpdate);
        window.addEventListener('focus', checkForUpdate);
        window.setInterval(checkForUpdate, 15 * 60 * 1000);
      })
      .catch(() => {
        // The app still works online without the service worker.
      });
  });
}
