import { useEffect, useState } from 'react';

// useState that remembers its value in localStorage (last-used sliders, formats, ...).
export function usePersistedState(key, initial) {
  const k = 'kilofold:' + key;
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(k);
      return raw === null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(k, JSON.stringify(value)); } catch { /* private mode / quota */ }
  }, [k, value]);
  return [value, setValue];
}
