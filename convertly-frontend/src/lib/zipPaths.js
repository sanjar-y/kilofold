/** Rejects absolute paths, drive letters and `..` segments (zip-slip). */
export function isSafeEntryName(name) {
  const parts = name.replace(/\\/g, '/').split('/');
  return !name.startsWith('/') && !/^[a-zA-Z]:/.test(name) && !name.includes('\0') && !parts.includes('..');
}

export const leafName = (name) => name.replace(/\\/g, '/').split('/').filter(Boolean).pop() || 'file';
