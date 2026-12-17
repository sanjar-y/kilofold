// Static build step: turns dist/index.html (the React shell) into one HTML file per page with unique
// title, description, canonical, Open Graph tags, JSON-LD and crawler-visible content, then writes
// sitemap.xml, robots.txt, ads.txt, 404.html and the _headers file. Replaces the Spring Boot backend
// for free static hosting (Cloudflare Pages, Netlify, GitHub Pages).
//
// Usage: npm run build:static   (reads .env.static; see .env.static.example)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.env.STATIC_OUT || 'dist');

function loadEnvFile(file) {
  const vars = {};
  if (!fs.existsSync(file)) return vars;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !line.trim().startsWith('#')) vars[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return vars;
}
const env = { ...loadEnvFile(path.join(root, '.env.static')), ...process.env };
let ORIGIN = (env.SITE_ORIGIN || '').replace(/\/+$/, '');
if (!ORIGIN) {
  ORIGIN = 'http://localhost:3000';
  console.warn('\n!!! SITE_ORIGIN is not set (no .env.static found). Building a LOCAL TEST version for http://localhost:3000.');
  console.warn('!!! Do NOT upload this build. Copy .env.static.example to .env.static, set SITE_ORIGIN=https://yourdomain, and rebuild.\n');
}
if (!/^https?:\/\/[^/]+$/.test(ORIGIN)) {
  console.error('SITE_ORIGIN must look like https://kilofold.xyz (no trailing slash, no path)');
  process.exit(1);
}
const ADS = { client: env.ADSENSE_CLIENT || '', banner: env.ADSENSE_SLOT_BANNER || '', sidebar: env.ADSENSE_SLOT_SIDEBAR || '' };
const BRAND = 'Kilofold';

const data = JSON.parse(fs.readFileSync(path.join(root, '../convertly-backend/src/main/resources/tools.json'), 'utf8'));

// Keep in sync with ToolCatalog.STATIC_PAGES and src/pages/StaticPages.jsx
const STATIC_PAGES = {
  about: { title: `About ${BRAND} - Free, Private File Tools`, description: `Learn how ${BRAND} converts and compresses files entirely in your browser so nothing is ever uploaded.`, h1: `About ${BRAND}`, name: 'About' },
  'privacy-policy': { title: `Privacy Policy - ${BRAND}`, description: `${BRAND} processes files locally in your browser. Read how we handle cookies, advertising and your data.`, h1: 'Privacy Policy', name: 'Privacy Policy' },
  contact: { title: `Contact ${BRAND} - Feedback & Support`, description: `Questions, bug reports or tool ideas? Get in touch with the ${BRAND} team.`, h1: 'Contact Us', name: 'Contact' },
};

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const meta = (attr, name, content) => `<meta ${attr}="${esc(name)}" content="${esc(content)}">\n`;
const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/<\//g, '<\\/').replace(/<!--/g, '<\\!--')}</script>\n`;

function jsonLd({ faq, crumbName, p, webApp, name, description }) {
  const out = [];
  if (faq?.length) {
    out.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  }
  if (crumbName) {
    out.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: BRAND, item: `${ORIGIN}/` },
      { '@type': 'ListItem', position: 2, name: crumbName, item: ORIGIN + p } ] });
  }
  if (webApp) {
    out.push({ '@context': 'https://schema.org', '@type': 'WebApplication', name, url: ORIGIN + p, description, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } });
  }
  return out;
}

const shellPath = path.join(out, 'index.html');
if (!fs.existsSync(shellPath)) { console.error(`${shellPath} not found - run "vite build --mode static" first`); process.exit(1); }
const shell = fs.readFileSync(shellPath, 'utf8');
const ROOT = '<div id="root"></div>';
if (!shell.includes(ROOT)) { console.error('index.html has no <div id="root"></div>'); process.exit(1); }

