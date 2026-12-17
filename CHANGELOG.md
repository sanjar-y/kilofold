# Changelog

## What was verified, and how
| Check | Result |
|---|---|
| `npm run build` | passes |
| Unit tests (`npm run test:unit`: range parser, Wi-Fi escaping, ZIP path safety, ICO writer, contrast) | pass |
| Playwright end-to-end tests, Chromium (`python3 -m pytest e2e`): 16 tests covering all 13 tools with real JPG, PNG, WebP, HEIC and PDF fixtures (upload, settings, output type/size/dimensions, download, ZIP, chained "Next:" buttons, corrupt/empty/unsupported files, ZIP path traversal, QR codes decoded back with OpenCV) | **16 passed** |
| Lighthouse mobile against a Node stand-in server (gzip, same CSP, no ads) | home 100/100/100/100; tool pages 93 to 98 performance, 100 elsewhere; CLS 0 |
| Java: syntax check with `javac` only | no syntax errors |
| **Java compile, MockMvc tests, `mvn clean verify`** | **NOT RUN.** The authoring environment could not reach Maven Central, so no Spring dependency could be downloaded. |
| **Docker build, compose, Caddy, GitLab CI** | **NOT RUN** (no Docker; files written from documentation). |
| **WebKit/Safari** | **NOT RUN** (no WebKit in the environment). Safari handling (WebP encode detection, canvas cap) is implemented but untested. |
| Real AdSense, consent message | **NOT RUN** (needs your account and a live domain). |

## Known issues and gaps
- Run `mvn clean verify` first. The backend has never been compiled; expect to fix small compile errors. One was already found and fixed by inspection (`<n>` instead of `<name>` in `pom.xml`).
- The Spring Boot `PageController` SEO output (title, canonical, JSON-LD) is covered by MockMvc tests that have not been run. The Lighthouse SEO scores came from a stand-in server that injects only title, description, canonical and h1.
- WebP encoding on Safari is detected and disabled with a message rather than provided through a WASM encoder.
- Heavy work (compression of non-"exact KB" tools, PDF rendering, ZIP) still runs on the main thread, except `browser-image-compression` which uses a worker. The UI shows progress and results appear per file, but a very large batch can make the page briefly sluggish.
- The CSP contains `'unsafe-eval'` (needed by heic2any). Replacing heic2any with a WASM decoder would allow removing it.
- The consent banner is Google's own message (AdSense Privacy & messaging), configured in the AdSense console, not custom code. Analytics were not added.
- Caddy does not compress with Brotli out of the box (zstd and gzip only).
- Cloudflare in front of the VPS needs extra `trusted_proxies` configuration for per-visitor rate limiting (see `DEPLOY.md`).
- `README.md` files in each project describe the same layout; the brand is still "Convertly".

## Changed or added files

### convertly-backend
- `pom.xml` (fixed `<name>`, added actuator, mail, Bucket4j, `finalName`)
- `src/main/resources/application.properties` (environment-driven config, actuator health only, forwarded headers)
- `src/main/resources/tools.json` (new `sections` copy of 300 to 500+ words per tool, 4 FAQs per tool, more home and common FAQs)
- `src/main/resources/security/csp.txt`, `csp-adsense.txt` (new)
- `src/main/java/com/convertly/ConvertlyApplication.java`
- `config/WebConfig.java` (no-cache for `sw.js`/`manifest.json`, `/index.html` redirect), `config/SiteProperties.java` (new)
- `seo/ToolCatalog.java`, `seo/PageController.java`, `seo/PageRenderer.java` (new), `seo/HtmlErrorController.java` (new), `seo/SeoFilesController.java` (replaces `SitemapController.java`; adds `/ads.txt`). `BreadcrumbList` and `WebApplication` JSON-LD are produced in `PageRenderer`
- `security/SecurityHeadersFilter.java`, `security/ClientIp.java` (new)
- `api/ContactController.java` (SMTP delivery, Bucket4j rate limit, honeypot, time-trap)
- Tests (new): `seo/PageControllerTest`, `seo/SeoFilesControllerTest`, `seo/AdsTxtMissingTest`, `seo/AdsenseEnabledTest`, `api/ContactControllerTest`
- `README.md`

### convertly-frontend
- New tools: `src/tools/ResizeImage.jsx`, `PngToIco.jsx`, `ImagesToPdf.jsx`, `PdfToImage.jsx`, `SplitPdf.jsx`, `QrCodeGenerator.jsx`, `ZipTool.jsx`; removed `StubTool.jsx`; `src/tools/index.js` registers all 13 and the reserved heights.
- Changed: `ImageCompressor.jsx`, `ImageConverter.jsx` (Safari WebP detection, per-file errors, HEIC timeout), `MergePdf.jsx` (unchanged logic), `components/Dropzone.jsx` (empty, zero-byte, oversized files), `ResultList.jsx` (per-row object URLs, a11y), `ToolLayout.jsx`, `SeoContent.jsx`, `AdSlot.jsx` (real AdSense, fixed height, renders nothing without config), `pages/Home.jsx`, `ToolPage.jsx`, `StaticPages.jsx` (full About, Privacy, Contact with time-trap), `App.jsx` (skip link, `<main>`, "Privacy settings"), `main.jsx`, `index.html`.
- New libs: `lib/ranges.js`, `ico.js`, `exif.js`, `color.js`, `wifi.js`, `zipPaths.js`, `ads.js`, `seo.js`; rewritten `lib/image.js`, `lib/hooks.js` (per-file results), `lib/utils.js`; `components/ui.jsx`; `brand.js`.
- `public/sw.js` (network-first, versioned caches), `manifest.json` (PNG and maskable icons), new `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`, `favicon.ico`, `favicon-32.png`, `og-image.png`.
- `vite.config.js` (react chunk, `.mjs` worker served as `.js`, build date), `package.json` (scripts), `package-lock.json`.
- Tests: `tests/unit.mjs`, `e2e/conftest.py`, `e2e/test_tools.py`, `e2e/make_fixtures.py`, `e2e/serve.mjs`.
- `README.md`

### Repository root (new)
`Dockerfile`, `.dockerignore`, `docker-compose.yml`, `Caddyfile`, `.env.example`, `.gitignore`, `.gitlab-ci.yml`, `DEPLOY.md`, `LAUNCH.md`, `CHANGELOG.md`
