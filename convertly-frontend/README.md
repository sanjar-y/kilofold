# convertly-frontend

React 18 + Vite + Tailwind app. All conversions, compression and PDF operations run in the browser.

**Keep this folder next to `convertly-backend`** (same parent folder). It imports
`../convertly-backend/src/main/resources/tools.json` and builds into `../convertly-backend/src/main/resources/static`.

```
src/
├── main.jsx, App.jsx, index.css
├── data/tools.js        # tool catalogue (from tools.json), file-type detection, one-click actions
├── lib/                 # hooks.js (useSeo/useFiles/useBatch), storage.js, fileBus.js, image.js, utils.js
├── components/          # Dropzone, ToolLayout, SeoContent, AdSlot, ResultList, ToolCard, ui
├── pages/               # Home, ToolPage, StaticPages (About, Privacy, Contact)
└── tools/               # one file per tool (13 tools), index.js
public/                  # manifest.json, sw.js, icon.svg
```

## Commands (Node 18+)
```bash
npm install
npm run dev      # http://localhost:5173, proxies /api to localhost:8080
npm run build    # output goes to ../convertly-backend/src/main/resources/static
```

## Tests
```bash
npm run test:unit                              # pure-logic tests (page ranges, Wi-Fi escaping, ZIP paths, ICO)
python3 e2e/make_fixtures.py                   # once: generates JPG/PNG/WebP/HEIC/PDF/ZIP fixtures
npm run build && npm run test:e2e              # Playwright (Python) tests, all 13 tools in Chromium
```
Python requirements: `playwright pytest pillow pillow-heif reportlab pypdf opencv-python-headless numpy`, plus `python3 -m playwright install chromium`.
`E2E_BROWSER=webkit` runs the suite in WebKit where it is installed.

## Tools
All 13 are implemented; each lives in `src/tools/` and is registered in `src/tools/index.js`. Page copy for every tool is in
`../convertly-backend/src/main/resources/tools.json`. Build-time variable: `VITE_CONTACT_EMAIL`.
