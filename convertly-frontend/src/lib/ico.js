/** Builds a .ico file from PNG-compressed entries: `[{ size, png: Uint8Array }]`. */
export function buildIco(entries) {
  const headerSize = 6 + entries.length * 16;
  const total = entries.reduce((sum, e) => sum + e.png.length, headerSize);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint16(2, 1, true); // type: icon
  view.setUint16(4, entries.length, true);
  let offset = headerSize;
  entries.forEach(({ size, png }, i) => {
    const at = 6 + i * 16;
    out[at] = size >= 256 ? 0 : size;
    out[at + 1] = size >= 256 ? 0 : size;
    view.setUint16(at + 4, 1, true); // colour planes
    view.setUint16(at + 6, 32, true); // bits per pixel
    view.setUint32(at + 8, png.length, true);
    view.setUint32(at + 12, offset, true);
    out.set(png, offset);
    offset += png.length;
  });
  return out;
}
