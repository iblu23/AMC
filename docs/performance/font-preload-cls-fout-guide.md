# Font Preloading Guide for CLS and FOUT

Preloading web fonts is one of the most effective ways to reduce text-render delay, prevent visible fallback transitions, and improve Core Web Vitals on text-heavy pages.

This guide explains how to preload fonts correctly, how it interacts with `font-display`, and how to validate the outcome in DevTools.

## Why Preloading Fonts Matters

By default, fonts are discovered late in the render path:

1. Browser downloads HTML.
2. Browser discovers CSS.
3. Browser parses CSS and finds `@font-face`.
4. Browser requests the font file.
5. Text paints after fallback/real font decision.

That means font requests often start too late for above-the-fold text. Late discovery can produce:

- **FOUT** (Flash of Unstyled Text): fallback font appears first, then swaps.
- **CLS risk**: if fallback and final font metrics differ, text reflows and shifts nearby content.
- **LCP delay** when the LCP element is text (headline/hero copy).

Preloading changes this order. It lets the browser start the font request during HTML parsing, before CSS font matching finishes.

## Standard Loading vs Preloading

### Standard Loading

- Font request begins only after CSS parse reaches `@font-face`.
- Longer "font load delay" in Lighthouse traces.
- More likely to miss first paint/LCP window.

### Preloading

- Font request starts early via `<link rel="preload">`.
- Browser can reuse the response when CSS asks for the same font URL.
- Better chance of stable first paint with final typography.

## Exact HTML Implementation

Use this in `<head>` for critical above-the-fold fonts:

```html
<link
    rel="preload"
    href="/fonts/inter-latin-400.woff2"
    as="font"
    type="font/woff2"
    crossorigin="anonymous"
/>
```

### Attribute Breakdown

- `rel="preload"`
  - Declares an early high-priority fetch hint.
  - Tells the preload scanner to request this file before normal CSS discovery.

- `as="font"`
  - Declares the resource destination type.
  - Enables correct prioritization, cache bucket, and security policy handling.
  - Prevents misclassification as a generic fetch.

- `type="font/woff2"`
  - Explicit MIME hint.
  - Helps browser quickly validate compatibility and avoid unnecessary work.
  - WOFF2 is the preferred modern production format.

- `crossorigin="anonymous"`
  - Required for cross-origin font fetches and recommended for consistency.
  - Ensures preload and later CSS font request share the same CORS mode.
  - Avoids duplicate downloads caused by mismatch between preload and `@font-face` request mode.

## Best Practices: Which Fonts to Preload

Preload only fonts that are both:

1. Used above the fold.
2. Needed in the first viewport render.

### Good Candidates

- Primary body font used in initial content.
- Hero/headline font when LCP is text.
- One key weight per family (`400` body, `600/700` heading).

### Avoid Preloading

- All weights/styles of a family.
- Decorative or below-the-fold fonts.
- Route-specific fonts on globally shared layout heads.
- Mono/admin/editor fonts not needed during first paint.

### Practical Rule

Keep preloads to **1-2 critical font files per route** (or per shared layout) to prevent bandwidth contention with CSS, JS, and LCP images.

## Preloading vs `font-display: swap`

These are complementary, not competing.

### `preload`

- Controls **when the network request starts**.
- Improves resource discovery and fetch timing.
- Does not define fallback rendering behavior by itself.

### `font-display: swap`

- Controls **how text renders while font is loading**.
- Shows fallback immediately, swaps when real font arrives.
- Can still cause CLS if fallback and final metrics differ.

### Recommended Combination

- Preload critical fonts.
- Use `font-display: swap` for critical brand/body fonts.
- Use `font-display: optional` for secondary/decorative fonts to reduce late swaps.

Example:

```css
@font-face {
    font-family: 'Brand Sans';
    src: url('/fonts/brand-sans-400.woff2') format('woff2');
    font-weight: 400;
    font-style: normal;
    font-display: swap;
}

@font-face {
    font-family: 'Decorative Serif';
    src: url('/fonts/decorative-serif-600.woff2') format('woff2');
    font-weight: 600;
    font-style: normal;
    font-display: optional;
}
```

## Framework Implementation Notes (Next.js)

If you use `next/font/google`, Next.js self-hosts fonts and emits preload behavior for fonts configured with `preload: true`.

```ts
import { Lato } from 'next/font/google';

export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '700'],
    display: 'swap',
    preload: true,
    variable: '--font-body',
});
```

In this setup, do not add manual Google Fonts stylesheet links unless you intentionally use external runtime font CSS.

## DevTools Verification Checklist (Network Tab)

1. Open page with cache disabled (`Disable cache` in Network panel).
2. Filter by `font`.
3. Confirm critical font request starts very early (close to initial CSS fetch).
4. Verify only intended critical fonts are preloaded (no preload spam).
5. Ensure no duplicate requests for the same font URL.
6. Check priority: critical fonts should not be delayed behind non-critical assets.
7. In Performance/Lighthouse, verify:
   - Lower text LCP delay.
   - Reduced or eliminated text-shift CLS events.
   - No long fallback-to-custom visual jumps in first viewport.

## Production Summary

- Preload only the fonts required for first viewport text.
- Keep preload list minimal.
- Pair preloading with a deliberate `font-display` policy.
- Validate with real waterfalls and Web Vitals, not assumptions.

Done correctly, font preloading improves text render stability, reduces FOUT impact, and helps protect both **CLS** and **LCP**.

