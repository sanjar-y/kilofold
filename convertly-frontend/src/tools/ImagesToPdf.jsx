import { useEffect, useState } from 'react';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { Field, Panel, Status, buttonClass, inputClass } from '../components/ui.jsx';
import { useFiles } from '../lib/hooks.js';
import { usePersistedState } from '../lib/storage.js';
import { UserError, canvasToBlob, loadBitmap, messageOf } from '../lib/image.js';
import { jpegOrientation } from '../lib/exif.js';
import { formatBytes } from '../lib/utils.js';

const isImage = (f) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
const PAGE_SIZES = { a4: [595.28, 841.89], letter: [612, 792] };
const MM = 72 / 25.4;

/** Raw JPEG/PNG bytes when they can be embedded as-is, otherwise a canvas-encoded JPEG/PNG. */
async function prepareImage(file) {
  const bitmap = await loadBitmap(file);
  const { width, height } = bitmap;
  const isJpeg = file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name);
  const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
  try {
    if ((isPng || (isJpeg && (await jpegOrientation(file)) === 1)) && file.type) {
      return { data: new Uint8Array(await file.arrayBuffer()), format: isPng ? 'PNG' : 'JPEG', width, height };
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(bitmap, 0, 0);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    return { data: new Uint8Array(await blob.arrayBuffer()), format: 'JPEG', width, height };
  } finally {
    bitmap.close?.();
  }
}

function pageFor(img, { size, orientation, margin }) {
  if (size === 'fit') return { w: img.width * 0.75 + margin * 2, h: img.height * 0.75 + margin * 2 };
  let [w, h] = PAGE_SIZES[size];
  const landscape = orientation === 'auto' ? img.width > img.height : orientation === 'landscape';
  if (landscape) [w, h] = [h, w];
  return { w, h };
}

export default function ImagesToPdf({ tool }) {
  const { files, setFiles, add, clear } = useFiles(isImage);
  const [size, setSize] = usePersistedState('pdf.size', 'a4');
  const [orientation, setOrientation] = usePersistedState('pdf.orientation', 'auto');
  const [marginMm, setMarginMm] = usePersistedState('pdf.margin', 10);
  const [result, setResult] = useState([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => { setResult([]); }, [files, size, orientation, marginMm]);

  const move = (i, d) => setFiles((fs) => {
    const j = i + d;
    if (j < 0 || j >= fs.length) return fs;
    const copy = [...fs];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });
  const remove = (i) => setFiles((fs) => fs.filter((_, k) => k !== i));

  const build = async () => {
    setBusy(true);
    setError('');
    setProgress(0);
    try {
      const { jsPDF } = await import('jspdf');
      const margin = size === 'fit' ? Math.min(marginMm, 10) * MM : marginMm * MM;
      const opts = { size, orientation, margin };
      let doc;
      for (const [i, file] of files.entries()) {
        const img = await prepareImage(file);
        const { w, h } = pageFor(img, opts);
        const orient = w > h ? 'l' : 'p';
        if (!doc) doc = new jsPDF({ unit: 'pt', format: [w, h], orientation: orient, compress: true });
        else doc.addPage([w, h], orient);
        const k = Math.min((w - margin * 2) / img.width, (h - margin * 2) / img.height);
        const iw = img.width * k;
        const ih = img.height * k;
        doc.addImage(img.data, img.format, (w - iw) / 2, (h - ih) / 2, iw, ih, undefined, 'FAST');
        setProgress(i + 1);
      }
      const blob = doc.output('blob');
      setResult([{ name: 'images.pdf', blob: new Blob([blob], { type: 'application/pdf' }), note: `${files.length} page${files.length > 1 ? 's' : ''}` }]);
    } catch (e) {
      console.error(e);
      setError(e instanceof UserError ? e.message : `Could not create the PDF. ${messageOf(e)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Dropzone onFiles={add} accept={isImage} acceptAttr="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" title="Drop images to turn into a PDF" hint="JPG, PNG or WebP • each image becomes one page" />

      {files.length > 0 && (
        <>
          <ol className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200" aria-label="Pages in order">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-2 p-3">
                <span className="w-6 text-center text-sm font-semibold text-slate-500">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name} <span className="font-normal text-slate-600">({formatBytes(f.size)})</span></span>
                <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move ${f.name} up`} className={buttonClass.small}>↑</button>
                <button onClick={() => move(i, 1)} disabled={i === files.length - 1} aria-label={`Move ${f.name} down`} className={buttonClass.small}>↓</button>
                <button onClick={() => remove(i)} aria-label={`Remove ${f.name}`} className="rounded border border-red-300 px-2 py-1 text-sm text-red-700 hover:bg-red-50">✕</button>
              </li>
            ))}
          </ol>

          <Panel>
            <Field label="Page size" htmlFor="pdf-size">
              <select id="pdf-size" value={size} onChange={(e) => setSize(e.target.value)} className={inputClass}>
                <option value="a4">A4</option>
                <option value="letter">US Letter</option>
                <option value="fit">Fit to image</option>
              </select>
            </Field>
            <Field label="Orientation" htmlFor="pdf-orient">
              <select id="pdf-orient" value={orientation} onChange={(e) => setOrientation(e.target.value)} disabled={size === 'fit'} className={`${inputClass} disabled:opacity-50`}>
                <option value="auto">Automatic (match each image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </Field>
            <Field label="Margin" htmlFor="pdf-margin">
              <select id="pdf-margin" value={marginMm} onChange={(e) => setMarginMm(Number(e.target.value))} className={inputClass}>
                {[0, 5, 10, 20].map((m) => <option key={m} value={m}>{m === 0 ? 'None' : `${m} mm`}</option>)}
              </select>
            </Field>
          </Panel>

          <div className="mt-4 flex items-center gap-4">
            <button onClick={build} disabled={busy} className={buttonClass.primary}>{busy ? 'Creating PDF…' : 'Create PDF'}</button>
            <button onClick={clear} className={buttonClass.link}>Clear all</button>
          </div>
        </>
      )}

      <Status busy={busy} label="Adding image" done={progress} total={files.length} />
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
      <ResultList results={result} slug={tool.slug} />
    </div>
  );
}
