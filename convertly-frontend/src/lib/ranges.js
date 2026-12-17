/**
 * Parses page selections such as "1-3, 5, 8-10" into [[1,3],[5,5],[8,10]].
 * Returns `{ ranges }` or `{ error }` with a message that can be shown to the user.
 */
export function parseRanges(text, maxPage) {
  const tokens = text.split(',').map((t) => t.trim()).filter(Boolean);
  if (!tokens.length) return { error: 'Enter at least one page or range, for example 1-3, 5.' };
  const ranges = [];
  for (const token of tokens) {
    const m = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(token);
    if (!m) return { error: `"${token}" is not a valid page or range.` };
    const from = Number(m[1]);
    const to = m[2] === undefined ? from : Number(m[2]);
    if (from < 1 || to < 1) return { error: 'Page numbers start at 1.' };
    if (from > to) return { error: `Range ${token} is backwards. Write it as ${to}-${from}.` };
    if (to > maxPage) return { error: `Page ${to} does not exist: this PDF has ${maxPage} page${maxPage === 1 ? '' : 's'}.` };
    ranges.push([from, to]);
  }
  return { ranges };
}

export const expandRanges = (ranges) => ranges.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i));

export const rangeLabel = ([a, b]) => (a === b ? `${a}` : `${a}-${b}`);
