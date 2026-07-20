import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'));
  } else {
    // A service worker must not cache Vite's live development modules. Remove
    // earlier development registrations so refreshes always use current CSS.
    navigator.serviceWorker.getRegistrations().then((registrations) => registrations.forEach((registration) => registration.unregister()));
    caches.keys().then((keys) => keys.filter((key) => key.startsWith('zebra-logic-')).forEach((key) => caches.delete(key)));
  }
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
