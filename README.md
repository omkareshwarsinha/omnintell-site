# OmniIntell Technologies & Labs - web platform

Improved build of the OmniIntell platform, deployed as a static preview on GitHub Pages.

Production canonical URL: <https://omnintell.freedev.app/>

## What changed

**Frontend**
- Calmer visual language: removed the neon glow overload, gradient-clipped headline,
  handwriting accent, giant background watermark, decorative blobs and the custom
  cursor overlay (`assets/overrides.css`).
- Consistent typography (Space Grotesk body, JetBrains Mono labels), better line height,
  visible focus rings, a skip link and `prefers-reduced-motion` support.
- Branded loading state instead of an empty `#root`, plus a `<noscript>` summary.

**Administration**
- The built-in admin panel (`?admin` or `Ctrl+Shift+A`) now works on GitHub Pages.
  `assets/preview-api.js` implements the `/api/portfolio` contract on top of
  `localStorage`, so login, dashboard, content editing, uploads (as data URLs) and
  contact inquiries all function in the browser.
- Preview password: `omnintell-preview` (change it with
  `localStorage.setItem('om_preview_admin_password', '...')`).
- This is a preview convenience, **not a security boundary**. Real deployments must use
  the PHP backend.

**SEO**
- Shorter title and description, Open Graph/Twitter cards with absolute images,
  canonical, geo meta, manifest, favicons, `robots.txt`, `sitemap.xml`, a branded
  `404.html` and richer structured data.
- JSON-LD for Person, three Organizations, three SoftwareApplications, WebSite and
  ProfilePage.

**Security**
- Removed the exposed `omni-data/.master.key` and rate-limit state from the deploy set.
  **Rotate that key** if the previous build was ever public - see `SECURITY.md`.
- Added a Content-Security-Policy, referrer policy, externalised the inline theme
  script, and replaced external CloudFront media with local assets.

## Structure

```
index.html                 single-page app shell
404.html                   branded not-found page
assets/
  index-*.js / *.css       compiled React app
  overrides.css            frontend polish layer
  preview-api.js           localStorage backend for the preview
  theme-init.js            pre-paint colour scheme
  *.jpg / *.mp4            media
robots.txt / sitemap.xml / site.webmanifest
```

## Local preview

```sh
python3 -m http.server 8778
# open http://127.0.0.1:8778/
```

## Deploy

Static hosting only (GitHub Pages, Netlify, Cloudflare Pages, Nginx).
`index.html` is the entry point; no build step is required.

## Before production

1. Deploy the improved build to `omnintell.freedev.app` (canonical URLs already point
   there).
2. Keep using the PHP backend for admin and contact submissions.
3. Rotate the master key and the admin password.
4. Remove `assets/preview-api.js` (and its `<script>`) when a real API is available.
