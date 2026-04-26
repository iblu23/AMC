# Critical Rendering Path Optimization Guide

This guide describes how to optimize LCP, CLS, and animation smoothness without reducing AMC's premium visual quality. The goal is not to remove rich visuals. The goal is to make the browser discover critical resources early, reserve stable geometry, and keep interactive motion on the compositor.

## 1. LCP Optimization

Largest Contentful Paint measures when the largest above-the-fold text block, image, poster, or background image becomes visible. A good LCP is usually won before React hydrates: the browser must receive the HTML, discover the critical CSS, discover the LCP resource, fetch it with high priority, and paint it without main-thread delay.

### Identify The LCP Element

Use field data first, then lab traces:

1. In production RUM, record `entry.element`, `entry.url`, `entry.loadTime`, `entry.renderTime`, `entry.size`, and `entry.id` from the `largest-contentful-paint` PerformanceObserver.
2. In Lighthouse or Chrome DevTools, inspect the LCP breakdown:
   - TTFB: server or cache delay.
   - Load delay: the resource was discovered too late or given low priority.
   - Load time: the resource is too large or served from a slow origin.
   - Render delay: CSS, fonts, hydration, JS, or effects block paint.
3. Confirm whether the LCP element is text or an image. Text LCP usually needs font/CSS/main-thread work. Image LCP usually needs preload, `fetchPriority`, correct `sizes`, and compression.

### Resource Priority Strategy

Critical resources should be discoverable from the initial HTML and should not wait for client JavaScript.

- Preload exactly the likely LCP image or wordmark, not a gallery.
- Use `fetchPriority="high"` for the LCP resource.
- Use `loading="eager"` only for above-the-fold images.
- Use `priority` on Next Image for the single main LCP image.
- Always provide accurate `sizes` for responsive images so the browser does not download the wrong candidate.
- Keep non-critical images lazy and default priority.
- Avoid preloading route documents or below-fold media.

### Before: Late Image Discovery

```tsx
// The browser cannot request this image until JS has loaded and rendered the component.
export function Hero() {
    return (
        <section className="hero">
            <img src="/hero.avif" alt="Clinic interior" className="heroImage" />
        </section>
    );
}
```

Impact:

- LCP load delay increases because the image is discovered late.
- The browser may assign normal priority even though the image is above the fold.
- If the image lacks intrinsic dimensions, this can also create CLS.

### After: Early Discovery And High Priority

```tsx
// app/layout.tsx or a route-specific head component
<link
    rel="preload"
    href="/hero.avif"
    as="image"
    type="image/avif"
    fetchPriority="high"
/>
```

```tsx
import Image from 'next/image';

export function Hero() {
    return (
        <section className="hero">
            <Image
                src="/hero.avif"
                alt="Clinic interior"
                width={1600}
                height={900}
                sizes="100vw"
                priority
                fetchPriority="high"
                className="heroImage"
            />
        </section>
    );
}
```

Impact:

- LCP load delay drops because the image is discovered during HTML parsing.
- LCP load time improves when the correct responsive candidate is selected.
- CLS is protected because width and height define the intrinsic aspect ratio.

### Fonts And Text LCP

If LCP is a headline, the image preload will not help. Text LCP is usually limited by CSS, font loading, and main-thread render delay.

### Before: Runtime Font Load And Layout Swap

```tsx
// Avoid injecting a render-critical font from a client component.
useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.example.com/luxury-font.css';
    document.head.appendChild(link);
}, []);
```

Impact:

- The headline may render late or swap after first paint.
- Font metric mismatch can shift the headline and nearby CTA.
- The browser cannot preload the font because it is discovered after hydration.

### After: Server Font Setup

```tsx
import { Lato } from 'next/font/google';

export const bodyFont = Lato({
    subsets: ['latin', 'latin-ext'],
    weight: ['400', '700', '900'],
    display: 'swap',
    preload: true,
    variable: '--font-body',
});
```

```tsx
<body className={bodyFont.variable}>
    {children}
</body>
```

Impact:

- Critical font files are emitted from the server render path.
- `display: swap` prevents invisible text.
- Using stable fallback metrics and avoiding late font injection reduces text-related CLS.

### LCP Delivery Checklist

- The LCP candidate exists in server-rendered HTML.
- The LCP image has `width`, `height`, `sizes`, and high priority.
- Only one or two truly critical assets are preloaded.
- Critical CSS needed for the hero is inline or in the first stylesheet.
- Below-fold 3D, analytics replay, galleries, and carousels are deferred.
- Avoid animating or hiding the LCP element with long opacity delays.

## 2. Layout Stability (CLS)

