import imageCompression from 'browser-image-compression';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { useBatch, useFiles } from '../lib/hooks.js';
import { usePersistedState } from '../lib/storage.js';
import { EXT_BY_MIME, UserError, canEncodeWebp, fitLongest, renderBlob } from '../lib/image.js';
import { Status } from '../components/ui.jsx';
import { baseName } from '../lib/utils.js';

const isImage = (f) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
const OUTPUTS = { original: null, webp: 'image/webp', jpeg: 'image/jpeg' };
const TARGETS = [20, 50, 100, 200, 500];

/** Serves both /compress-image (quality slider, Canvas API) and /compress-image-to-kb (browser-image-compression). */
export default function ImageCompressor({ tool }) {
  const exact = (tool.base || tool.slug) === 'compress-image-to-kb';
  const { files, add, clear } = useFiles(isImage);
  const [quality, setQuality] = usePersistedState('ic.quality', 80);
  const [maxSide, setMaxSide] = usePersistedState('ic.maxSide', 0);
  const [storedOut, setOut] = usePersistedState('ic.out', 'original');
  const webpOk = canEncodeWebp();
  const out = storedOut === 'webp' && !webpOk ? 'original' : storedOut;
  const [kb, setKb] = usePersistedState(tool.preset?.kb ? `ic.kb.${tool.slug}` : 'ic.kb', tool.preset?.kb || 100);
  const targetKb = Math.max(5, Number(kb) || 100);

  const processOne = async (f) => {
    const outMime = OUTPUTS[out];
    let blob;
    let note = '';

    if (exact) {
      // PNG is lossless: it cannot reach small targets, so default PNG inputs to JPEG here.
      const fileType = outMime || (f.type === 'image/png' ? 'image/jpeg' : f.type || 'image/jpeg');
      blob = await imageCompression(f, {
        maxSizeMB: targetKb / 1024,
        useWebWorker: true,
        maxIteration: 15,
        fileType,
      });
      if (blob.type !== fileType) throw new UserError(`This browser cannot create ${EXT_BY_MIME[fileType].toUpperCase()} files. Choose another format.`);
      note = blob.size <= targetKb * 1024 ? `✓ under ${targetKb} KB` : `⚠ could not reach ${targetKb} KB`;
      if (fileType !== f.type) note += ` (saved as ${EXT_BY_MIME[fileType].toUpperCase()})`;
      const ext = EXT_BY_MIME[blob.type] || EXT_BY_MIME[fileType];
      return { name: `${baseName(f.name)}-${targetKb}kb.${ext}`, blob, originalSize: f.size, note };
    }

    const mime = outMime || (EXT_BY_MIME[f.type] ? f.type : 'image/jpeg');
    blob = await renderBlob(f, {
      mime,
      quality: quality / 100,
      size: fitLongest(maxSide),
      background: mime === 'image/jpeg' ? '#ffffff' : null,
    });
    if (blob.size >= f.size && mime === f.type && !maxSide) {
      blob = f; // never return something bigger than the original
      note = 'Already well optimized';
    }
    return { name: `${baseName(f.name)}-compressed.${EXT_BY_MIME[blob.type] || EXT_BY_MIME[mime]}`, blob, originalSize: f.size, note };
  };

  const { results, busy, errors, done, total } = useBatch(files, processOne, [exact, quality, maxSide, out, targetKb]);

  return (
    <div>
      <Dropzone
        onFiles={add}
        accept={isImage}
        acceptAttr="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        title="Drop images here"
        hint="JPG, PNG or WebP • click to browse • Ctrl+V to paste"
      />

      {files.length > 0 && (
        <div className="mt-2 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          {exact ? (
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="kb">Target size (KB)</label>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {TARGETS.map((t) => (
                  <button key={t} onClick={() => setKb(t)} aria-pressed={targetKb === t}
                    className={`rounded-lg border px-3 py-1.5 text-sm ${targetKb === t ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white hover:border-indigo-400'}`}>
                    {t} KB
                  </button>
                ))}
                <input id="kb" type="number" min="5" value={kb} onChange={(e) => setKb(e.target.value)}
                  className="w-24 rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="q">Quality: {quality}%</label>
                <input id="q" type="range" min="10" max="100" step="5" value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="ms">Longest side</label>
                <select id="ms" value={maxSide} onChange={(e) => setMaxSide(Number(e.target.value))}
                  className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">
                  <option value={0}>Keep original size</option>
                  {[4096, 2048, 1600, 1280, 1024, 800].map((s) => <option key={s} value={s}>{s}px</option>)}
                </select>
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700" htmlFor="out">Output format</label>
            <select id="out" value={out} onChange={(e) => setOut(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">
              <option value="original">Same as original</option>
              <option value="webp" disabled={!webpOk}>WebP (smallest){webpOk ? '' : ' - not supported in this browser'}</option>
              <option value="jpeg">JPG</option>
            </select>
          </div>
          <div className="flex items-end">
            <button onClick={clear} className="text-sm text-slate-600 underline hover:text-slate-800">Clear {files.length} file(s)</button>
          </div>
          {!exact && out === 'original' && files.some((f) => f.type === 'image/png') && (
            <p className="text-xs text-slate-500 sm:col-span-2">PNG is lossless, so the quality slider barely changes it. Choose WebP or JPG for much smaller files.</p>
          )}
        </div>
      )}

      <Status busy={busy} label="Compressing" done={done} total={total} errors={errors} />
      <ResultList results={results} slug={tool.slug} />
    </div>
  );
}
