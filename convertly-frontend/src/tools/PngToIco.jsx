import { useEffect, useState } from 'react';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { Panel, Status, buttonClass } from '../components/ui.jsx';
import { useBatch, useFiles } from '../lib/hooks.js';
import { usePersistedState } from '../lib/storage.js';
import { loadBitmap, renderBlob } from '../lib/image.js';
import { buildIco } from '../lib/ico.js';
import { baseName } from '../lib/utils.js';

const isPng = (f) => f.type === 'image/png' || /\.png$/i.test(f.name);
const SIZES = [16, 32, 48, 64, 128, 256];
const DEFAULT_SIZES = [16, 32, 48];

function PreviewStrip({ previews }) {
  const [urls, setUrls] = useState([]);
  useEffect(() => {
    const created = previews.map((p) => ({ size: p.size, url: URL.createObjectURL(p.blob) }));
    setUrls(created);
    return () => created.forEach((u) => URL.revokeObjectURL(u.url));
  }, [previews]);
  return (
    <ul className="mt-4 flex flex-wrap items-end gap-4 rounded-xl bg-slate-50 p-4" aria-label="Icon size previews">
      {urls.map(({ size, url }) => (
        <li key={size} className="text-center text-xs text-slate-600">
          <img src={url} alt={`${size} by ${size} pixel icon`} width={size} height={size} className="mx-auto mb-1 bg-[conic-gradient(#e2e8f0_25%,#fff_0_50%,#e2e8f0_0_75%,#fff_0)] bg-[length:8px_8px]" />
          {size}px
        </li>
      ))}
    </ul>
  );
}

export default function PngToIco({ tool }) {
  const { files, add, clear } = useFiles(isPng);
  const [sizes, setSizes] = usePersistedState('ico.sizes', DEFAULT_SIZES);
  const [notSquare, setNotSquare] = useState(false);

  const toggle = (s) => setSizes((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s].sort((a, b) => a - b)));

  const processOne = async (f) => {
    const bitmap = await loadBitmap(f);
    const square = bitmap.width === bitmap.height;
    bitmap.close?.();
    setNotSquare((prev) => prev || !square);
    const previews = [];
    for (const size of sizes) {
      const blob = await renderBlob(f, { mime: 'image/png', size: () => ({ width: size, height: size, cover: true }) });
      previews.push({ size, blob });
    }
    const entries = await Promise.all(previews.map(async ({ size, blob }) => ({ size, png: new Uint8Array(await blob.arrayBuffer()) })));
    const ico = new Blob([buildIco(entries)], { type: 'image/x-icon' });
    return { name: `${baseName(f.name)}.ico`, blob: ico, note: `${sizes.join(', ')} px${square ? '' : ' (cropped to square)'}`, previews };
  };

  const { results, busy, errors, done, total } = useBatch(sizes.length ? files : [], processOne, [sizes.join(',')]);

  return (
    <div>
      <Dropzone onFiles={add} accept={isPng} acceptAttr="image/png,.png" title="Drop a PNG to make an ICO" hint="Use a square image, 256 × 256 px or larger, for the best result" />

      {files.length > 0 && (
        <Panel>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-slate-700">Icon sizes included</legend>
            <div className="mt-2 flex flex-wrap gap-3">
              {SIZES.map((s) => (
                <label key={s} className="flex items-center gap-1.5 text-sm text-slate-700">
                  <input type="checkbox" checked={sizes.includes(s)} onChange={() => toggle(s)} className="h-4 w-4 accent-indigo-600" />
                  {s} × {s}
                </label>
              ))}
            </div>
            {!sizes.length && <p className="mt-2 text-sm text-amber-800">Select at least one size.</p>}
          </fieldset>
          <button onClick={clear} className={`${buttonClass.link} text-left`}>Clear {files.length} file(s)</button>
          {notSquare && <p className="text-sm text-amber-800 sm:col-span-2">One image is not square, so it was cropped to a centred square.</p>}
        </Panel>
      )}

      <Status busy={busy} label="Building icon" done={done} total={total} errors={errors} />
      {results[0]?.previews && <PreviewStrip previews={results[0].previews} />}
      <ResultList results={results} slug={tool.slug} zipName="icons.zip" />
    </div>
  );
}
