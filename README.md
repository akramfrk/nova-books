# NOVA Books — Web Performance Analysis Laboratory

A realistic, fully functional static bookstore built for the AIESEC BABEZ / NOVA 2.0 workshop **"Analyzing & Optimizing Website Performance"**. The baseline is deliberately unoptimized (oversized eager images, no lazy loading, no reserved image space, full-catalog JS re-renders) so students can discover, measure and fix real performance problems with Lighthouse and Chrome DevTools. See `workshop/PERFORMANCE_ISSUES.md`.

**Stack:** HTML5 · CSS3 · Vanilla JS (ES6+) · JSON catalog. No frameworks, no build step, no backend.

## Features

- Hero, featured books, 24-book catalog (Fiction, Science, Technology, Business, Personal Development, History)
- Search by title/author + category filtering (combined, with clear-filters and no-results state)
- Frontend cart: add/remove, quantity +/−, subtotal, live header counter, persisted in `localStorage`
- About, newsletter (frontend-only), footer; responsive and keyboard-accessible

## Run locally

```bash
cd nova-books
python3 -m http.server 8000
# open http://localhost:8000
```

Serve over HTTP — opening `index.html` as a `file://` page cannot `fetch("/data/books.json")`.

## Deploy to Vercel

Static site: no build command, environment variables, or server functions.

- **Dashboard:** import the repo/folder in Vercel, Framework Preset = *Other*, Deploy.
- **CLI:** `npx vercel` (preview) or `npx vercel --prod` (production).

## Project structure

```text
index.html          css/style.css
js/books.js         catalog fetch        js/cart.js   localStorage cart
js/app.js           rendering/search/cart UI
data/books.json     24-book catalog
workshop/           README · PERFORMANCE_ISSUES · OPTIMIZATION_GUIDE · METRICS_COMPARISON
```

## Workshop docs

Start with `workshop/README.md` (DevTools/Lighthouse walkthrough), then `PERFORMANCE_ISSUES.md`, `OPTIMIZATION_GUIDE.md`, and record runs in `METRICS_COMPARISON.md`.
