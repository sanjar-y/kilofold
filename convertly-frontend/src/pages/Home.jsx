import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Dropzone from '../components/Dropzone.jsx';
import ToolCard from '../components/ToolCard.jsx';
import AdSlot from '../components/AdSlot.jsx';
import SeoContent from '../components/SeoContent.jsx';
import { actionsFor, CATEGORIES, COMMON_FAQ, HOME, LANDING_PAGES, TOOLS } from '../data/tools.js';
import { BRAND } from '../brand.js';
import { handoff } from '../lib/fileBus.js';
import { useSeo } from '../lib/hooks.js';

/** Detects the dropped/pasted file type and offers one-click actions. */
function SmartDropzone() {
  const [files, setFiles] = useState([]);
  const navigate = useNavigate();
  const actions = actionsFor(files);

  const go = (a) => {
    handoff(files, a.preset);
    navigate('/' + a.slug);
  };

  return (
    <div>
      <Dropzone onFiles={setFiles} big title="Drop, paste or click to add a file" hint="JPG • PNG • WebP • HEIC • PDF • any file for ZIP" />
      {files.length > 0 && (
        <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
          <p className="text-sm text-slate-600">
            <strong>{files.length}</strong> file{files.length > 1 ? 's' : ''} ready: {files.slice(0, 3).map((f) => f.name).join(', ')}{files.length > 3 ? '…' : ''}. What would you like to do?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {actions.map((a) => (
              <button key={a.label + a.slug} onClick={() => go(a)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  const faq = [...HOME.faq, ...COMMON_FAQ];
  useSeo({ title: HOME.title, description: HOME.description, faq });

  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('All');
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((t) =>
      (cat === 'All' || t.cats.includes(cat)) &&
      `${t.name} ${t.short} ${t.slug.replace(/-/g, ' ')}`.toLowerCase().includes(q));
  }, [query, cat]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <header className="text-center">
        <p className="inline-block rounded-full bg-emerald-50 px-4 py-1.5 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200">
          100% Free • Runs in Your Browser • Your Files Never Leave Your Device
        </p>
        <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">{HOME.h1}</h1>
        <p className="mx-auto mt-3 max-w-2xl text-lg text-slate-600">
          Compress, convert and edit images and PDFs instantly. No sign-up, no limits, no uploads.
        </p>
      </header>

      <section className="mx-auto mt-8 max-w-3xl" aria-label="Add a file">
        <SmartDropzone />
      </section>

      <section className="mt-10" aria-label="All tools">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="tablist" aria-label="Tool categories" className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button key={c} role="tab" aria-selected={cat === c} onClick={() => setCat(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${cat === c ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'}`}>
                {c}
              </button>
            ))}
          </div>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search tools…" aria-label="Search tools"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:w-64" />
        </div>

        <div className="mt-5 grid min-h-[320px] content-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((t) => <ToolCard key={t.slug} tool={t} />)}
          {list.length === 0 && <p className="text-slate-600 sm:col-span-2 lg:col-span-3">No tools match “{query}”.</p>}
        </div>
      </section>

      {LANDING_PAGES.length > 0 && (
        <section className="mt-10" aria-label="Popular conversions">
          <h2 className="text-xl font-semibold text-slate-900">Popular conversions</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {LANDING_PAGES.map((t) => (
              <li key={t.slug}>
                <Link to={'/' + t.slug} className="block rounded-full bg-white px-3 py-1.5 text-sm text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100">{t.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <AdSlot placement="banner" height={90} className="mt-10" />

      <SeoContent heading={`About ${BRAND}`} tool={HOME} faq={faq} related={[]} />
    </div>
  );
}
