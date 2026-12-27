# Performance Issues — Intentional Baseline Problems

Every problem below is **real and present in the shipped baseline**, introduced by the way the code is written (not by fake delays, blocked threads, or fabricated timings). For each: what it is, where it lives, how to find it, why it matters, and what it can affect. Note the caution in §7: Lighthouse is heuristic — an issue may or may not be flagged in a given run/form factor.

---

## Issue 1 — Oversized book-cover images (displayed far smaller than downloaded)

**What:** Each cover is requested at `w=1600` (roughly 150–500 KB per image) but rendered in cards only ~280–380 px wide. The browser downloads several times more pixels and bytes than the layout displays.
**Where:** `data/books.json` — every `cover` URL ends with `?q=90&w=1600&auto=format&fit=crop`; `css/style.css` (`.cover img { width:100% }`) shrinks them. Hero image in `index.html` uses the same `w=1600`.
**Lighthouse:** *Properly size images* and *Efficiently encode images* audits; inflates LCP and Total Byte Weight.
**DevTools:** Network tab → filter `type:img` → sort by Size. Compare a file's pixel dimensions (Preview / Headers) with its rendered size (inspect element → box). Sum the column.
**Why it matters:** wasted bandwidth and decoding time, worst on mobile/throttled connections; the single biggest transfer cost on this page.
**May affect:** LCP, Speed Index, Total Blocking Time (decode), Total Byte Weight, First Contentful Paint indirectly.

## Issue 2 — No lazy loading for below-the-fold images

**What:** All 24 catalog covers (plus 4 featured duplicates) are inserted eagerly by JavaScript on page load, including images far below the fold that the user may never scroll to.
**Where:** `js/app.js`, `bookCard()` builds `<img src="…">` with no `loading="lazy"` attribute.
**Lighthouse:** *Lazy-load offscreen images* audit (may pass/fail depending on viewport/form factor and how many images Lighthouse judges offscreen).
**DevTools:** Network waterfall on reload — count image requests fired before any scrolling; scroll and observe that nothing new loads (everything already arrived).
**Why it matters:** below-fold images compete for bandwidth/CPU with the hero, CSS and JS needed for first paint.
**May affect:** LCP, TBT, request count, total transferred bytes on initial load.

## Issue 3 — No dimensions or reserved space on images → layout shift (CLS)

**What:** `<img>` elements are created without `width`/`height` attributes, and `.cover` in CSS reserves no aspect ratio. Until each image loads, the card body sits directly under the header area; when the image arrives, everything below shifts down.
**Where:** `js/app.js` `bookCard()` (`<img src=… alt=…>` only); `css/style.css` `.cover` / `.cover img` (no `aspect-ratio`).
**Lighthouse:** *Image elements do not have explicit width and height* diagnostic; the CLS metric and *Layout shifts* audit listing the shifting elements.
**DevTools:** Performance panel → Layout Shift regions; `chrome://` … or simply reload on a throttled connection and watch cards jump. Rendering tab → *Layout Shift Regions* overlay.
**Why it matters:** shifting content hurts readability/interaction (clicking the wrong book) and is a Core Web Vital.
**May affect:** Cumulative Layout Shift (primary), perceived quality.

## Issue 4 — Render-blocking CSS and normal (non-deferred) script loading

**What:** The stylesheet is a normal `<link rel="stylesheet">` in `<head>` (render-blocking by design), and the three scripts are classic scripts at the end of `<body>` without `defer`. This is ordinary, realistic loading — intentionally left plain so students can trace discovery order in the waterfall.
**Where:** `index.html` `<head>` and the three `<script src="/js/…">` tags before `</body>`.
**Lighthouse:** *Eliminate render-blocking resources* audit for the CSS; waterfall analysis in the report.
**DevTools:** Network waterfall — CSS is discovered in `<head>` and blocks first render; JS requests appear after HTML parse. *Coverage* tab shows CSS/JS actually used.
**Why it matters:** first paint waits for CSS; script order/discovery drives when the catalog can render (data is fetched by JS, so books appear only after JS runs).
**May affect:** FCP, LCP, Speed Index.

