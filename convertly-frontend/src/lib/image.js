export const FORMATS = {
  jpg: { key: 'jpg', label: 'JPG', mime: 'image/jpeg', ext: 'jpg' },
  png: { key: 'png', label: 'PNG', mime: 'image/png', ext: 'png' },
  webp: { key: 'webp', label: 'WebP', mime: 'image/webp', ext: 'webp' },
};

export const EXT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

/** iOS Safari refuses canvases above ~16.7 million pixels. */
export const MAX_CANVAS_PIXELS = 16_000_000;

/** An error whose message is safe to show to the user as-is. */
export class UserError extends Error {}

export const messageOf = (e) => (e instanceof UserError ? e.message : 'This file could not be processed.');

let webpEncoding;
/** Safari silently falls back to PNG when asked for WebP, so detect real support once. */
export function canEncodeWebp() {
  if (webpEncoding === undefined) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    webpEncoding = c.toDataURL('image/webp').startsWith('data:image/webp');
  }
  return webpEncoding;
}

export async function loadBitmap(source) {
  try {
    return await createImageBitmap(source);
  } catch {
    throw new UserError('The image could not be read. It may be corrupted or in an unsupported format.');
  }
}

export function canvasToBlob(canvas, mime, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) reject(new UserError('The image is too large for this device to process. Try a smaller size.'));
      else if (blob.type !== mime) reject(new UserError(`This browser cannot create ${mime.replace('image/', '').toUpperCase()} files. Choose another format.`));
      else resolve(blob);
    }, mime, quality);
  });
}

/** Scales `{width,height}` down so the canvas stays under MAX_CANVAS_PIXELS. */
function capPixels({ width, height, ...rest }) {
  const k = Math.sqrt(MAX_CANVAS_PIXELS / (width * height));
  if (k >= 1) return { width, height, ...rest };
  return { width: Math.floor(width * k), height: Math.floor(height * k), ...rest };
}

/** Largest-side limit helper for `size` callbacks. */
export const fitLongest = (maxSide) => (w, h) => {
  const k = maxSide && Math.max(w, h) > maxSide ? maxSide / Math.max(w, h) : 1;
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
};

/**
 * Decode -> resize -> re-encode through the Canvas API.
 * `size(w, h)` returns `{ width, height, cover? }`; with `cover` the source is cropped to fill the target.
 */
export async function renderBlob(source, { mime, quality = 0.8, size = (w, h) => ({ width: w, height: h }), background = null }) {
  const bitmap = await loadBitmap(source);
  try {
    const { width, height, cover } = capPixels(size(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new UserError('This browser could not allocate an image canvas.');
    ctx.imageSmoothingQuality = 'high';
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
    }
    const crop = cover ? coverRect(bitmap, width, height) : [0, 0, bitmap.width, bitmap.height];
    ctx.drawImage(bitmap, ...crop, 0, 0, width, height);
    return await canvasToBlob(canvas, mime, quality);
  } finally {
    bitmap.close?.();
  }
}

function coverRect({ width: sw, height: sh }, tw, th) {
  const k = Math.max(tw / sw, th / sh);
  const cw = tw / k;
  const ch = th / k;
  return [(sw - cw) / 2, (sh - ch) / 2, cw, ch];
}
