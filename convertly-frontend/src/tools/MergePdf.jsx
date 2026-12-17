import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { useFiles } from '../lib/hooks.js';
import { formatBytes } from '../lib/utils.js';

const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

export default function MergePdf({ tool }) {
  const { files, setFiles, add, clear } = useFiles(isPdf);
  const [result, setResult] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setResult([]); }, [files]); // any change invalidates the previous merge

  const move = (i, d) => setFiles((fs) => {
    const j = i + d;
    if (j < 0 || j >= fs.length) return fs;
    const copy = [...fs];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });
  const remove = (i) => setFiles((fs) => fs.filter((_, k) => k !== i));

  const merge = async () => {
    setBusy(true);
    setError('');
    try {
      const out = await PDFDocument.create();
      for (const f of files) {
        const src = await PDFDocument.load(await f.arrayBuffer());
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      const bytes = await out.save();
      setResult([{ name: 'merged.pdf', blob: new Blob([bytes], { type: 'application/pdf' }), note: `${out.getPageCount()} pages` }]);
    } catch (e) {
      console.error(e);
      setError('Could not merge these files. One of them may be corrupted or password-protected.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Dropzone onFiles={add} accept={isPdf} acceptAttr="application/pdf,.pdf" title="Drop PDF files here" hint="Add two or more PDFs • click to browse • Ctrl+V to paste" />

      {files.length > 0 && (
        <ol className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200">
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 p-3">
              <span className="w-6 text-center text-sm font-semibold text-slate-400">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name} <span className="font-normal text-slate-500">({formatBytes(f.size)})</span></span>
              <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${f.name} up`} className="rounded border px-2 py-1 text-sm disabled:opacity-30">↑</button>
              <button onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label={`Move ${f.name} down`} className="rounded border px-2 py-1 text-sm disabled:opacity-30">↓</button>
              <button onClick={() => remove(i)} aria-label={`Remove ${f.name}`} className="rounded border border-red-200 px-2 py-1 text-sm text-red-600">✕</button>
            </li>
          ))}
        </ol>
      )}

      {files.length > 0 && (
        <div className="mt-4 flex items-center gap-4">
          <button onClick={merge} disabled={files.length < 2 || busy}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">
            {busy ? 'Merging…' : 'Merge PDFs'}
          </button>
          <button onClick={clear} className="text-sm text-slate-500 underline hover:text-slate-800">Clear all</button>
          {files.length < 2 && <span className="text-sm text-slate-500">Add at least two files.</span>}
        </div>
      )}
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <ResultList results={result} slug={tool.slug} />
    </div>
  );
}
