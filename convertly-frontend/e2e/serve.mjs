// Stand-in for the Spring Boot jar in tests: serves the build with SPA fallback, the same CSP, gzip, and a
// minimal per-URL title/description/canonical/h1 injection read from tools.json. Not a substitute for the Java tests.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const root = fileURLToPath(new URL('../../convertly-backend/src/main/resources/', import.meta.url));
const staticDir = join(root, 'static');
const csp = (await readFile(join(root, 'security/csp.txt'), 'utf8')).trim();
const catalog = JSON.parse(await readFile(join(root, 'tools.json'), 'utf8'));
const shell = await readFile(join(staticDir, 'index.html'), 'utf8');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function page(path) {
  const slug = path.replace(/^\//, '');
  const meta = slug ? catalog.tools.find((t) => t.slug === slug) : catalog.home;
  if (!meta) return shell;
  return shell
    .replace(/<title>.*?<\/title>/s, `<title>${esc(meta.title)}</title>`)
    .replace('</head>', `<meta name="description" content="${esc(meta.description)}"><link rel="canonical" href="http://localhost${path}"></head>`)
    .replace('<div id="root"></div>', `<div id="root"><h1>${esc(meta.h1)}</h1></div>`);
}

createServer(async (req, res) => {
  if (req.url === '/robots.txt') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: http://localhost/sitemap.xml\n');
    return;
  }
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  let body;
  let type;
  const headers = { 'Content-Security-Policy': csp };
  try {
    const file = join(staticDir, path);
    if (!file.startsWith(staticDir) || path === '/' || !extname(path)) throw new Error('spa');
    body = await readFile(file);
    type = TYPES[extname(file)] || 'application/octet-stream';
    headers['Cache-Control'] = path.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
  } catch {
    body = Buffer.from(page(path));
    type = TYPES['.html'];
    headers['Cache-Control'] = 'no-cache';
  }
  headers['Content-Type'] = type;
  if (/gzip/.test(req.headers['accept-encoding'] || '') && /text|javascript|json|svg/.test(type)) {
    body = gzipSync(body);
    headers['Content-Encoding'] = 'gzip';
  }
  res.writeHead(200, headers);
  res.end(body);
}).listen(Number(process.env.PORT || 4173), () => console.log('listening'));
