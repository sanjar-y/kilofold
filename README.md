# Kilofold

Free online file tools that run **entirely in your browser**. Your files are never uploaded to a server.

Live site: **https://kilofold.xyz**

## Tools

- **Images:** compress, compress to an exact size in KB, resize, WebP ⇄ JPG/PNG, JPG/PNG → WebP, HEIC → JPG/PNG, PNG → ICO (favicons)
- **PDF:** merge, split, PDF → JPG/PNG, images → PDF
- **Other:** QR code generator (PNG and SVG), ZIP files

Plus focused pages for common searches, such as compress an image to 20, 50, 100 or 200 KB.

## Why browser-only?

Conversion and compression happen on your device using the browser's own APIs and a few open-source libraries. Nothing is sent anywhere, there are no accounts or watermarks, and once a page has loaded the tools keep working offline.

## How it is built

- React 18, Vite and Tailwind CSS
- A build step (`scripts/prerender.mjs`) generates one HTML file per page with its own title, description, canonical URL and structured data, plus `sitemap.xml` and `robots.txt`, so the site can be hosted as plain static files
- Hosted on Cloudflare; the contact form goes through Formspree
- Libraries: [browser-image-compression](https://github.com/Donaldcwl/browser-image-compression), [heic2any](https://github.com/alexcorvi/heic2any), [jsPDF](https://github.com/parallax/jsPDF), [pdf-lib](https://github.com/Hopding/pdf-lib), [PDF.js](https://github.com/mozilla/pdf.js), [JSZip](https://github.com/Stuk/jszip), [qrcode](https://github.com/soldair/node-qrcode)

## Run it locally

You need Node 18 or newer.

```bash
cd convertly-frontend
npm install
cp .env.static.example .env.static   # set SITE_ORIGIN=http://localhost:3000
npm run build:static
npx serve dist -l 3000
```

For hot reload while editing, run `npm run dev` and open http://localhost:5173.

Unit tests: `npm run test:unit`

The repository also contains an optional Spring Boot backend (`convertly-backend`) and Docker files that serve the same build. The static build above is what runs in production.

## Deploying as static files

`npm run build:static` writes the finished site to `convertly-frontend/dist`. Upload that folder to any static host (Cloudflare, Netlify, GitHub Pages). See `STATIC-DEPLOY.md`.

## Funding

The site is intended to be supported by ads, not by selling or analysing your files.

## License

MIT
