export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let i = -1;
  let n = bytes;
  do { n /= 1024; i++; } while (n >= 1024 && i < units.length - 1);
  return `${n.toFixed(n < 10 ? 2 : 1)} ${units[i]}`;
}

export const baseName = (name) => name.replace(/\.[^.]+$/, '');

export function saveBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

/** Returns a name not yet in `used` ("a.jpg" -> "a (1).jpg") and records it. */
export function uniqueName(name, used) {
  let candidate = name;
  for (let n = 1; used.has(candidate); n++) candidate = name.replace(/(\.[^.]*)?$/, ` (${n})$1`);
  used.add(candidate);
  return candidate;
}

export async function buildZip(items, { level = 6, onProgress } = {}) {
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const used = new Set();
  items.forEach((item) => zip.file(uniqueName(item.name, used), item.blob));
  return zip.generateAsync(
    { type: 'blob', compression: level ? 'DEFLATE' : 'STORE', compressionOptions: { level: level || 1 } },
    onProgress && ((m) => onProgress(m.percent))
  );
}

export async function saveZip(items, zipName = 'kilofold-files.zip') {
  saveBlob(await buildZip(items), zipName);
}

export const isZipName = (name) => /\.zip$/i.test(name);

/** Rejects with `message` if `promise` has not settled within `ms`. */
export function withTimeout(promise, ms, message) {
  let timer;
  const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}
