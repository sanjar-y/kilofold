import { useEffect, useState } from 'react';
import { takeHandoff } from './fileBus.js';
import { messageOf } from './image.js';
import { applySeo } from './seo.js';

/** Sets <title>, description, canonical, Open Graph and JSON-LD on client-side navigation. */
export function useSeo(meta) {
  const key = JSON.stringify(meta);
  useEffect(() => { applySeo(JSON.parse(key)); }, [key]);
}

/** File list state. Picks up files handed over from the previous tool (or the homepage dropzone). */
export function useFiles(isAccepted) {
  const [initial] = useState(() => {
    const b = takeHandoff();
    return { files: b.files.filter(isAccepted), preset: b.preset };
  });
  const [files, setFiles] = useState(initial.files);
  return {
    files,
    setFiles,
    preset: initial.preset,
    add: (incoming) => setFiles((prev) => [...prev, ...incoming]),
    clear: () => setFiles([]),
  };
}

const IDLE = { results: [], errors: [], done: 0, busy: false };

/**
 * Runs `processOne` for every file (debounced) whenever files or the given settings change.
 * Results appear one by one as each file finishes; failures are collected per file.
 */
export function useBatch(files, processOne, deps = [], delay = 250) {
  const [state, setState] = useState(IDLE);

  useEffect(() => {
    if (!files.length) {
      setState(IDLE);
      return undefined;
    }
    let cancelled = false;
    setState({ ...IDLE, busy: true });
    const timer = setTimeout(async () => {
      for (const file of files) {
        let result = null;
        let failure = null;
        try {
          result = await processOne(file);
        } catch (e) {
          console.error(e);
          failure = `${file.name}: ${messageOf(e)}`;
        }
        if (cancelled) return;
        setState((s) => ({
          results: result ? [...s.results, result] : s.results,
          errors: failure ? [...s.errors, failure] : s.errors,
          done: s.done + 1,
          busy: true,
        }));
      }
      if (!cancelled) setState((s) => ({ ...s, busy: false }));
    }, delay);
    return () => { cancelled = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [files, ...deps]);

  return { ...state, total: files.length };
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}
