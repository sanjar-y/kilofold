import { Link } from 'react-router-dom';

export default function ToolCard({ tool }) {
  return (
    <Link
      to={'/' + tool.slug}
      className="group flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-2xl" aria-hidden="true">{tool.icon}</span>
      <span>
        <span className="block font-semibold text-slate-900 group-hover:text-indigo-700">{tool.name}</span>
        <span className="block text-sm text-slate-500">{tool.short}</span>
      </span>
    </Link>
  );
}
