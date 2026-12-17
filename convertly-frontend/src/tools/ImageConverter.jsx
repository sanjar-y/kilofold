import { useEffect } from 'react';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { useBatch, useFiles } from '../lib/hooks.js';
import { usePersistedState } from '../lib/storage.js';
import { FORMATS, UserError, canEncodeWebp, renderBlob } from '../lib/image.js';
import { Status } from '../components/ui.jsx';
import { baseName, withTimeout } from '../lib/utils.js';

const CONFIGS = {
  'webp-to-jpg': {
    accept: (f) => f.type === 'image/webp' || /\.webp$/i.test(f.name),
    attr: 'image/webp,.webp', formats: [FORMATS.jpg, FORMATS.png], title: 'Drop WebP images here',
  },
  'jpg-to-webp': {
    accept: (f) => /^image\/(jpeg|png)$/.test(f.type) || /\.(jpe?g|png)$/i.test(f.name),
    attr: 'image/jpeg,image/png,.jpg,.jpeg,.png', formats: [FORMATS.webp], title: 'Drop JPG or PNG images here',
  },
  'png-to-jpg': {
    accept: (f) => f.type === 'image/png' || /\.png$/i.test(f.name),
    attr: 'image/png,.png', formats: [FORMATS.jpg], title: 'Drop PNG images here',
  },
  'jpg-to-png': {
    accept: (f) => f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name),
    attr: 'image/jpeg,.jpg,.jpeg', formats: [FORMATS.png], title: 'Drop JPG images here',
  },
  'png-to-webp': {
    accept: (f) => f.type === 'image/png' || /\.png$/i.test(f.name),
    attr: 'image/png,.png', formats: [FORMATS.webp], title: 'Drop PNG images here',
  },
  'heic-to-jpg': {
    accept: (f) => /hei[cf]/.test(f.type) || /\.hei[cf]$/i.test(f.name),
    attr: '.heic,.heif,image/heic,image/heif', formats: [FORMATS.jpg, FORMATS.png], title: 'Drop HEIC photos here', heic: true,
  },
};

/** One component for all image converters (WebP, JPG, PNG, HEIC), also serving the hidden landing pages. */
export default function ImageConverter({ tool }) {
  const cfg = CONFIGS[tool.base || tool.slug]; // landing pages such as /webp-to-png reuse a base tool with a preset format
  const { files, add, clear, preset } = useFiles(cfg.accept);
  const [fmtKey, setFmtKey] = usePersistedState(`conv.${tool.slug}.fmt`, tool.preset?.format || cfg.formats[0].key);
  const [quality, setQuality] = usePersistedState('conv.quality', 90);
  const fmt = cfg.formats.find((f) => f.key === fmtKey) || cfg.formats[0];

  // "Convert to PNG" buttons elsewhere hand over a preset.
  useEffect(() => {
    if (preset?.format && cfg.formats.some((f) => f.key === preset.format)) setFmtKey(preset.format);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const processOne = async (f) => {
    let blob;
    if (cfg.heic) {
      const heic2any = (await import('heic2any')).default; // large library, loaded only when needed
      try {
        const res = await withTimeout(heic2any({ blob: f, toType: fmt.mime, quality: quality / 100 }), 90000, 'timeout');
        blob = Array.isArray(res) ? res[0] : res;
      } catch {
        throw new UserError('This HEIC photo could not be decoded. It may be corrupted or use an unsupported variant.');
      }
    } else {
      blob = await renderBlob(f, {
        mime: fmt.mime,
        quality: quality / 100,
        background: fmt.mime === 'image/jpeg' ? '#ffffff' : null,
      });
    }
    return { name: `${baseName(f.name)}.${fmt.ext}`, blob, originalSize: f.size };
  };

  const { results, busy, errors, done, total } = useBatch(files, processOne, [fmt.key, quality]);

  if (fmt.key === 'webp' && !canEncodeWebp()) {
    return (
      <p className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
        This browser cannot create WebP files (Safari does not support it yet). Open this page in Chrome, Edge or Firefox to convert images to WebP.
      </p>
    );
  }

  return (
    <div>
      <Dropzone onFiles={add} accept={cfg.accept} acceptAttr={cfg.attr} title={cfg.title} />

      {files.length > 0 && (
        <div className="mt-2 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
          {cfg.formats.length > 1 && (
            <div>
              <span className="block text-sm font-medium text-slate-700">Convert to</span>
              <div className="mt-2 flex gap-2">
                {cfg.formats.map((f) => (
                  <button key={f.key} onClick={() => setFmtKey(f.key)} aria-pressed={fmt.key === f.key}
                    className={`rounded-lg border px-4 py-1.5 text-sm font-medium ${fmt.key === f.key ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white hover:border-indigo-400'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {fmt.mime !== 'image/png' && (
            <div>
              <label className="block text-sm font-medium text-slate-700" htmlFor="cq">Quality: {quality}%</label>
              <input id="cq" type="range" min="40" max="100" step="5" value={quality}
                onChange={(e) => setQuality(Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
            </div>
          )}
          <button onClick={clear} className="self-end text-left text-sm text-slate-600 underline hover:text-slate-800">Clear {files.length} file(s)</button>
        </div>
      )}

      <Status busy={busy} label="Converting" done={done} total={total} errors={errors} />
      <ResultList results={results} slug={tool.slug} />
    </div>
  );
}
