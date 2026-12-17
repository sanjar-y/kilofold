import { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { Field, Panel, Segmented, Status, buttonClass, inputClass } from '../components/ui.jsx';
import { usePersistedState } from '../lib/storage.js';
import { MAX_CANVAS_PIXELS, UserError, canvasToBlob, messageOf } from '../lib/image.js';
import { expandRanges, parseRanges } from '../lib/ranges.js';
import { useFiles } from '../lib/hooks.js';
import { baseName } from '../lib/utils.js';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const DPIS = [72, 150, 300];
const FORMATS = [{ value: 'jpg', label: 'JPG' }, { value: 'png', label: 'PNG' }];
const MIME = { jpg: 'image/jpeg', png: 'image/png' };

async function openPdf(file) {
  try {
    return await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  } catch (e) {
    throw new UserError(e?.name === 'PasswordException'
      ? 'This PDF is password-protected. Remove the password first.'
      : 'This PDF could not be read. It may be corrupted.');
  }
}

/** Scale for the requested DPI, reduced so one page never exceeds the canvas limit. */
function pageScale(page, dpi) {
  const wanted = dpi / 72;
  const base = page.getViewport({ scale: 1 });
  const capped = Math.min(wanted, Math.sqrt(MAX_CANVAS_PIXELS / (base.width * base.height)));
  return { scale: capped, reduced: capped < wanted };
}

export default function PdfToImage({ tool }) {
  const { files, setFiles, clear } = useFiles(isPdf);
  const file = files[0];
  const [pages, setPages] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [dpi, setDpi] = usePersistedState('p2i.dpi', 150);
  const [format, setFormat] = usePersistedState(tool.preset?.format ? `p2i.format.${tool.slug}` : 'p2i.format', tool.preset?.format || 'jpg');
  const [selection, setSelection] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(0);
  const [errors, setErrors] = useState([]);
  const [total, setTotal] = useState(0);
  const cancel = useRef(false);

  useEffect(() => {
    setResults([]);
    setErrors([]);
    setPages(0);
    setLoadError('');
    setSelection('');
    if (!file) return undefined;
    let alive = true;
    openPdf(file)
      .then((doc) => { if (alive) setPages(doc.numPages); return doc.destroy(); })
      .catch((e) => { if (alive) setLoadError(messageOf(e)); });
    return () => { alive = false; };
  }, [file]);

  useEffect(() => { if (!busy) setResults([]); }, [dpi, format, selection]); // eslint-disable-line react-hooks/exhaustive-deps

  const parsed = selection.trim() ? parseRanges(selection, pages) : { ranges: [[1, pages]] };

  const convert = async () => {
    if (parsed.error) return;
    const wanted = expandRanges(parsed.ranges);
    cancel.current = false;
    setBusy(true);
    setResults([]);
    setErrors([]);
    setDone(0);
    setTotal(wanted.length);
    let doc;
    try {
      doc = await openPdf(file);
      let reduced = false;
      for (const n of wanted) {
        if (cancel.current) break;
        const page = await doc.getPage(n);
        const { scale, reduced: r } = pageScale(page, dpi);
        reduced ||= r;
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        const blob = await canvasToBlob(canvas, MIME[format], 0.92);
        page.cleanup();
        setResults((prev) => [...prev, { name: `${baseName(file.name)}-page-${n}.${format}`, blob, note: `${canvas.width} × ${canvas.height} px` }]);
        setDone((d) => d + 1);
      }
      if (reduced) setErrors(['Some pages were rendered at a lower resolution because the full size is too large for this device.']);
    } catch (e) {
      console.error(e);
      setErrors([messageOf(e)]);
    } finally {
      doc?.destroy();
      setBusy(false);
    }
  };

  return (
    <div>
      <Dropzone onFiles={(f) => setFiles(f.slice(0, 1))} accept={isPdf} acceptAttr="application/pdf,.pdf" multiple={false} title="Drop a PDF to convert to images" hint="One PDF at a time • click to browse • Ctrl+V to paste" />
      {loadError && <p className="text-sm text-red-700" role="alert">{loadError}</p>}

      {file && pages > 0 && (
        <>
          <Panel>
            <p className="text-sm text-slate-700 sm:col-span-2"><strong>{file.name}</strong> has {pages} page{pages > 1 ? 's' : ''}.</p>
            <Segmented label="Resolution" options={DPIS.map((d) => ({ value: d, label: `${d} DPI` }))} value={dpi} onChange={setDpi} />
            <Segmented label="Image format" options={FORMATS} value={format} onChange={setFormat} />
            <Field label="Pages (leave empty for all)" htmlFor="p2i-pages" className="sm:col-span-2">
              <input id="p2i-pages" value={selection} onChange={(e) => setSelection(e.target.value)} placeholder="e.g. 1-3, 5" aria-invalid={Boolean(parsed.error)} aria-describedby="p2i-err" className={inputClass} />
              <p id="p2i-err" className="mt-1 min-h-[1.25rem] text-sm text-red-700">{parsed.error}</p>
            </Field>
          </Panel>
          <div className="mt-4 flex items-center gap-4">
            <button onClick={convert} disabled={busy || Boolean(parsed.error)} className={buttonClass.primary}>{busy ? 'Converting…' : 'Convert to images'}</button>
            {busy && <button onClick={() => { cancel.current = true; }} className={buttonClass.link}>Cancel</button>}
            <button onClick={clear} className={buttonClass.link}>Clear</button>
          </div>
        </>
      )}

      <Status busy={busy} label="Rendering page" done={done} total={total} errors={errors} />
      <ResultList results={results} slug={tool.slug} zipName={file ? `${baseName(file.name)}-pages.zip` : undefined} />
    </div>
  );
}
