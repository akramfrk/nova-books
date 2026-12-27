# NOVA Books — Workshop README

**Workshop:** Analyzing & Optimizing Website Performance (AIESEC BABEZ, NOVA 2.0)
**Project:** a realistic static bookstore used as a performance laboratory. The baseline is *deliberately unoptimized* — see `PERFORMANCE_ISSUES.md`. Do not "fix" it before the workshop; measure first, optimize live, measure again.

## 1. Overview

NOVA Books is a complete frontend-only bookstore: homepage hero, featured books, a 24-book catalog (Fiction, Science, Technology, Business, Personal Development, History), search + category filtering, a persistent localStorage cart, about/newsletter sections and a footer. It teaches Lighthouse, the Network/Performance panels, and before/after optimization.

## 2. Technologies

- HTML5, CSS3, vanilla JavaScript (ES6+), JSON catalog — no frameworks, no Tailwind/Bootstrap, no build step, no backend, no database, no npm dependencies.
- Book covers are remote images hosted by Unsplash (stable `images.unsplash.com` URLs in `data/books.json`).

## 3. Project structure

```text
nova-books/
├── index.html          # Page structure (header, hero, featured, catalog, about, footer, cart drawer)
├── css/style.css       # All styling
├── js/books.js         # fetch("/data/books.json") → catalog data
├── js/cart.js          # Cart state in localStorage (nova-books-cart-v1)
├── js/app.js           # Rendering, search/filtering, cart drawer UI
├── data/books.json     # 24 books: id, title, author, description, price, category, cover, rating, featured
├── assets/images/      # Reserved for locally optimized images during the workshop
├── workshop/           # This documentation
└── README.md           # Root quick-start + Vercel deployment
```

## 4. Run locally (Linux / Fedora)

The app uses `fetch()`, so it must be served over HTTP — opening `index.html` via `file://` will fail to load the catalog.

```bash
cd nova-books
python3 -m http.server 8000
# then open http://localhost:8000
```

Alternatives: `npx serve .` or `php -S localhost:8000`. Stop with `Ctrl+C`.

> If you see "The catalog could not be loaded", you opened the file directly instead of through a server.

## 5. Deploy on Vercel (public URL for participants)

No build command, no environment variables, no serverless functions.

**Dashboard:** Vercel → *Add New → Project* → import the Git repo (or drag the folder) → Framework Preset: **Other** → Deploy. Done: it is a static site and Vercel serves `/`, `/css`, `/js`, `/data` as-is.

**CLI (from the project root):**

```bash
npm i -g vercel        # or use npx vercel
vercel                 # preview deployment
vercel --prod          # production deployment
```

Share the production URL with participants so nobody depends on your machine being online during the workshop.

## 6. Chrome DevTools essentials

Open the site, then press `F12` (or `Ctrl+Shift+I`).

### Lighthouse
1. DevTools → **Lighthouse** tab → check *Performance* (others optional) → *Mobile* or *Desktop* form factor → **Analyze page load**.
2. Read the score plus audits: *Largest Contentful Paint*, *Total Blocking Time*, *Cumulative Layout Shift*, and the "Opportunities"/"Diagnostics" lists (e.g. *Properly size images*, *Efficiently encode images*, *Lazy-load offscreen images*, *Image elements do not have explicit width and height*).
3. Re-run in an Incognito window/unthrottled vs throttled to discuss variance. Never present one run as a guaranteed number.

### Network panel
1. DevTools → **Network** → reload the page (`Ctrl+R`).
2. Inspect: request count, total transferred size (bottom bar), the waterfall order, initiator column, and each image's Size/Type columns.
3. Click an image request → **Headers** (status, cache headers, content type), **Preview**, **Timing**.
4. Use the filter box (`type:img`, `type:css`, `type:js`) and the search box (`Ctrl+F` in the panel).
5. Tick **Disable cache**, then reload — this is the honest baseline for comparing image weight (hosted/CDN caching otherwise serves repeats from cache).

### Performance panel
1. DevTools → **Performance** → record a reload.
2. Look at Main-thread task blocks, long tasks (>50 ms), scripting/rendering time, and the flame chart for `app.js` during a search keystroke.
3. Use **Memory** / **Coverage** (More tools → Coverage) to see unused CSS/JS — a good discussion point, not necessarily a required fix.

### Throttling & cache
- **Network conditions:** Network tab → request conditions dropdown → *Slow 4G / Fast 3G* (or create a custom profile). Lighthouse applies its own simulated/mobile throttling; be explicit about which you used.
- **Disable cache:** tick it in the Network tab (requires DevTools open) so every reload re-downloads the 24 oversized covers.

## 7. Suggested workshop flow

1. Tour the functional site (search, filter, cart) — baseline works.
2. Lighthouse baseline → fill `METRICS_COMPARISON.md` ("Before").
3. Network panel: sort images by size. Count requests.
4. Work through `OPTIMIZATION_GUIDE.md` live, one fix at a time, re-measuring.
5. Fill the "After" column as a pair/class exercise.
