import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { loadAds } from './lib/ads.js';
import './index.css';

// NOTE: no <StrictMode> on purpose - the file hand-off between tools is consumed once on mount.
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

window.addEventListener('load', () => (window.requestIdleCallback || setTimeout)(loadAds));
