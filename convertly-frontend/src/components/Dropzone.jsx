import { useEffect, useRef, useState } from 'react';
import { formatBytes } from '../lib/utils.js';

const MAX_FILE_BYTES = 250 * 1024 * 1024;

/**
 * Drag & drop / click-to-browse / Ctrl+V paste zone.
 * `accept` is a predicate (file) => boolean, `acceptAttr` the matching <input accept="..."> string.
 */
export default function Dropzone({
  onFiles,
  accept = () => true,
  acceptAttr,
  multiple = true,
  title = 'Drop files here',
  hint = 'or click to browse, or paste with Ctrl+V',
  big = false,
}) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState('');

  const handle = (list) => {
    const all = [...list];
    if (!all.length) {
      setError('Nothing was added. Drop files rather than folders or text.');
      return;
    }
    const empty = all.filter((f) => f.size === 0);
    const huge = all.filter((f) => f.size > MAX_FILE_BYTES);
    const ok = all.filter((f) => f.size > 0 && f.size <= MAX_FILE_BYTES && accept(f));
    const wrongType = all.length - ok.length - empty.length - huge.length;
    const notes = [
      empty.length && `${empty.length} empty file(s) skipped.`,
      huge.length && `${huge.length} file(s) over ${formatBytes(MAX_FILE_BYTES)} skipped.`,
      wrongType && (ok.length ? `${wrongType} unsupported file(s) skipped.` : 'That file type is not supported here.'),
    ].filter(Boolean);
    setError(notes.join(' '));
    if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
  };

  // Global paste, so users can press Ctrl+V anywhere on the page.
  useEffect(() => {
    const onPaste = (e) => {
      const files = e.clipboardData?.files;
      if (files?.length) {
        e.preventDefault();
        handle(files);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  });

  const open = () => input.current?.click();

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
          big ? 'min-h-[220px]' : 'min-h-[140px]'
        } ${over ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-white hover:border-indigo-400 hover:bg-indigo-50/40'}`}
      >
        <span className="text-3xl" aria-hidden="true">📂</span>
        <p className="mt-2 text-lg font-semibold text-slate-800">{title}</p>
        <p className="text-sm text-slate-500">{hint}</p>
        <input
          ref={input}
          type="file"
          className="hidden"
          multiple={multiple}
          accept={acceptAttr}
          onChange={(e) => { handle(e.target.files); e.target.value = ''; }}
        />
      </div>
      <p className="mt-2 min-h-[1.25rem] text-sm text-amber-800" role="status" aria-live="polite">{error}</p>
    </div>
  );
}
