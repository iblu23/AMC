# Text Rendering Diagnostic Guide — AMC-VISION

## Quick Diagnostic Commands (Browser DevTools)

### 1. Check computed text-rendering on any element
```js
// Run in DevTools Console on any page
document.querySelectorAll('*').forEach(el => {
  const computed = getComputedStyle(el).textRendering;
  if (computed !== 'auto') {
    console.log(`${el.tagName}.${el.className.split(' ')[0]} → text-rendering: ${computed}`);
  }
});
```

### 2. Count GPU compositor layers
```js
// Chrome DevTools → More Tools → Layers panel
// Or run this to estimate:
document.querySelectorAll('*').forEach(el => {
  const s = getComputedStyle(el);
  if (s.willChange !== 'auto' || s.transform !== 'none' || s.backfaceVisibility === 'hidden') {
    console.log(`GPU layer: ${el.tagName}.${el.className.split(' ')[0]}`, {
      willChange: s.willChange,
      transform: s.transform,
      backfaceVisibility: s.backfaceVisibility
    });
  }
});
```

### 3. Detect font-smoothing conflicts
```js
document.querySelectorAll('*').forEach(el => {
  const s = getComputedStyle(el);
  const fs = s.webkitFontSmoothing || s.getPropertyValue('-webkit-font-smoothing');
  if (fs && fs !== 'auto') {
    // Count unique sources
  }
});
```

### 4. Force text-rendering: auto (test hypothesis #1)
```js
// Paste in DevTools Console to test if glitches disappear
const style = document.createElement('style');
style.textContent = `
  *, *::before, *::after {
    text-rendering: auto !important;
    -webkit-font-smoothing: auto !important;
    -moz-osx-font-smoothing: auto !important;
  }
`;
document.head.appendChild(style);
```

### 5. Remove all GPU layers (test hypothesis #2)
```js
const style = document.createElement('style');
style.textContent = `
  *, *::before, *::after {
    transform: none !important;
    will-change: auto !important;
    backface-visibility: visible !important;
    -webkit-backface-visibility: visible !important;
  }
`;
document.head.appendChild(style);
```

### 6. Test with system fonts only (test hypothesis #4)
```js
const style = document.createElement('style');
style.textContent = `
  * {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
  }
`;
document.head.appendChild(style);
```

### 7. Disable backdrop-blur text fixes (test hypothesis #2)
```js
const style = document.createElement('style');
style.textContent = `
  [class*='backdrop-blur'] * {
    transform: none !important;
    backface-visibility: visible !important;
    -webkit-backface-visibility: visible !important;
  }
`;
document.head.appendChild(style);
```

---

## Testing Matrix

| Browser | OS | Zoom 100% | Zoom 110% | Zoom 125% | Zoom 150% | Font Weight 300 | Font Weight 400 | Font Weight 700 |
|---------|-----|-----------|-----------|-----------|-----------|-----------------|-----------------|-----------------|
| Chrome | Windows | | | | | | | |
| Chrome | macOS | | | | | | | |
| Chrome | Linux | | | | | | | |
| Brave | Windows | | | | | | | |
| Firefox | Windows | | | | | | | |
| Firefox | macOS | | | | | | | |
| Safari | macOS | | | | | | | |
| Safari | iOS | | | | | | | |
| Edge | Windows | | | | | | | |

### What to look for at each cell:
- [ ] Fuzzy/blurry text edges
- [ ] Text "jumping" or shifting on scroll
- [ ] Visible font swap (FOUT)
- [ ] Different rendering between static and hover states
- [ ] Text inside glassmorphic cards vs outside
- [ ] Thin font weights appearing too thin or disappearing

---

## Reproduction Strategy

### Step 1: Isolate the breakpoint
1. Open site at exactly 768px width (DevTools responsive mode)
2. Slowly resize from 769px → 767px
3. Watch for text re-rendering flash (the `optimizeSpeed` ↔ `optimizeLegibility` switch)

### Step 2: Isolate backdrop-blur containers
1. Find any glassmorphic card (e.g., About section, Service cards)
2. Compare text rendering inside vs outside the card
3. In DevTools Elements panel, toggle off the `[class*='backdrop-blur'] *` rule
4. If text improves → Root Cause #2 confirmed

### Step 3: Isolate GPU layers
1. Chrome → DevTools → More Tools → Layers
2. Count total layers (should be <50 for a page, likely 200+)
3. Toggle off `.gpu-accelerated` and `translateZ(0)` rules
4. If layer count drops and text improves → Root Cause #5 confirmed

### Step 4: Isolate font loading
1. DevTools → Network → filter by Font
2. Count font download requests (should be 1, may be 2-3 due to fontFix.ts)
3. Throttle to Slow 3G, hard refresh
4. Watch for double font swap

### Step 5: Confirm with Lighthouse
```bash
npx lighthouse https://artmedicalcenter-vision.vercel.app --only-categories=performance --chrome-flags="--headless" --output=json | jq '.audits["font-display"].score, .audits["layout-shift-elements"].score'
```
