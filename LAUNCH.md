# Launch checklist

Tick every box in order. "Verified" items were exercised during development; everything else needs you.

## Before going public
- [ ] Domain bought, DNS pointing to the server, `APP_BASE_URL` set to the final `https://` origin.
- [ ] `VITE_CONTACT_EMAIL` set to a real mailbox that you read; image rebuilt.
- [ ] Contact form delivery works: submit the form on the live site and confirm the e-mail arrives (set `CONTACT_MAIL_TO` and `SPRING_MAIL_*`). Submit 6 times in an hour and confirm the sixth attempt shows the "try again later" message.
- [ ] Decide the brand. The product is now named "Kilofold"; the rename is done (see CHANGELOG). Replace it everywhere if you choose another name: search the repository for `Convertly` (frontend `src/brand.js`, `index.html`, `manifest.json`, `tools.json`, the Java `ToolCatalog` and `PageRenderer`, the OG image in `public/og-image.png`, icons).
- [ ] Read the Privacy Policy and About pages once and change anything that is not true for you (log retention, e-mail retention).
- [ ] `/404` and `/500` look right: open `/nope`, and temporarily stop the app to see the proxy error.
- [ ] Robots: `curl https://example.com/robots.txt` shows `Allow: /` and the sitemap line, and no page contains `noindex` except the 404 and 500 pages.

## Search engines
- [ ] Google Search Console: add the domain property, verify through DNS TXT, submit `https://example.com/sitemap.xml`.
- [ ] Bing Webmaster Tools: import the site from Search Console, submit the sitemap.
- [ ] Test structured data on three pages with <https://search.google.com/test/rich-results> (FAQ, breadcrumb) and <https://validator.schema.org>.
- [ ] Social preview: test a tool URL in <https://developers.facebook.com/tools/debug/> and the LinkedIn Post Inspector; the 1200x630 image should show.

## AdSense
- [ ] Wait until the site has been live for a few days with all pages indexable and no placeholder text.
- [ ] Apply in AdSense, add the site, and paste the verification snippet if asked. (The site loads the AdSense script itself once `ADSENSE_CLIENT` is set; set it after approval, or set it before applying if AdSense asks for the code on the page.)
- [ ] Set `ADS_TXT=google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0` (your own publisher id) and confirm `https://example.com/ads.txt` shows it.
- [ ] In AdSense, Privacy & messaging, create a **GDPR message** (Google's certified consent management platform) for EEA, UK and Switzerland and publish it. Without it the site must not serve personalised ads to those visitors.
- [ ] Create two ad units (a 90 px banner and a 600 px sidebar unit), put their ids in `ADSENSE_SLOT_BANNER` and `ADSENSE_SLOT_SIDEBAR`, redeploy.
- [ ] Consent test: open the site in a private window through a VPN exit in Germany; the consent message must appear, and "Privacy settings" in the footer must reopen it.
- [ ] Layout test with ads on: no layout shift when the ad loads, no ad overlaps a button, ads are labelled "Advertisement".
- [ ] Optional analytics: none is built in. If you add one, load it only after consent and never send file names or contents.

## Performance and devices
Development measurements (Lighthouse 12, mobile emulation, local stand-in server with gzip, **no ads, not the Spring jar**): homepage 100 / 100 / 100 / 100 (performance, accessibility, best practices, SEO), CLS 0. Tool pages measured in the last run: compress-image 94, merge-pdf 93, pdf-to-jpg 94, qr-code-generator 98 for performance, 100 for the other three categories, CLS 0. Repeat on the live site:
- [ ] PageSpeed Insights (<https://pagespeed.web.dev>) for `/`, `/compress-image` and `/merge-pdf` on mobile: all four scores 90 or more. Ads and the consent message lower the score; if it drops, check the banner slot position first.
- [ ] iPhone Safari: open each tool. Confirm that JPG to WebP shows the "Safari cannot create WebP" message, a 12-megapixel photo compresses, HEIC converts, a PDF renders.
- [ ] Android Chrome: same list, plus "Add to home screen" installs with the PNG icon.
- [ ] Offline test: visit two tools, switch to airplane mode, reload; both still open.

## After launch
- [ ] Day 1: check Search Console coverage for errors; check `docker compose logs app` for exceptions.
- [ ] Week 1: uptime monitor reports 100 percent; Search Console shows the 17 sitemap URLs as discovered.
- [ ] Monthly: update the base images (`docker compose build --pull`), run `npm audit` and review dependency updates.
