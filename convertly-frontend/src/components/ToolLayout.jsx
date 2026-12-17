import { Link } from 'react-router-dom';
import AdSlot from './AdSlot.jsx';
import SeoContent from './SeoContent.jsx';
import { COMMON_FAQ, toolBySlug } from '../data/tools.js';
import { useMediaQuery, useSeo } from '../lib/hooks.js';

/** Shared page shell for every tool: H1, interactive area, AdSense-safe slots, SEO copy, related links. */
export default function ToolLayout({ tool, children }) {
  const faq = [...tool.faq, ...COMMON_FAQ];
  useSeo({ title: tool.title, description: tool.description, faq, crumb: tool.name });
  const related = tool.related.map(toolBySlug).filter(Boolean);
  const wide = useMediaQuery('(min-width: 1024px)');

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav aria-label="Breadcrumb" className="mb-3 text-sm text-slate-600">
        <Link to="/" className="underline hover:text-slate-900">All tools</Link> / {tool.name}
      </nav>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900">{tool.h1}</h1>
      <p className="mt-2 max-w-3xl text-slate-700">{tool.description}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div>
          <section aria-label={tool.name} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-6">{children}</section>
          <AdSlot placement="banner" height={90} className="mt-8" />
          <SeoContent heading={`About the ${tool.name} tool`} tool={tool} faq={faq} related={related} />
        </div>
        {wide && (
          <aside aria-label="Sidebar">
            <div className="sticky top-4"><AdSlot placement="sidebar" height={600} /></div>
          </aside>
        )}
      </div>
    </div>
  );
}