Cumulative Layout Shift measures unexpected visible movement. The browser penalizes shifts that happen without recent user input. Premium interfaces can still be visually rich, but every above-the-fold element needs a predictable box before its final content arrives.

### Common Layout Shift Culprits

- Images without `width` and `height`.
- `fill` images whose parent has no fixed dimensions or aspect ratio.
- Iframes and embeds without reserved height.
- Ads, chat widgets, banners, consent bars, or announcement bars inserted above content.
- Dynamic menus and skeletons whose fallback geometry does not match the final component.
- Font swaps with different metrics.
- Text that changes after hydration, especially translated nav labels.
- Collapsible headers that change padding, height, or margin after first paint.

### Images

### Before: No Intrinsic Geometry

```tsx
<img src="/doctor.jpg" alt="Doctor portrait" className="rounded-3xl" />
```

Impact:

- The browser does not know how much space to reserve before the image loads.
- Content below the image moves when the image dimensions are known.
- CLS increases, especially on slow networks.

### After: Explicit Dimensions

```tsx
<img
    src="/doctor.jpg"
    alt="Doctor portrait"
    width={960}
    height={1200}
    className="h-auto w-full rounded-3xl"
/>
```

Impact:

- The browser reserves the correct aspect ratio immediately.
- Image load no longer pushes text or CTA elements.
- CLS stays near zero while preserving visual quality.

### Responsive Fill Images

### Before: Fill Without Reserved Parent

```tsx
<div className="relative w-full">
    <Image src="/procedure.avif" alt="Procedure room" fill />
</div>
```

Impact:

- The parent has no height before CSS or content resolves.
- The image may collapse to zero height and expand later.

### After: Aspect Ratio Parent

```tsx
<div className="relative aspect-[16/9] w-full overflow-hidden rounded-3xl">
    <Image
        src="/procedure.avif"
        alt="Procedure room"
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        className="object-cover"
    />
</div>
```

Impact:

- The parent reserves stable space before the image loads.
- `sizes` prevents overfetching and supports faster LCP for above-the-fold cards.
- CLS is avoided because final content fits the reserved box.

### Iframes And Embeds

### Before: Late Height

```tsx
<iframe src="https://maps.example.com/embed" title="Clinic map" />
```

Impact:

- The iframe has UA-default dimensions or no meaningful reserved space.
- Map or video content pushes surrounding layout after load.

### After: Reserved Embed Slot

```tsx
<div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl">
    <iframe
        src="https://maps.example.com/embed"
        title="Clinic map"
        loading="lazy"
        className="absolute inset-0 h-full w-full border-0"
    />
</div>
```

Impact:

- The embed's final footprint is known before the network request completes.
- Lazy loading protects LCP and main-thread work when the embed is below the fold.
- CLS is avoided because the iframe paints into a preallocated slot.

### Ad, Promo, And Dynamic Slots

### Before: Injecting A Slot Above Content

```tsx
{showPromo && <PromoBanner />}
<main>{children}</main>
```

Impact:

- If `showPromo` becomes true after hydration, the page content is pushed down.
- CLS rises even if the banner animation itself is smooth.

### After: Reserve The Slot

```tsx
<div className="min-h-[72px]" aria-live="polite">
    {showPromo ? <PromoBanner /> : null}
</div>
<main>{children}</main>
```

Impact:

- The layout reserves the maximum expected banner height.
- Rendering the banner changes pixels inside the slot, not the page geometry.
- CLS remains stable.

### Dynamic Menus And Skeletons

### Before: Short Loading Fallback

```tsx
const Menu = dynamic(() => import('./Menu'), {
    loading: () => <div className="h-12 rounded-2xl bg-white/50" />,
});
```

Impact:

- The fallback is much shorter than the hydrated menu.
- Opening the menu on a slow connection creates a jump when the real panel arrives.

### After: Geometry-Matched Fallback

```tsx
function MenuFallback({ itemCount }: { itemCount: number }) {
    return (
        <div className="rounded-2xl px-2 py-6">
            {Array.from({ length: itemCount }).map((_, index) => (
                <div key={index} className="mb-3 h-[52px] rounded-full bg-white/50" />
            ))}
            <div className="mx-6 pt-4">
                <div className="mb-5 h-px bg-white/30" />
                <div className="h-[52px] rounded-full bg-white/45" />
            </div>
        </div>
    );
}
```

Impact:

- The fallback height approximates the final menu height.
- The dynamic component can hydrate without a visible size jump.
- CLS and perceived instability are reduced.

## 3. Rendering Performance

The browser turns HTML, CSS, and images into pixels through a pipeline:

