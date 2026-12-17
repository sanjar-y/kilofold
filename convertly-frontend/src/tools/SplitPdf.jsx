import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { Field, Panel, Segmented, Status, buttonClass, inputClass } from '../components/ui.jsx';
import { useFiles } from '../lib/hooks.js';
import { UserError, messageOf } from '../lib/image.js';
import { expandRanges, parseRanges, rangeLabel } from '../lib/ranges.js';
import { baseName } from '../lib/utils.js';

const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const MODES = [
  { value: 'ranges', label: 'Each range as its own file' },
  { value: 'combine', label: 'All ranges in one file' },
  { value: 'pages', label: 'One file per page' },
];

async function loadPdf(file) {
  try {
    return await PDFDocument.load(await file.arrayBuffer());
  } catch {
    throw new UserError('This PDF could not be read. It may be corrupted or password-protected.');
  }
}

async function extract(source, pages, name) {
  const out = await PDFDocument.create();
  const copied = await out.copyPages(source, pages.map((p) => p - 1));
  copied.forEach((p) => out.addPage(p));
  const bytes = await out.save();
  return { name, blob: new Blob([bytes], { type: 'application/pdf' }), note: `${pages.length} page${pages.length > 1 ? 's' : ''}` };
}

export default function SplitPdf({ tool }) {
  const { files, setFiles, clear } = useFiles(isPdf);
  const file = files[0];
  const [pages, setPages] = useState(0);
  const [mode, setMode] = useState('ranges');
  const [selection, setSelection] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setResults([]);
    setPages(0);
    setError('');
    if (!file) return undefined;
    let alive = true;
    loadPdf(file).then((d) => alive && setPages(d.getPageCount())).catch((e) => alive && setError(messageOf(e)));
    return () => { alive = false; };
  }, [file]);

  useEffect(() => { setResults([]); }, [mode, selection]);

  const parsed = mode === 'pages' ? { ranges: [[1, pages]] } : parseRanges(selection, pages);

  const split = async () => {
    setBusy(true);
    setError('');
    setResults([]);
    try {
      const source = await loadPdf(file);
      const stem = baseName(file.name);
      const jobs = {
        pages: () => expandRanges(parsed.ranges).map((n) => [[n], `${stem}-page-${n}.pdf`]),
        combine: () => [[expandRanges(parsed.ranges), `${stem}-selected.pdf`]],
        ranges: () => parsed.ranges.map((r) => [expandRanges([r]), `${stem}-pages-${rangeLabel(r)}.pdf`]),
      }[mode]();
      const out = [];
      for (const [list, name] of jobs) out.push(await extract(source, list, name));
      setResults(out);
    } catch (e) {
      console.error(e);
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Dropzone onFiles={(f) => setFiles(f.slice(0, 1))} accept={isPdf} acceptAttr="application/pdf,.pdf" multiple={false} title="Drop a PDF to split" hint="One PDF at a time • click to browse • Ctrl+V to paste" />

      {file && pages > 0 && (
        <>
          <Panel>
            <p className="text-sm text-slate-700 sm:col-span-2"><strong>{file.name}</strong> has {pages} page{pages > 1 ? 's' : ''}.</p>
            <Segmented label="Output" options={MODES} value={mode} onChange={setMode} className="sm:col-span-2" />
            {mode !== 'pages' && (
              <Field label="Pages to extract" htmlFor="sp-ranges" className="sm:col-span-2">
                <input id="sp-ranges" value={selection} onChange={(e) => setSelection(e.target.value)} placeholder="e.g. 1-3, 5, 8-10" aria-invalid={Boolean(selection && parsed.error)} aria-describedby="sp-err" className={inputClass} />
                <p id="sp-err" className="mt-1 min-h-[1.25rem] text-sm text-red-700">{selection ? parsed.error : ''}</p>
              </Field>
            )}
          </Panel>
          <div className="mt-4 flex items-center gap-4">
            <button onClick={split} disabled={busy || Boolean(parsed.error)} className={buttonClass.primary}>{busy ? 'Splitting…' : 'Split PDF'}</button>
            <button onClick={clear} className={buttonClass.link}>Clear</button>
          </div>
        </>
      )}

      <Status busy={busy} label="Splitting" />
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
      <ResultList results={results} slug={tool.slug} zipName={file ? `${baseName(file.name)}-split.zip` : undefined} />
    </div>
  );
}
