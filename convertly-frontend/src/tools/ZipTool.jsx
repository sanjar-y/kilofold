import { useState } from 'react';
import Dropzone from '../components/Dropzone.jsx';
import ResultList from '../components/ResultList.jsx';
import { Field, Segmented, Status, buttonClass, inputClass } from '../components/ui.jsx';
import { useFiles } from '../lib/hooks.js';
import { isSafeEntryName, leafName } from '../lib/zipPaths.js';
import { messageOf, UserError } from '../lib/image.js';
import { buildZip, formatBytes, isZipName, saveBlob } from '../lib/utils.js';

const MAX_ENTRIES = 5000;
const MODES = [{ value: 'create', label: 'Create archive' }, { value: 'extract', label: 'Extract archive' }];

function CreateZip({ tool }) {
  const { files, setFiles, add, clear } = useFiles(() => true);
  const [zipName, setZipName] = useState('archive');
  const [level, setLevel] = useState(6);
  const [result, setResult] = useState([]);
  const [busy, setBusy] = useState(false);
  const [percent, setPercent] = useState(0);
  const [error, setError] = useState('');

  const create = async () => {
    setBusy(true);
    setError('');
    setPercent(0);
    try {
      const blob = await buildZip(files.map((f) => ({ name: f.name, blob: f })), { level, onProgress: setPercent });
      const name = `${zipName.trim().replace(/\.zip$/i, '').replace(/[\\/:*?"<>|]/g, '') || 'archive'}.zip`;
      setResult([{ name, blob, note: `${files.length} file${files.length > 1 ? 's' : ''}` }]);
    } catch (e) {
      console.error(e);
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const edit = (fn) => { setResult([]); setFiles(fn); };

  return (
    <div>
      <Dropzone onFiles={(f) => { setResult([]); add(f); }} title="Drop files to put in a ZIP" hint="Any file type • click to browse • Ctrl+V to paste" />
      {files.length > 0 && (
        <>
          <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200" aria-label="Files to archive">
            {files.map((f, i) => (
              <li key={`${f.name}-${i}`} className="flex items-center gap-2 p-3">
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{f.name} <span className="font-normal text-slate-600">({formatBytes(f.size)})</span></span>
                <button onClick={() => edit((fs) => fs.filter((_, k) => k !== i))} aria-label={`Remove ${f.name}`} className="rounded border border-red-300 px-2 py-1 text-sm text-red-700 hover:bg-red-50">✕</button>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2">
            <Field label="Archive name" htmlFor="zip-name"><input id="zip-name" value={zipName} onChange={(e) => setZipName(e.target.value)} className={inputClass} /></Field>
            <Field label="Compression" htmlFor="zip-level">
              <select id="zip-level" value={level} onChange={(e) => setLevel(Number(e.target.value))} className={inputClass}>
                <option value={0}>None (fastest)</option>
                <option value={6}>Normal</option>
                <option value={9}>Maximum</option>
              </select>
            </Field>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <button onClick={create} disabled={busy} className={buttonClass.primary}>{busy ? `Zipping ${Math.round(percent)}%` : 'Create ZIP'}</button>
            <button onClick={() => { clear(); setResult([]); }} className={buttonClass.link}>Clear all</button>
          </div>
        </>
      )}
      <Status busy={busy} label="Zipping" />
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
      <ResultList results={result} slug={tool.slug} />
    </div>
  );
}

function ExtractZip() {
  const [archive, setArchive] = useState(null);
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const open = async ([file]) => {
    setBusy(true);
    setError('');
    setEntries([]);
    try {
      const { default: JSZip } = await import('jszip');
      const zip = await JSZip.loadAsync(file).catch(() => { throw new UserError('This ZIP file could not be opened. It may be corrupted or encrypted.'); });
      const all = Object.values(zip.files).filter((e) => !e.dir);
      if (all.length > MAX_ENTRIES) throw new UserError(`This archive has more than ${MAX_ENTRIES} files, which is too many to list here.`);
      setArchive(file);
      setEntries(all.map((e) => {
        const original = e.unsafeOriginalName || e.name; // JSZip sanitises e.name, so judge the raw path
        return { entry: e, label: original, safe: isSafeEntryName(original), size: e._data?.uncompressedSize };
      }));
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  };

  const download = async ({ entry }) => saveBlob(await entry.async('blob'), leafName(entry.name));
  const downloadAll = async () => {
    for (const item of entries.filter((e) => e.safe)) {
      await download(item);
      await new Promise((r) => setTimeout(r, 300));
    }
  };
  const blocked = entries.filter((e) => !e.safe).length;

  return (
    <div>
      <Dropzone onFiles={open} accept={(f) => isZipName(f.name) || f.type === 'application/zip' || f.type === 'application/x-zip-compressed'} acceptAttr=".zip,application/zip" multiple={false} title="Drop a ZIP file to open" hint="Nothing is uploaded • click to browse" />
      <Status busy={busy} label="Reading archive" />
      {error && <p className="mt-2 text-sm text-red-700" role="alert">{error}</p>}
      {archive && entries.length > 0 && (
        <div className="mt-2">
          <p className="text-sm text-slate-700"><strong>{archive.name}</strong> contains {entries.length} file{entries.length > 1 ? 's' : ''}.</p>
          {blocked > 0 && <p className="mt-1 text-sm text-amber-800" role="alert">{blocked} entr{blocked > 1 ? 'ies were' : 'y was'} blocked because the path looks unsafe (absolute or containing "..").</p>}
          <ul className="mt-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white" aria-label="Archive contents">
            {entries.map((item) => (
              <li key={item.label} className="flex items-center gap-3 p-3">
                <span className="min-w-0 flex-1 truncate text-sm font-medium" title={item.label}>{item.label}{item.size != null && <span className="ml-2 font-normal text-slate-600">{formatBytes(item.size)}</span>}</span>
                <button disabled={!item.safe} onClick={() => download(item)} aria-label={item.safe ? `Download ${leafName(item.entry.name)}` : undefined} className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-40">{item.safe ? 'Download' : 'Blocked'}</button>
              </li>
            ))}
          </ul>
          <button onClick={downloadAll} className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">Download all files</button>
          <p className="mt-2 text-xs text-slate-600">Your browser may ask for permission to download several files at once.</p>
        </div>
      )}
    </div>
  );
}

export default function ZipTool({ tool }) {
  const [mode, setMode] = useState('create');
  return (
    <div>
      <Segmented label="Mode" options={MODES} value={mode} onChange={setMode} className="mb-4" />
      {mode === 'create' ? <CreateZip tool={tool} /> : <ExtractZip />}
    </div>
  );
}
