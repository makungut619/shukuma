# Shukuma

Static one-page site (Vite + Tailwind), hosted on **Vercel** (project `shukuma`).

- Live: `https://www.shukuma.co.za` (`shukuma.co.za` redirects to www). The domain is registered at
  Absolute Hosting; its DNS points at Vercel (`A @ 76.76.21.21`, `CNAME www cname.vercel-dns.com`).
  Nameservers stay at Absolute Hosting.
- `main` deploys to Production. `dev` deploys to a Preview (noindex).

## Deploy

Push to `main`. Vercel builds with `vite build` using the project's Production environment variables:

| Variable | Production value |
|---|---|
| `VITE_SITE_URL` | `https://www.shukuma.co.za` (canonical, sitemap and share links) |
| `COMING_SOON` | `true` shows only the holding page (noindex). `false` launches the full site. |
| `VITE_YNOT_URL` | `https://www.ynothealth.co.za` (where the Pre-order buttons go) |
| `VITE_ANALYTICS_URL` | `https://analytics.izgsolutions.co.za/api/events/ingest` |
| `VITE_ANALYTICS_TOKEN`, `VITE_ANALYTICS_FLUSH_MS` | Shukuma site token, `5000` |
| `IZG_BASE_URL`, `IZG_UTM_SOURCE`, `IZG_UTM_MEDIUM`, `IZG_UTM_CAMPAIGN` | IZG footer credit (`footer_credit_prod`) |

Changing a variable needs a redeploy (Vercel, Deployments, Redeploy) because Vite builds the values in.

## Indexing

Only a Production build with `COMING_SOON` not `true` is indexed. Previews, coming-soon builds and
builds with `NOINDEX=true` get `noindex` and a `robots.txt` that blocks everything. An indexable build
fails if `VITE_SITE_URL` is missing.

## Launch

1. The Y-Not store must take payments first (the Pre-order buttons go there).
2. Set `COMING_SOON=false` on Production and redeploy.
3. Check: the site opens on https, `shukuma.co.za` redirects to www, a made-up URL shows the Shukuma
   404 page, and `/robots.txt` and `/sitemap.xml` open.

## Local

`npm install`, then `npm run dev`. Values come from `.env`.

## Notes

- `vite.config.js` also writes an `.htaccess` and `npm run package` builds an upload zip. Both are from
  an earlier plan to host on Absolute Hosting shared hosting and are not used on Vercel.
- The videos in `public/videos` play muted and inline when they scroll into view (`src/main.js`).
