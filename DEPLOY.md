# Deployment guide

Target: one small VPS (1 vCPU, 1 GB RAM is enough) running Docker, with Caddy in front for HTTPS. Nothing is stored: user files never reach the server, so there is no database and nothing to back up except your `.env` file.

> Status: the Dockerfile, compose file, Caddyfile and CI file were written but **not executed** (the authoring environment had no Docker and no access to Maven Central). Run steps 1 to 5 on a throwaway VPS once and fix anything that differs before you rely on them.

## 1. Prepare the server
1. Create an Ubuntu 22.04/24.04 VPS and a non-root sudo user. Enable the firewall: `ufw allow OpenSSH && ufw allow 80,443/tcp && ufw allow 443/udp && ufw enable` (UDP 443 is for HTTP/3).
2. Install Docker Engine and the compose plugin: <https://docs.docker.com/engine/install/ubuntu/>.

## 2. DNS
Create an `A` record (and `AAAA` if you have IPv6) for `example.com` pointing to the VPS. Add a `CNAME` for `www` to the same name. Wait until `dig +short example.com` returns the server IP before starting Caddy, otherwise certificate issuance fails.

## 3. Configure
```bash
git clone <your repo> convertly && cd convertly      # or copy the folder
cp .env.example .env
```
Edit `.env`:

| Variable | Meaning |
|---|---|
| `SITE_ADDRESS` | Your domain, e.g. `example.com`. Caddy then obtains a Let's Encrypt certificate automatically. Leave `:80` for plain-HTTP local testing. |
| `APP_BASE_URL` | Public origin with scheme, e.g. `https://example.com`. Used for canonical URLs, the sitemap, robots.txt and Open Graph tags. |
| `VITE_CONTACT_EMAIL` | Address shown on About, Privacy and Contact. Baked in at image build time. |
| `ADSENSE_CLIENT`, `ADSENSE_SLOT_BANNER`, `ADSENSE_SLOT_SIDEBAR` | AdSense publisher id (`ca-pub-...`) and the two ad unit ids. Leave empty and no ads or Google scripts load. |
| `ADS_TXT` | Lines for `/ads.txt`, separated by `\|`. |
| `CONTACT_MAIL_TO`, `CONTACT_MAIL_FROM`, `SPRING_MAIL_*` | Contact-form delivery by SMTP. Without `SPRING_MAIL_HOST` messages are only written to the log. |
| `IMAGE` | Image to run. Set by CI on deploy; `convertly:local` builds on the server. |

Because `VITE_CONTACT_EMAIL` is compiled into the frontend, changing it needs an image rebuild. Everything else is read at start-up.

## 4. Start
```bash
docker compose up -d --build        # first run builds the image on the server (about 3 to 5 minutes)
docker compose ps
curl -I https://example.com/        # 200, with Content-Security-Policy and Strict-Transport-Security headers
```
Local test without a domain: `cp .env.example .env && docker compose up --build`, then open <http://localhost>.

## 5. Verify
```bash
curl -s https://example.com/merge-pdf | head -40      # unique <title>, description, canonical, <h1>, JSON-LD
curl -s https://example.com/sitemap.xml | grep -c "<loc>"   # 17
curl -s https://example.com/robots.txt
curl -s https://example.com/ads.txt                    # 404 until ADS_TXT is set
curl -s https://example.com/actuator/health            # {"status":"UP"}
curl -s -o /dev/null -w "%{http_code}\n" https://example.com/nope   # 404
```

## Caching rules
| Path | Rule | Where it is set |
|---|---|---|
| `/assets/*` | `public, max-age=31536000, immutable` (hashed file names) | Spring `WebConfig` |
| `/sw.js`, `/manifest.json`, HTML pages | `no-cache` (always revalidate) | Spring `WebConfig` and Caddyfile |
| `/sitemap.xml`, `/robots.txt`, `/ads.txt` | default (short) | Spring |

The service worker is network-first for pages, so a new deploy is visible on the next visit. If you put Cloudflare or another CDN in front, create a rule that **bypasses the cache for `/sw.js`, `/manifest.json` and HTML**, and let it cache `/assets/*` for a long time. Do not enable "Rocket Loader", HTML minification that rewrites scripts, or automatic script injection: they can break the CSP and the ads.

## Cloudflare option
1. Add the domain to Cloudflare and point the `A` record at the VPS with the proxy (orange cloud) on.
2. SSL/TLS mode **Full (strict)**. Caddy keeps its own certificate; if issuance fails behind the proxy, switch the record to "DNS only" for the first start, or use the DNS challenge.
3. Add the cache rules above, enable Brotli and HTTP/3 in the Speed settings, and turn on "Always use HTTPS".
4. Behind Cloudflare, the client address arrives in `CF-Connecting-IP`. The contact-form rate limiter reads `X-Forwarded-For`; Caddy passes it on, so each visitor is still limited separately only if you configure Caddy `trusted_proxies` for Cloudflare's ranges. Without that, all visitors share one limit bucket. Skip the Cloudflare proxy until you have set this up.

## Updating
Manual: `git pull && docker compose up -d --build`. Through GitLab: push to the default branch, then run the manual **deploy** job (variables are listed at the top of that job in `.gitlab-ci.yml`).

## Logging and monitoring
- Logs: `docker compose logs -f app caddy`. Docker's default `json-file` driver grows without limit; set `"log-driver": "local"` (or `max-size`/`max-file`) in `/etc/docker/daemon.json`.
- Uptime: point an external monitor (UptimeRobot, Better Stack, Healthchecks) at `https://example.com/actuator/health` with a keyword check for `UP`, alerting by e-mail or push.
- The container has its own `HEALTHCHECK`; `docker compose ps` shows `healthy` or `unhealthy`.

## Security notes
- The CSP in `security/csp.txt` includes `'unsafe-eval'` because the HEIC decoder (heic2any) needs it. AdSense additions are appended automatically only when `ADSENSE_CLIENT` is set.
- The app container runs as a non-root user with a read-only filesystem. Actuator exposes only `/actuator/health`.
- No secrets belong in the repository: use `.env` on the server and masked CI variables.

## Backups
There is no database. Keep a copy of `.env`; the Caddy volume `caddy_data` holds certificates but they are reissued automatically if lost.
