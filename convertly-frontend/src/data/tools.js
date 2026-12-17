// Single source of truth shared with Spring Boot (SEO meta tags, sitemap).
import data from '../../../convertly-backend/src/main/resources/tools.json';

export const HOME = data.home;
export const COMMON_FAQ = data.commonFaq;
// Tools shown as cards on the home page. Pages marked hidden (search landing pages for specific conversions) are still routed, linked and in the sitemap.
const ALL_TOOLS = data.tools;
export const TOOLS = ALL_TOOLS.filter((t) => !t.hidden);
export const LANDING_PAGES = ALL_TOOLS.filter((t) => t.hidden);
export const CATEGORIES = ['All', 'Compress', 'Images', 'PDF', 'Utilities'];
export const toolBySlug = (slug) => ALL_TOOLS.find((t) => t.slug === slug);

/** Detects what a file is, from MIME type with a file-extension fallback (HEIC often has no MIME type). */
export function kindOf(f) {
  const n = f.name.toLowerCase();
  const t = f.type || '';
  if (/\.(heic|heif)$/.test(n) || /hei[cf]/.test(t)) return 'heic';
  if (t === 'image/webp' || n.endsWith('.webp')) return 'webp';
  if (t === 'image/png' || n.endsWith('.png')) return 'png';
  if (t === 'image/jpeg' || /\.jpe?g$/.test(n)) return 'jpg';
  if (t === 'application/pdf' || n.endsWith('.pdf')) return 'pdf';
  return 'other';
}

// [label, slug, preset]
const A = {
  compress: ['Compress Image', 'compress-image'],
  kb: ['Compress to Exact KB', 'compress-image-to-kb'],
  resize: ['Resize Image', 'resize-image'],
  toJpg: ['Convert to JPG', 'webp-to-jpg'],
  toPng: ['Convert to PNG', 'webp-to-jpg', { format: 'png' }],
  toWebp: ['Convert to WebP', 'jpg-to-webp'],
  heicJpg: ['Convert to JPG', 'heic-to-jpg'],
  heicPng: ['Convert to PNG', 'heic-to-jpg', { format: 'png' }],
  ico: ['PNG to ICO', 'png-to-ico'],
  pdf: ['Convert to PDF', 'images-to-pdf'],
  merge: ['Merge PDF', 'merge-pdf'],
  split: ['Split PDF', 'split-pdf'],
  toImg: ['PDF to JPG', 'pdf-to-jpg'],
  zip: ['Add to ZIP', 'zip-files'],
};

const BY_KIND = {
  jpg: [A.compress, A.kb, A.toWebp, A.resize, A.pdf],
  png: [A.compress, A.kb, A.toWebp, A.ico, A.resize, A.pdf],
  webp: [A.toJpg, A.toPng, A.compress, A.kb, A.resize],
  heic: [A.heicJpg, A.heicPng],
  pdf: [A.merge, A.split, A.toImg],
  other: [A.zip],
};

/** One-click actions for a set of files (union across detected kinds), minus the current tool. */
export function actionsFor(files, excludeSlug = null) {
  const seen = new Set();
  const out = [];
  for (const kind of new Set(files.map(kindOf))) {
    for (const [label, slug, preset] of BY_KIND[kind]) {
      const key = label + slug;
      if (slug === excludeSlug || seen.has(key)) continue;
      seen.add(key);
      out.push({ label, slug, preset });
    }
  }
  return out;
}
