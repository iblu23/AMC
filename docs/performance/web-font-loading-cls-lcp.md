# Web Font Loading for CLS and LCP

Web fonts can improve brand expression, but they can also delay text paint, create invisible text, and trigger layout shifts when fallback text swaps to the final font. The goal is to make critical text discoverable early, keep fallback metrics stable, and avoid loading non-critical fonts in the first render path.

This guide covers three core techniques:

1. `font-display`
2. Font preloading
3. Origin preconnecting

It also documents the AMC implementation pattern for `next/font`, which self-hosts Google fonts and removes the need for Google Fonts runtime stylesheets.

## Browser Font Loading Model

When the browser parses HTML, it does not immediately know which font files are needed. The normal discovery chain is:

1. HTML references CSS.
2. CSS is downloaded and parsed.
3. The browser matches text nodes to `font-family`, `font-weight`, `font-style`, and unicode range.
4. Only then does it request the matching font file.
5. The browser decides whether to block text, show fallback text, or swap later based on `font-display`.

For text LCP, this discovery chain matters. If the LCP element is a headline, late font discovery can increase LCP. If fallback and final font metrics differ, the swap can move text and contribute to CLS.

## Method 1: `font-display`

`font-display` controls how text renders while the font file is loading.

### How the Browser Handles It

After discovering a font from `@font-face`, the browser enters three timing periods:

- Block period: text may be invisible while the browser waits for the font.
- Swap period: fallback text is visible, and the browser may swap to the custom font when it arrives.
- Failure period: the browser gives up on the custom font for that page view.

Common values:

- `block`: longer invisible text period. Avoid for performance-sensitive UI.
- `swap`: show fallback quickly, then swap to the custom font when ready.
- `fallback`: very short block period and limited swap period.
- `optional`: very short block period; the browser may keep fallback if the font is late.

### Pros

- Prevents invisible text when using `swap`, `fallback`, or `optional`.
- Helps LCP when text can paint with a fallback immediately.
- `optional` can eliminate late font-swap CLS on slow connections.
- Easy to apply consistently through `@font-face` or framework font APIs.

### Cons

- `swap` can still cause CLS if fallback metrics differ from the final font.
- `optional` may show fallback for an entire page view, which may be unacceptable for critical brand headlines.
- `block` can delay text LCP and should rarely be used.
- It does not make the font download earlier; it only controls rendering behavior after discovery.

### Production Examples

Self-hosted CSS:

```css
@font-face {
    font-family: 'Brand Serif';
    src: url('/fonts/brand-serif-latin.woff2') format('woff2');
    font-weight: 400 700;
    font-style: normal;
    font-display: swap;
}

@font-face {
    font-family: 'Secondary Accent';
    src: url('/fonts/secondary-accent.woff2') format('woff2');
    font-weight: 400 700;
    font-style: normal;
    font-display: optional;
}
```

Next.js `next/font`:

```ts
import { Lato, Poltawski_Nowy, Cormorant } from 'next/font/google';

export const headingFont = Poltawski_Nowy({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    preload: true,
    variable: '--font-heading',
});

export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '700', '900'],
    display: 'swap',
    preload: true,
    variable: '--font-body',
});

export const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '600', '700'],
    display: 'optional',
    preload: false,
    variable: '--font-accent',
});
```

Stable fallback stack:

```css
body {
    font-family: var(--font-body), system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}

h1,
h2,
h3 {
    font-family: var(--font-heading), Georgia, 'Times New Roman', serif;
}
```

### When to Use

Use `swap` for critical brand fonts that appear in server-rendered, above-the-fold text, especially if they are preloaded and have stable fallback metrics.

Use `optional` for secondary body variants, accent fonts, decorative fonts, mono fonts, and route-specific display fonts. This prevents late swaps from moving content after the initial render.

Avoid `block` for public pages where LCP matters.

## Method 2: Font Preloading

Preloading tells the browser to fetch a font before normal CSS font matching would discover it.

### How the Browser Handles It

When the parser sees:

```html
<link rel="preload" href="/fonts/body.woff2" as="font" type="font/woff2" crossorigin>
```

the browser:

1. Adds the font to the high-priority preload scanner queue.
2. Opens or reuses a connection to the font origin.
3. Downloads the font before CSS would normally trigger it.
4. Stores it in the memory cache.
5. Reuses it when `@font-face` later requests the exact same URL with compatible CORS settings.

The `as="font"` and `crossorigin` attributes are important. Without them, the browser may download the font twice or ignore the preload for the later CSS request.

### Pros

- Reduces font load delay for text LCP.
- Useful for above-the-fold headings and body text.
- Makes critical font requests visible early in the HTML waterfall.
- Works well with self-hosted fonts and `next/font`.

### Cons

- Too many font preloads compete with CSS, JS, and LCP images.
- Preloading fonts that are not used above the fold wastes bandwidth.
- Must match the final font URL and CORS mode exactly.
- Route-global preloads can overfetch on pages that do not use that font.

### Production Examples

Manual self-hosted preload:

```tsx
export function FontPreloadLinks() {
    return (
        <>
            <link
                rel="preload"
                href="/fonts/lato-latin-400.woff2"
                as="font"
                type="font/woff2"
                crossOrigin="anonymous"
            />
            <link
                rel="preload"
                href="/fonts/poltawski-latin-600.woff2"
                as="font"
                type="font/woff2"
                crossOrigin="anonymous"
            />
        </>
    );
}
```

Next.js preferred pattern:

```ts
export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '700', '900'],
    display: 'swap',
    preload: true,
    variable: '--font-body',
});
```

Route-specific opt-out for non-critical fonts:

```ts
export const secondaryDisplayFont = Some_Display_Font({
    subsets: ['latin'],
    weight: ['400', '700'],
    display: 'optional',
    preload: false,
    variable: '--font-secondary-display',
});
```

### When to Use

Preload the one or two font families needed by above-the-fold LCP text. For AMC, that means global heading and body fonts.

Do not preload decorative, below-fold, mono, chart, admin, or interaction-only fonts globally. Load them normally and use `font-display: optional`.

If the LCP element is an image, be conservative with font preloads because the image usually deserves the highest network priority.

## Method 3: Preconnecting

Preconnect warms up the network connection to a third-party origin before the browser knows the exact font URL.

### How the Browser Handles It

When the parser sees:

```html
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
```

the browser may start:

1. DNS lookup.
2. TCP connection.
3. TLS negotiation.
4. CORS-compatible connection setup.

Later, when CSS requests a font from that origin, the browser can reuse the already established connection.

### Pros

- Reduces connection setup latency for third-party font origins.
- Helpful when fonts are served from Google Fonts, Adobe Fonts, or a CDN.
- Low implementation complexity.
- Can improve LCP on high-latency mobile networks when external fonts are unavoidable.

### Cons

- Useless for self-hosted fonts served from the same origin.
- Too many preconnects waste sockets and compete with critical resources.
- Does not download the font by itself.
- Must include `crossorigin` for cross-origin font reuse.

### Production Examples

External Google Fonts stylesheet:

```tsx
export function ExternalFontHints() {
    return (
        <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <link rel="dns-prefetch" href="//fonts.googleapis.com" />
            <link rel="dns-prefetch" href="//fonts.gstatic.com" />
        </>
    );
}
```

External stylesheet with display strategy:

```html
<link
    rel="stylesheet"
    href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&display=swap"
/>
```

Self-hosted or `next/font` setup:

```tsx
// No Google Fonts preconnect needed.
// next/font emits local font files and preload links for fonts with preload: true.
```

### When to Use

Use preconnect only when fonts come from a different origin and are needed early.

Do not use Google Fonts preconnects when using `next/font/google`, because the font files are self-hosted by Next.js. In that setup, connection hints to `fonts.googleapis.com` and `fonts.gstatic.com` do not accelerate the actual font request.

Keep preconnects to a small set of genuinely critical origins, usually no more than two or three.

## AMC Implementation

AMC uses `next/font/google`, so font files are self-hosted and emitted as static assets. The production strategy is:

- Preload the critical heading font used by above-the-fold headings.
- Preload the global body font used by body copy and navigation.
- Do not globally preload accent, mono, route-specific, or pricing display fonts.
- Use `font-display: optional` for secondary fonts to avoid late layout movement.
- Do not emit Google Fonts preconnect hints because there is no runtime Google Fonts origin request.

Current pattern:

```ts
export const headingFont = Poltawski_Nowy({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '500', '600', '700'],
    display: 'swap',
    preload: true,
    variable: '--font-poltawski-nowy',
});

export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['100', '300', '400', '700', '900'],
    display: 'swap',
    preload: true,
    variable: '--font-lato',
});

export const accentFont = Cormorant({
    subsets: ['latin', 'latin-ext'],
    weight: ['300', '400', '500', '600', '700'],
    display: 'optional',
    preload: false,
    variable: '--font-cormorant',
});
```

## Decision Matrix

| Project need | Strategy |
| --- | --- |
| Above-the-fold brand headline is text LCP | `font-display: swap`, preload the exact heading font, use stable serif fallback |
| Body copy appears above the fold | `font-display: swap`, preload the primary body font, use system UI fallback |
| Decorative accent font appears below the fold | `font-display: optional`, no preload |
| Admin-only or route-specific font | `font-display: optional`, no global preload, consider route-level import |
| External font CDN is unavoidable | preconnect to stylesheet and font origins, include `crossorigin` for font origin |
| Fonts are self-hosted or handled by `next/font` | no external preconnect; rely on emitted preload links for critical fonts |

## Verification Checklist

1. Run Lighthouse and confirm text LCP load delay decreases or remains stable.
2. In Chrome DevTools Network, filter by `font` and verify only critical fonts are high priority during initial load.
3. Confirm no unused external preconnects are emitted.
4. In Performance panel, verify font swaps do not move text boxes after first paint.
5. Track RUM p75 CLS and LCP before and after release.