1. Parse HTML into the DOM.
2. Parse CSS into the CSSOM.
3. Combine DOM and CSSOM into the render tree.
4. Layout calculates geometry.
5. Paint fills pixels for backgrounds, borders, shadows, text, and images.
6. Composite combines layers on the GPU.

Smooth animation depends on which pipeline stages change each frame.

- Layout-triggering changes force geometry recalculation.
- Paint-triggering changes redraw pixels.
- Composite-only changes can often run on the GPU without layout or paint.

### Property Cost Guide

| Avoid animating for high-frequency motion | Prefer for motion |
| --- | --- |
| `width`, `height` | `transform: scale()` |
| `top`, `right`, `bottom`, `left` | `transform: translate()` |
| `margin`, `padding` | `transform` on an inner wrapper |
| `font-size`, `font-weight`, `line-height` | `opacity`, color, underline scale |
| `border-width` | `box-shadow` opacity on a pseudo layer |
| `filter`, heavy `backdrop-filter` | precomposed overlay opacity |

`filter` and `backdrop-filter` can be GPU-assisted in some browsers, but they are expensive because the browser must sample pixels behind the element. Use them deliberately and avoid stacking many blurred surfaces in the same viewport.

### Before: Layout-Triggering Menu Animation

```tsx
function Drawer({ open }: { open: boolean }) {
    return (
        <aside
            className="fixed top-0 h-screen w-80 transition-[left] duration-300"
            style={{ left: open ? 0 : -320 }}
        >
            Menu
        </aside>
    );
}
```

Impact:

- `left` changes layout on every animation frame.
- Other fixed or positioned elements may be recalculated.
- Long frames create visible jank and can worsen INP.

### After: Compositor-Friendly Transform

```tsx
function Drawer({ open }: { open: boolean }) {
    return (
        <aside
            className="fixed top-0 h-screen w-80 transition-transform duration-300 will-change-transform"
            style={{ transform: open ? 'translate3d(0, 0, 0)' : 'translate3d(-100%, 0, 0)' }}
        >
            Menu
        </aside>
    );
}
```

Impact:

- The drawer's geometry is stable.
- The browser can move the layer in the compositor.
- Animation smoothness improves and the main thread has more room for input.

### Before: Expanding Card Width

```tsx
<article className="w-72 transition-[width] duration-300 hover:w-80">
    <h3>Procedure</h3>
</article>
```

Impact:

- The card changes layout.
- Neighboring cards must reflow.
- If this happens near the viewport during load, it can contribute to CLS.

### After: Transform Scale On A Stable Box

```tsx
<article className="w-72">
    <div className="origin-center rounded-3xl transition-transform duration-300 hover:scale-[1.03]">
        <h3>Procedure</h3>
    </div>
</article>
```

Impact:

- The outer layout box remains stable.
- The visual enlargement is handled by transform.
- CLS is protected and hover remains premium.

### Before: Font Weight Hover Transition

```tsx
<span className="transition-[font-weight,color] duration-300 hover:font-black">
    Services
</span>
```

Impact:

- Animating font weight can alter glyph metrics and line boxes.
- The browser may recalculate layout across the nav row.
- Hover can feel janky on low-end devices.

### After: Stable Text, Composited Underline

```tsx
<span className="transition-colors duration-300 hover:text-beige-ebony">
    Services
</span>
<span className="block h-px origin-center scale-x-0 transition-transform duration-300 group-hover:scale-x-100" />
```

Impact:

- Text geometry stays stable during the transition.
- The underline uses `transform: scaleX()`, which is compositor-friendly.
- The visual affordance remains rich without layout work.

### Rendering Checklist

- Animate `transform` and `opacity` for high-frequency transitions.
- Do not animate `height`, `width`, `top`, `left`, `margin`, or `padding`.
- Keep the LCP element visible quickly; avoid long entrance animations on it.
- Use `will-change` sparingly and remove it when not needed.
- Reserve layout with `aspect-ratio`, `min-height`, or explicit dimensions.
- Limit stacked blur and shadow layers above the fold.
- Honor `prefers-reduced-motion` for heavy animations.

## AMC Application Notes

For the current marketing homepage:

- `/Napis.svg` is preloaded at the root and the header wordmark has explicit dimensions.
- `SmartImage` should map critical or priority images to high fetch priority so the hero mark receives both Next.js preload behavior and a browser priority hint.
- Mobile menu fallbacks should reserve menu-shaped space before the dynamic menu chunk is ready.
- Header hover effects should rely on transform, opacity, color, and underline scale rather than font-weight animation.

These changes target lower LCP load delay, lower LCP render delay, near-zero CLS, and smoother interaction frames while keeping the premium glass and motion language intact.
