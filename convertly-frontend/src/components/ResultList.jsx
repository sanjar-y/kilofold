import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatBytes, saveBlob, saveZip } from '../lib/utils.js';
import { handoff } from '../lib/fileBus.js';
import { actionsFor } from '../data/tools.js';


function useObjectUrl(blob) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    if (!blob.type.startsWith('image/')) return undefined;
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

function ResultRow({ result }) {
  const url = useObjectUrl(result.blob);
  const change = result.originalSize ? Math.round((result.blob.size / result.originalSize - 1) * 100) : null;
  return (
    <li className="flex flex-wrap items-center gap-3 p-3">
      {url
        ? <img src={url} alt="" className="h-12 w-12 rounded object-cover" width="48" height="48" />
        : <span className="flex h-12 w-12 items-center justify-center rounded bg-slate-100 text-xl" aria-hidden="true">📄</span>}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-slate-800">{result.name}</p>
        <p className="text-sm text-slate-600">
          {result.originalSize
            ? <>{formatBytes(result.originalSize)} → <strong className="text-slate-800">{formatBytes(result.blob.size)}</strong>{' '}
                <span className={change <= 0 ? 'text-emerald-700' : 'text-amber-700'}>({change > 0 ? '+' : ''}{change}%)</span></>
            : formatBytes(result.blob.size)}
          {result.note && <span className="ml-2">{result.note}</span>}
        </p>
      </div>
      <button onClick={() => saveBlob(result.blob, result.name)} aria-label={`Download ${result.name}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
        Download
      </button>
    </li>
  );
}

/**
 * results: [{ name, blob, originalSize?, note? }]
 * Shows per-file download, "Download All (.zip)" and chained next-step buttons that pass the
 * processed files straight into another tool (no re-upload).
 */
export default function ResultList({ results, slug, zipName }) {
  const navigate = useNavigate();
  if (!results.length) return null;

  const next = actionsFor(results.map((r) => ({ name: r.name, type: r.blob.type })), slug).slice(0, 4);
  const goNext = (a) => {
    handoff(results.map((r) => new File([r.blob], r.name, { type: r.blob.type })), a.preset);
    navigate('/' + a.slug);
  };

  return (
    <div className="mt-6">
      <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white" aria-label="Results">
        {results.map((r, i) => <ResultRow key={`${r.name}-${i}`} result={r} />)}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {results.length > 1 && (
          <button onClick={() => saveZip(results, zipName)} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900">
            Download All (.zip)
          </button>
        )}
        {next.length > 0 && <span className="ml-1 text-sm text-slate-600">Next:</span>}
        {next.map((a) => (
          <button key={a.label + a.slug} onClick={() => goNext(a)} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-800 hover:bg-indigo-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-indigo-600">
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
