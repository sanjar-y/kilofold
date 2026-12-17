import { useState } from 'react';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { Field, Panel, Segmented, Status, buttonClass, inputClass } from '../components/ui.jsx';
import { useBatch, useFiles } from '../lib/hooks.js';
import { usePersistedState } from '../lib/storage.js';
import { EXT_BY_MIME, FORMATS, canEncodeWebp, renderBlob } from '../lib/image.js';
import { baseName } from '../lib/utils.js';

const isImage = (f) => /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
const MODES = [
  { value: 'pixels', label: 'By pixels' },
  { value: 'percent', label: 'By percentage' },
  { value: 'preset', label: 'Social presets' },
];
const PRESETS = [
  { label: 'Instagram post 1080 × 1080', w: 1080, h: 1080 },
  { label: 'Instagram story 1080 × 1920', w: 1080, h: 1920 },
  { label: 'Facebook / Open Graph 1200 × 630', w: 1200, h: 630 },
  { label: 'X (Twitter) header 1500 × 500', w: 1500, h: 500 },
  { label: 'YouTube thumbnail 1280 × 720', w: 1280, h: 720 },
  { label: 'Full HD 1920 × 1080', w: 1920, h: 1080 },
];
const positive = (v) => Math.max(0, Math.round(Number(v) || 0));

function sizer({ mode, width, height, lock, percent, preset, fit }) {
  return (w, h) => {
    if (mode === 'percent') {
      const k = percent / 100;
      return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
    }
    if (mode === 'preset') {
      const p = PRESETS[preset];
      if (fit === 'cover') return { width: p.w, height: p.h, cover: true };
      const k = Math.min(p.w / w, p.h / h);
      return { width: Math.round(w * k), height: Math.round(h * k) };
    }
    if (lock) {
      const k = width ? width / w : height / h;
      return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
    }
    return { width, height };
  };
}

export default function ResizeImage({ tool }) {
  const { files, add, clear } = useFiles(isImage);
  const [mode, setMode] = usePersistedState('rs.mode', 'pixels');
  const [width, setWidth] = useState(1200);
  const [height, setHeight] = useState(0);
  const [lock, setLock] = usePersistedState('rs.lock', true);
  const [percent, setPercent] = usePersistedState('rs.percent', 50);
  const [preset, setPreset] = usePersistedState('rs.preset', 0);
  const [fit, setFit] = usePersistedState('rs.fit', 'cover');
  const [out, setOut] = usePersistedState('rs.out', 'original');
  const [quality, setQuality] = usePersistedState('rs.quality', 90);
  const webpOk = canEncodeWebp();

  const valid = mode !== 'pixels' || (lock ? width || height : width && height);
  const outFormat = out === 'webp' && !webpOk ? 'original' : out;

  const processOne = async (f) => {
    const mime = outFormat === 'original' ? (EXT_BY_MIME[f.type] ? f.type : 'image/jpeg') : FORMATS[outFormat].mime;
    const blob = await renderBlob(f, {
      mime,
      quality: quality / 100,
      size: sizer({ mode, width: positive(width), height: positive(height), lock, percent, preset, fit }),
      background: mime === 'image/jpeg' ? '#ffffff' : null,
    });
    return { name: `${baseName(f.name)}-resized.${EXT_BY_MIME[blob.type]}`, blob, originalSize: f.size };
  };

  const { results, busy, errors, done, total } = useBatch(valid ? files : [], processOne,
    [mode, width, height, lock, percent, preset, fit, outFormat, quality]);

  return (
    <div>
      <Dropzone onFiles={add} accept={isImage} acceptAttr="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp" title="Drop images to resize" hint="JPG, PNG or WebP • click to browse • Ctrl+V to paste" />

      {files.length > 0 && (
        <Panel>
          <Segmented label="Resize" options={MODES} value={mode} onChange={setMode} className="sm:col-span-2" />

          {mode === 'pixels' && (
            <>
              <Field label="Width (px)" htmlFor="rs-w">
                <input id="rs-w" type="number" min="1" value={width || ''} onChange={(e) => setWidth(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Height (px)" htmlFor="rs-h">
                <input id="rs-h" type="number" min="1" value={height || ''} onChange={(e) => setHeight(e.target.value)} className={inputClass} />
              </Field>
              <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                <input type="checkbox" checked={lock} onChange={(e) => setLock(e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                Lock aspect ratio (width wins when both are set)
              </label>
              {!valid && <p className="text-sm text-amber-800 sm:col-span-2">{lock ? 'Enter a width or a height.' : 'Enter both width and height.'}</p>}
            </>
          )}

          {mode === 'percent' && (
            <Field label={`Scale: ${percent}%`} htmlFor="rs-p" className="sm:col-span-2">
              <input id="rs-p" type="range" min="5" max="200" step="5" value={percent} onChange={(e) => setPercent(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
            </Field>
          )}

          {mode === 'preset' && (
            <>
              <Field label="Preset" htmlFor="rs-preset">
                <select id="rs-preset" value={preset} onChange={(e) => setPreset(Number(e.target.value))} className={inputClass}>
                  {PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
                </select>
              </Field>
              <Field label="When the shape differs" htmlFor="rs-fit">
                <select id="rs-fit" value={fit} onChange={(e) => setFit(e.target.value)} className={inputClass}>
                  <option value="cover">Crop to fill the exact size</option>
                  <option value="inside">Fit inside, keep the whole image</option>
                </select>
              </Field>
            </>
          )}

          <Field label="Output format" htmlFor="rs-out">
            <select id="rs-out" value={outFormat} onChange={(e) => setOut(e.target.value)} className={inputClass}>
              <option value="original">Same as original</option>
              <option value="jpg">JPG</option>
              <option value="png">PNG</option>
              <option value="webp" disabled={!webpOk}>WebP{webpOk ? '' : ' - not supported in this browser'}</option>
            </select>
          </Field>
          {outFormat !== 'png' && (
            <Field label={`Quality: ${quality}%`} htmlFor="rs-q">
              <input id="rs-q" type="range" min="40" max="100" step="5" value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
            </Field>
          )}
          <button onClick={clear} className={`${buttonClass.link} self-end text-left`}>Clear {files.length} file(s)</button>
        </Panel>
      )}

      <Status busy={busy} label="Resizing" done={done} total={total} errors={errors} />
      <ResultList results={results} slug={tool.slug} />
    </div>
  );
}
