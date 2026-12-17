/** Returns the EXIF orientation (1-8) of a JPEG, or 1 when absent. */
export async function jpegOrientation(file) {
  const view = new DataView(await file.slice(0, 65536).arrayBuffer());
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;
  let pos = 2;
  while (pos + 4 <= view.byteLength) {
    const marker = view.getUint16(pos);
    const len = view.getUint16(pos + 2);
    if (marker === 0xffe1 && view.getUint32(pos + 4) === 0x45786966) return readTiffOrientation(view, pos + 10);
    if ((marker & 0xff00) !== 0xff00) break;
    pos += 2 + len;
  }
  return 1;
}

function readTiffOrientation(view, tiff) {
  const little = view.getUint16(tiff) === 0x4949;
  const u16 = (o) => view.getUint16(o, little);
  const entries = u16(tiff + view.getUint32(tiff + 4, little));
  const dir = tiff + view.getUint32(tiff + 4, little) + 2;
  for (let i = 0; i < entries; i++) {
    const at = dir + i * 12;
    if (at + 10 > view.byteLength) break;
    if (u16(at) === 0x0112) return u16(at + 8);
  }
  return 1;
}
