import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import ToolPage from './pages/ToolPage.jsx';
import { About, Contact, NotFound, Privacy } from './pages/StaticPages.jsx';
import { BRAND } from './brand.js';
import { adsConfig, openConsentSettings } from './lib/ads.js';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

export default function App() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white" aria-hidden="true">⇄</span>
            {BRAND}
          </Link>
          <nav aria-label="Main" className="flex gap-5 text-sm font-medium text-slate-700">
            <Link to="/" className="hover:text-indigo-600">All tools</Link>
            <Link to="/about" className="hover:text-indigo-600">About</Link>
            <Link to="/contact" className="hover:text-indigo-600">Contact</Link>
          </nav>
        </div>
      </header>

      <main id="main" className="flex-1" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy-policy" element={<Privacy />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/:slug" element={<ToolPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm text-slate-600 sm:flex-row">
          <p>© {new Date().getFullYear()} {BRAND}. Your files never leave your device.</p>
          <nav aria-label="Footer" className="flex gap-5">
            <Link to="/about" className="hover:text-indigo-600">About</Link>
            <Link to="/privacy-policy" className="hover:text-indigo-600">Privacy Policy</Link>
            <Link to="/contact" className="hover:text-indigo-600">Contact</Link>
            {adsConfig().client && <button onClick={openConsentSettings} className="hover:text-indigo-600">Privacy settings</button>}
          </nav>
        </div>
      </footer>
    </div>
  );
}
