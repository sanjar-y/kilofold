# Free static deployment (no server)

Everything the Spring Boot backend did is generated at build time: per-page SEO tags, sitemap.xml,
robots.txt, ads.txt, 404.html and security headers. The tools already run in the browser.

## Build
    cd convertly-frontend
    npm install
    cp .env.static.example .env.static     # edit SITE_ORIGIN, VITE_CONTACT_EMAIL, VITE_CONTACT_ENDPOINT
    npm run build:static                   # output: convertly-frontend/dist

## Host free on Cloudflare Pages (direct upload, no Git or CI needed)
1. Cloudflare dashboard -> Workers & Pages -> Create -> Pages -> Upload assets.
2. Drag the `dist` folder in, name the project, deploy.
3. Project -> Custom domains -> add your domain (the DNS must be on Cloudflare, or add the CNAME it shows).
4. To update: run `npm run build:static` again and upload the new `dist`.
(Netlify Drop and GitHub Pages also work; `_headers` is read by Cloudflare Pages and Netlify.)

## Contact form
Create a free form at formspree.io, put its URL in VITE_CONTACT_ENDPOINT, rebuild. The form posts straight
from the browser; the CSP in `_headers` is extended automatically.

## After AdSense approval
Fill ADSENSE_CLIENT, ADSENSE_SLOT_BANNER, ADSENSE_SLOT_SIDEBAR and ADS_TXT in .env.static, rebuild, upload again.

## Checks after deploy
- curl -s https://YOURDOMAIN/merge-pdf | head -30   (title, canonical, JSON-LD)
- /sitemap.xml lists 31 URLs, /robots.txt shows Allow: /, /nope returns a 404 page
- Offline: open two tools, go offline, reload