function render({ p, title, description, h1, intro, lds, indexable }) {
  const url = ORIGIN + p;
  let head = meta('name', 'description', description)
    + `<link rel="canonical" href="${esc(url)}">\n`
    + meta('property', 'og:type', 'website') + meta('property', 'og:site_name', BRAND)
    + meta('property', 'og:title', title) + meta('property', 'og:description', description)
    + meta('property', 'og:url', url) + meta('property', 'og:image', `${ORIGIN}/og-image.png`)
    + meta('property', 'og:image:width', '1200') + meta('property', 'og:image:height', '630')
    + meta('name', 'twitter:card', 'summary_large_image') + meta('name', 'twitter:title', title)
    + meta('name', 'twitter:description', description) + meta('name', 'twitter:image', `${ORIGIN}/og-image.png`);
  if (!indexable) head += meta('name', 'robots', 'noindex');
  if (ADS.client) {
    head += meta('name', 'kilofold:adsense-client', ADS.client);
    if (ADS.banner) head += meta('name', 'kilofold:adsense-slot-banner', ADS.banner);
    if (ADS.sidebar) head += meta('name', 'kilofold:adsense-slot-sidebar', ADS.sidebar);
  }
  lds.forEach((o) => { head += ld(o); });
  let html = shell.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${esc(title)}</title>`);
  html = html.replace('</head>', () => head + '</head>');
  // Plain links to every tool page so crawlers can reach all of them without running JavaScript (React replaces this on load).
  const links = `<nav aria-label="All tools"><ul>${data.tools.map((t) => `<li><a href="/${esc(t.slug)}">${esc(t.name)}</a></li>`).join('')}</ul></nav>`;
  // Visually hidden (screen-reader style, not display:none) so crawlers still read it but visitors never see an unstyled flash before React mounts.
  const hide = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
  const body = `<div id="root"><div style="${hide}"><h1>${esc(h1)}</h1><p>${esc(description)}</p>${intro ? `<p>${esc(intro)}</p>` : ''}${links}</div></div>`;
  return html.replace(ROOT, () => body);
}

const write = (rel, content) => { const f = path.join(out, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
const common = data.commonFaq || [];
const sitemap = [['/', '1.0']];

// home overwrites the plain shell
write('index.html', render({ p: '/', title: data.home.title, description: data.home.description, h1: data.home.h1, intro: data.home.intro,
  lds: jsonLd({ faq: [...(data.home.faq || []), ...common] }), indexable: true }));

for (const t of data.tools) {
  const p = `/${t.slug}`;
  write(`${t.slug}.html`, render({ p, title: t.title, description: t.description, h1: t.h1, intro: t.intro,
    lds: jsonLd({ faq: [...(t.faq || []), ...common], crumbName: t.name, p, webApp: true, name: t.name, description: t.description }), indexable: true }));
  sitemap.push([p, '0.9']);
}
for (const [slug, m] of Object.entries(STATIC_PAGES)) {
  const p = `/${slug}`;
  write(`${slug}.html`, render({ p, title: m.title, description: m.description, h1: m.h1, intro: null,
    lds: jsonLd({ faq: [], crumbName: m.name, p }), indexable: true }));
  sitemap.push([p, '0.3']);
}
write('404.html', render({ p: '/404', title: `Page not found - ${BRAND}`, description: 'The page you are looking for does not exist.', h1: 'Page not found', intro: null, lds: [], indexable: false }));

write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
  + sitemap.map(([p, pr]) => `  <url><loc>${ORIGIN}${p}</loc><priority>${pr}</priority></url>\n`).join('') + '</urlset>\n');
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
if (env.ADS_TXT && env.ADS_TXT.trim()) write('ads.txt', env.ADS_TXT.split(/\s*\|\s*/).join('\n') + '\n');

// Security + cache headers (Cloudflare Pages and Netlify both read this file)
const csp = new Map();
const merge = (d) => { const [k, ...v] = d.trim().split(/\s+/); if (!k) return; csp.set(k, new Set([...(csp.get(k) || []), ...v])); };
const secDir = path.join(root, '../convertly-backend/src/main/resources/security');
fs.readFileSync(path.join(secDir, 'csp.txt'), 'utf8').trim().split(';').forEach(merge);
if (ADS.client) fs.readFileSync(path.join(secDir, 'csp-adsense.txt'), 'utf8').split(/\r?\n/).forEach(merge);
const endpoint = env.VITE_CONTACT_ENDPOINT || '';
if (/^https:\/\//.test(endpoint)) merge(`connect-src ${new URL(endpoint).origin}`);
const cspLine = [...csp].map(([k, v]) => `${k} ${[...v].join(' ')}`).join('; ');
write('_headers', `/*
  Content-Security-Policy: ${cspLine}
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  X-Frame-Options: DENY

/assets/*
  Cache-Control: public, max-age=31536000, immutable

/sw.js
  Cache-Control: no-cache

/manifest.json
  Cache-Control: no-cache
`);
console.log(`Static site ready in ${out}: ${sitemap.length + 1} pages for ${ORIGIN}${ADS.client ? ' (AdSense enabled)' : ' (no ads)'}`);
