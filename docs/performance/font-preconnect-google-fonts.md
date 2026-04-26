# `rel="preconnect"` for Google Fonts: Technical Guide

`rel="preconnect"` is a resource hint that tells the browser to establish network connectivity to an origin before the origin is actually needed by a render-blocking request.

For Google Fonts, it is primarily used to reduce connection setup latency for:

- `https://fonts.googleapis.com` (CSS stylesheet endpoint)
- `https://fonts.gstatic.com` (font binary files, e.g. WOFF2)

## Why `preconnect` Reduces Latency

Without preconnect, the browser performs connection setup only when it reaches the request in the critical path. That setup includes:

1. DNS resolution
2. TCP handshake
3. TLS negotiation

On high-latency networks, this setup can cost hundreds of milliseconds before any bytes of the stylesheet or font file are downloaded.

With `preconnect`, the browser can do this work earlier, often during HTML parsing, so the later CSS/font request can start data transfer sooner.

## Connection Setup Breakdown

### 1) Early DNS Lookup

The browser resolves the domain name (`fonts.googleapis.com` / `fonts.gstatic.com`) to an IP address in advance.

Benefit:
- avoids DNS wait time when the actual stylesheet/font request is issued.

### 2) Early TCP Handshake

The browser opens a TCP socket to the resolved IP (3-way handshake).

Benefit:
- socket is already established when the real request starts.

### 3) Early TLS Negotiation

Because Google Fonts uses HTTPS, the browser also negotiates TLS early.

Benefit:
- encrypted channel is ready before the render-critical request, reducing "time to first byte" for the stylesheet/font file.

## Correct HTML Implementation

Place these hints in `<head>` as early as possible:

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
```

Optional fallback hints:

```html
<link rel="dns-prefetch" href="//fonts.googleapis.com" />
<link rel="dns-prefetch" href="//fonts.gstatic.com" />
```

### Why `crossorigin` Matters for `fonts.gstatic.com`

Font files are fetched cross-origin from `fonts.gstatic.com`.  
If the preconnect does not match the CORS mode of the eventual font request, the browser may not reuse the warmed connection effectively.

Using:

```html
crossorigin="anonymous"
```

ensures the preconnected socket is compatible with the anonymous CORS mode used for font file requests, increasing the chance of connection reuse.

## Typical Google Fonts Flow

1. Browser fetches stylesheet from `fonts.googleapis.com`.
2. Stylesheet contains `@font-face` rules pointing to `fonts.gstatic.com`.
3. Browser fetches WOFF2 files from `fonts.gstatic.com`.

Preconnecting both origins helps both parts of that chain start faster.

## When to Use This Pattern

Use this pattern when:

- You load fonts from external Google Fonts endpoints at runtime.
- Above-the-fold text depends on those fonts.
- You need to reduce LCP delay and avoid late text swaps.

AMC implementation note:

- Runtime wiring is available behind `NEXT_PUBLIC_USE_EXTERNAL_GOOGLE_FONTS=true` in
  `src/app/layout.tsx`.
- Default AMC mode keeps this disabled because `next/font` self-hosts fonts.

Do **not** rely on this for self-hosted fonts:

- If you use `next/font/google` (Next.js), font files are self-hosted in your app build output.
- In that case, `fonts.googleapis.com` / `fonts.gstatic.com` preconnect hints do not accelerate actual font file delivery.

## Performance Validation Checklist (DevTools)

1. Open Chrome DevTools -> Network.
2. Disable cache and reload.
3. Confirm preconnect origins appear early (Connection Start activity precedes stylesheet/font request).
4. Filter `font` and verify reduced handshake delay before first font response.
5. Compare before/after waterfalls on throttled mobile profile.
6. Verify LCP/CLS in Lighthouse or RUM after rollout.

## Production Notes

- Keep preconnect hints limited to truly critical external origins.
- Avoid preconnecting many third-party domains; excessive socket warming can compete with more important requests.
- Combine with a strong font strategy (`font-display`, selective preload, and fallback metric alignment) for best CLS/LCP results.

