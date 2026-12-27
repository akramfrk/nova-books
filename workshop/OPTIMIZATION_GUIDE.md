# Optimization Guide — Fix Live, Measure Each Step

Work top-to-bottom, re-running Lighthouse (same form factor, cache disabled) after each fix. Code snippets match the actual project files.

Baseline snippets are quoted from the current code so students see the exact edit.

---

## 1. Resize and compress images (biggest transfer win)

**Original** — `data/books.json` (every cover):
```json
"cover": "https://images.unsplash.com/photo-1512820790803-83ca734da794?q=90&w=1600&auto=format&fit=crop"
```
Cards render ~300 px wide (≤ ~760 px on the widest desktop grid, 2× for retina ≈ 600–800 px is plenty).

**Improved (remote, quickest live demo):** request a size matched to the card:
```
?q=80&w=640&auto=format&fit=crop
```
Edit the `w=1600` → `w=640` and `q=90` → `q=80` in all 24 URLs in `data/books.json`, plus the hero `<img>` in `index.html`.

**Improved (local, production-style):** download, resize and convert once, then point `cover` at local files:
```bash
mkdir -p assets/images
# ImageMagick example (Fedora: sudo dnf install ImageMagick)
magick cover.jpg -resize 640x -quality 82 assets/images/book-01.webp
# or cwebp (dnf install libwebp): cwebp -q 80 -resize 640 0 cover.jpg -o assets/images/book-01.webp
```
Then in `data/books.json`: `"cover": "/assets/images/book-01.webp"`.

**File to modify:** `data/books.json` (+ `index.html` hero).
**Verify:** Network tab → image Sizes drop from hundreds of KB to tens of KB; Lighthouse *Properly size images* / *Efficiently encode images*.
**Expected impact:** Total Byte Weight ↓↓, LCP ↓, Speed Index ↓.

## 2. Modern formats (WebP/AVIF)

**Original:** JPEGs from the CDN (format negotiated only because `auto=format` is present — remove it and you get plain JPEG).
**Improved:** local WebP/AVIF from step 1, or keep `auto=format` consciously and verify what is actually delivered.
**Verify:** click an image in Network → Headers → `content-type: image/webp`. Lighthouse *Serve images in next-gen formats*.
**Expected impact:** transfer ↓ (often 25–40% vs same-quality JPEG), LCP ↓.

## 3. Lazy-load below-the-fold images

**Original** — `js/app.js`, `bookCard()`:
```js
'<div class="cover"><img src="' + escapeHtml(book.cover) + '" alt="…"></div>'
```
**Improved:**
```js
'<div class="cover"><img src="' + escapeHtml(book.cover) + '" alt="…" loading="lazy" decoding="async"></div>'
```
Keep the **hero** image (above the fold, likely the LCP element) eager — do not lazy-load it. Consider keeping the first featured row eager too; lazy-load the catalog grid.

**Verify:** hard reload with cache disabled — below-fold covers now appear in the waterfall only as you scroll. Lighthouse *Lazy-load offscreen images*.
**Expected impact:** initial requests/bytes ↓, LCP/FCP contention ↓.

## 4. Stop layout shift: dimensions + reserved space

**Original:** no `width`/`height`, CSS `.cover` reserves nothing.
**Improved (both parts together):**
```html
<img src="…" width="640" height="960" loading="lazy" alt="…">
```
```css
.cover{aspect-ratio:2/3}
.cover img{width:100%;height:100%;object-fit:cover}
```
Because the remote photos have varying aspect ratios, prefer a single consistent crop when resizing locally (step 1: `-resize 640x960^ -gravity center -extent 640x960`), so `2/3` matches reality; or store each image's true `width`/`height` in `books.json` and emit them from `bookCard()`.

**File to modify:** `js/app.js` (`bookCard()`), `css/style.css` (`.cover`, `.cover img`), optionally `data/books.json`.
**Verify:** reload throttled — cards no longer jump; Lighthouse CLS ↓ and *Image elements do not have explicit width and height* clears.
**Expected impact:** CLS ↓↓.

## 5. Resource loading order

**Original** — `index.html` end of body:
```html
<script src="/js/books.js"></script>
<script src="/js/cart.js"></script>
<script src="/js/app.js"></script>
```
**Improved:** add `defer` (scripts download in parallel, execute in order after parsing):
```html
<script defer src="/js/books.js"></script>
<script defer src="/js/cart.js"></script>
<script defer src="/js/app.js"></script>
```
Discussion points: CSS in `<head>` stays render-blocking (that is correct for critical CSS — the lesson is *which* resources block and why, not removing the stylesheet); optionally preload the hero image (`<link rel="preload" as="image" href="…">`) if the hero is the LCP element.

**Verify:** Network waterfall — scripts start earlier, no parser blocking; Lighthouse *Eliminate render-blocking resources* discussion.
**Expected impact:** FCP/LCP small ↓, cleaner waterfall. Note: defer does not change when JS-*rendered* books appear much — mention that honestly.

## 6. Reduce JavaScript work

**Original** — `js/app.js`: every keystroke re-renders the whole grid:
```js
document.getElementById("search-input").addEventListener("input", renderCatalog);
```
**Improved options (pick one or two live):**
1. **Debounce** the input (200–300 ms) so re-renders happen once typing pauses:
```js
let debounceTimer;
searchInput.addEventListener("input", function () {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(renderCatalog, 250);
});
```
2. **Avoid recreating unchanged DOM**: render once, then toggle card visibility for filtering instead of rebuilding `innerHTML` (also avoids re-decoding images).
3. **Don't render featured duplicates separately**: featured cards could link/scroll to the catalog entry instead of emitting a second set of `<img>` elements.

**Verify:** Performance panel while typing — far fewer long tasks; no image requests refiring on each keystroke.
**Expected impact:** TBT / INP ↓, CPU ↓. Lighthouse score change may be small on this small catalog — say so, and measure with the Performance panel.

## 7. Responsive images (`srcset`/`sizes`) — extension

**Improved:** emit per-viewport candidates from `bookCard()`:
```js
src="…?w=480" srcset="…?w=480 480w, …?w=800 800w, …?w=1200 1200w" sizes="(max-width:720px) 100vw, (max-width:980px) 50vw, 300px"
```
**Expected impact:** mobile transfers ↓ further; reinforces step 1 ("right size per viewport", not one size for all).

## 8. Re-measure honestly

1. Clear storage/cache state consistently (Network → *Disable cache*; reload).
2. Same Lighthouse form factor + throttling as the baseline; run 3×, take the median.
3. Fill the "After" column of `METRICS_COMPARISON.md`, including Total Transferred Resources and Number of Requests from the Network panel (Lighthouse's byte/request totals should roughly agree).
4. Discuss trade-offs: local WebP files vs CDN resizing, eager featured row vs CLS reservation, JS-rendered catalog (SEO/INP) vs server rendering (out of scope for this static lab).