## Issue 5 — JavaScript-rendered catalog; full re-render on every keystroke

**What:** The entire catalog (and featured row) is built as one `innerHTML` string after `fetch("/data/books.json")`, and re-rendered from scratch on *every* `input` event of the search box and every filter change — no debouncing, no incremental DOM updates. Typing in search recreates ~24 cards and re-requests/re-decodes images each time (cached after first load, but DOM work repeats).
**Where:** `js/app.js` — `renderCatalog()`, `renderFeatured()`, `getFilteredBooks()`, the `input` listener in `init()`.
**Lighthouse:** not usually a named audit here; visible under *Total Blocking Time / long tasks* and in the Performance panel during typing.
**DevTools:** Performance panel recording while typing "hawking" in search — long tasks from full re-renders; Elements panel shows the whole grid being replaced. Stimulate it: type slowly vs paste a long string.
**Why it matters:** main-thread work delays input responsiveness (INP) and re-triggers image layout/decoding work; it demonstrates why frameworks selectively update the DOM.
**May affect:** TBT, INP (not in the classroom table), CPU time in Lighthouse diagnostics.

## Issue 6 — Many requests and duplicated image work

**What:** 24 catalog cards + 4 featured cards reuse the same 4 cover URLs (browser cache prevents repeat downloads, but the DOM work and decode still happen twice), plus a hero image, CSS and 3 JS files, plus `books.json`. Initial load is ~30+ requests. Nothing is bundled, inlined, or preloaded.
**Where:** `index.html` (hero `<img>`, script tags), `js/app.js` (`renderFeatured()` + `renderCatalog()`), `js/books.js` (JSON fetch).
**Lighthouse:** *Reduce server response times* is not the point (static host); look at request count / total bytes in the report's Network Requests table.
**DevTools:** Network summary bar (requests, transferred size) after a hard reload with cache disabled; Initiator column shows images initiated by `app.js`.
**Why it matters:** request overhead and connection contention on HTTP/1.1-style waterfalls; teaches counting as well as sizing.
**May affect:** LCP under throttling, Speed Index, total transferred resources.

## Issue 7 — Uncompressed/unoptimized formats kept simple

**What:** Images rely on the remote host (`auto=format`, JPEG served at q=90) rather than locally resized WebP/AVIF. No `srcset`/`sizes`, so even the "right" image is not chosen per viewport.
**Where:** `data/books.json` URLs; no `srcset` in `js/app.js`.
**Lighthouse:** *Efficiently encode images*, *Properly size images*, *Serve images in next-gen formats* (may pass if the CDN negotiates WebP via `auto=format` — a good discussion point about what the host does for you vs what the code does).
**DevTools:** image request Headers → `content-type` actually delivered; compare a JPEG vs a locally converted WebP file size (workshop exercise in `OPTIMIZATION_GUIDE.md`).

---

## What is deliberately NOT in the baseline

- No `setTimeout`/artificial delays, infinite loops, busy-waits, or fake slowdowns.
- No huge JS frameworks, no megabytes of JS — the scripts are small and readable.
- No broken layout, no missing `alt` text, no inaccessible controls sacrificed for scoring.
- No server-side tricks: hosting (Vercel CDN/compression/caching) is whatever the platform provides; the learnable problems are in the code and assets above.

## §7 A caution for facilitators

Lighthouse audits are heuristics with thresholds. "Lazy-load offscreen images" or "next-gen formats" may pass on a desktop run or pass because the image CDN negotiates format — discuss *why*, don't promise a red audit for every issue. Conversely, CLS magnitude varies by run and connection. Always re-run 2–3 times and record conditions in `METRICS_COMPARISON.md`.
