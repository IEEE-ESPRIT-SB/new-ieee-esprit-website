# IEEE ESPRIT Student Branch website

One-page site for the IEEE ESPRIT Student Branch, built with Next.js (App Router)
as a **static export** and deployed to our hosting **over FTP**. There is no
Node server in production: the host only serves the files in `dist/`.

## Run it locally

```bash
npm ci          # install exact dependency versions
npm run dev     # dev server on http://localhost:3000 (writes to .next-dev/)
```

Production build and preview:

```bash
npm run build                        # static export into dist/
python -m http.server 4173 -d dist   # or any static file server
```

Checks (the same ones the deploy runs, plus tests):

```bash
npm run lint
npm run typecheck
npm run test:loader           # loader unit tests
npm run test:loader:browser   # Playwright tests (needs a dev server or PEGASUS_TEST_URL)
```

## Deployment

Pushing to `main` runs `.github/workflows/ftp-deploy.yml`, which installs,
lints and builds the site. It then checks that every image is WebP and that
`.htaccess` is in `dist/`, and uploads `dist/` over FTP. It needs these
repository secrets: `FTP_SERVER`, `FTP_USERNAME`, `FTP_PASSWORD` and
optionally `FTP_SERVER_DIR`. It can also be started by hand from the Actions tab.

Rules that keep the deploy green:

- Images in `public/` must be `.webp` (convert with ffmpeg or any WebP tool).
- `public/.htaccess` must keep its rewrite rules. It redirects the old page
  URLs (`/about_us`, `/events`, `/units`, `/awards`) to sections of the one page.
- Large source files (the intro video source, unused assets in `_unused/`)
  are gitignored and must stay out of `public/`.

## Where things live

| What | Where |
| --- | --- |
| The page and its sections | `src/app/page.jsx`, `src/app/home.css` |
| Section components | `src/components/home/` |
| Header, footer, cursor | `src/components/navbar/`, `src/components/chrome/` |
| React Bits components | `src/components/reactbits/` (added with `npx shadcn@latest add https://reactbits.dev/r/<Name>-JS-CSS`) |
| Intro (Pegasus loader) | `src/components/pegasus-loader/`, frames in `public/loading/`, see `docs/pegasus-loader.md` |
| Events, Executive Committee | `src/assets/events.json`, `src/assets/exboard.json` |
| Photos, logos, decor index | `src/data/media.json` → files in `public/media/` |
| Secret stickers | `stickers` in `src/data/media.json`, images in `public/media/stickers/` |

## Brand

The design follows the IEEE Brand Identity Guidelines (Q1 2025) in the branch's
own dark style. IEEE Blue is the primary colour and IEEE Red the branch's
secondary colour. The brand tokens are defined once in `src/app/design-system.css`.

The site uses **Formata** everywhere except paragraphs, which use **Montserrat**
(self-hosted from `src/assets/fonts/`). Formata is a licensed font and is not
committed. Place the licensed web files at
`public/fonts/formata/Formata-Regular.woff2`, `Formata-Medium.woff2` and
`Formata-Bold.woff2`. Until then Formata text falls back to Montserrat.
