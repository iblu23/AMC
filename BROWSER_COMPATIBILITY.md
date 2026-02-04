# Browser Compatibility Guide

## Supported Browsers

This website is fully optimized for all major browsers including privacy-focused browsers like Brave.

### Desktop Browsers
- **Chrome**: Version 87+
- **Brave**: Version 1.20+ (Chromium 87+)
- **Firefox**: Version 78+
- **Safari**: Version 13+
- **Edge**: Version 88+ (Chromium-based)
- **Opera**: Version 73+
- **Vivaldi**: Latest versions (Chromium-based)
- **Arc**: Latest versions (Chromium-based)

### Mobile Browsers
- **iOS Safari**: Version 13+
- **Chrome Mobile**: Version 87+
- **Firefox Mobile**: Version 78+
- **Samsung Internet**: Version 14+
- **Brave Mobile**: Latest versions
- **Edge Mobile**: Latest versions

## Chromium-Based Browser Compatibility

Brave, Edge, Opera, Vivaldi, Arc, and Samsung Internet all use the Chromium rendering engine (Blink). Our optimizations for Chrome automatically apply to all these browsers:

### Brave Browser Specific
- **Detection**: We detect Brave using the `navigator.brave` API
- **Privacy**: Strict referrer policy enabled by default
- **Shields Compatibility**: All CSS and JS work with Brave Shields enabled
- **Ad Blocker**: No ads or tracking scripts that would be blocked

## Optimizations Implemented

### 1. CSS Compatibility

#### Vendor Prefixes
- ✅ `-webkit-backdrop-filter` for Safari/older Chrome
- ✅ `-webkit-background-clip` for gradient text
- ✅ `-webkit-transform-style` for 3D transforms
- ✅ `-webkit-perspective` for 3D effects
- ✅ `-webkit-font-smoothing` for text rendering
- ✅ `-moz-osx-font-smoothing` for Firefox
- ✅ `-webkit-overflow-scrolling` for iOS momentum scrolling
- ✅ `-webkit-tap-highlight-color` for touch feedback
- ✅ `-webkit-fill-available` for Safari viewport fix

#### Browser-Specific Fallbacks
- ✅ Firefox backdrop-filter solid color fallback
- ✅ Safari position sticky with `-webkit-sticky`
- ✅ Edge smooth scroll polyfill
- ✅ Gradient text fallback for unsupported browsers

### 2. Performance Optimizations

#### GPU Acceleration
- ✅ `translateZ(0)` hints for Chromium browsers
- ✅ `backface-visibility: hidden` for paint optimization
- ✅ `will-change` property for known animations
- ✅ Hardware-accelerated compositing layers

#### Animation Performance
- ✅ RequestAnimationFrame throttling
- ✅ Passive event listeners for scroll
- ✅ Reduced motion media query support
- ✅ Mobile-specific animation simplification

#### Loading Performance
- ✅ Code splitting by vendor chunks
- ✅ Lazy loading for heavy components
- ✅ Preconnect to critical origins
- ✅ Font display swap for faster paint

### 3. Mobile-Specific Fixes

#### iOS Safari
- ✅ Viewport height fix (`-webkit-fill-available`)
- ✅ Momentum scrolling (`-webkit-overflow-scrolling: touch`)
- ✅ Tap highlight removal
- ✅ Touch callout prevention
- ✅ Format detection disabled

#### Android Chrome/Brave
- ✅ Viewport-fit=cover for notched devices
- ✅ Touch target sizes (44px minimum)
- ✅ Overscroll behavior control
- ✅ Touch action optimization

### 4. Accessibility

#### Motion Preferences
- ✅ `prefers-reduced-motion` media query
- ✅ Animations disabled when requested
- ✅ Smooth scroll disabled when requested

#### Visual Preferences
- ✅ `prefers-contrast: more` support
- ✅ `prefers-reduced-transparency` support
- ✅ `forced-colors` (Windows High Contrast) support
- ✅ `prefers-color-scheme: dark` support

### 5. Build Configuration
- ✅ Autoprefixer via PostCSS
- ✅ Browserslist targeting (covers 95%+ of users)
- ✅ ES2020 target for modern browsers
- ✅ CSS minification with lightningcss
- ✅ Module preload polyfill

## Browser Detection Utilities

### Available Functions

```typescript
import {
    // Browser Detection
    isSafari,
    isFirefox,
    isChrome,
    isChromium,     // All Chromium browsers (Chrome, Brave, Edge, Opera)
    isBrave,        // Async - uses navigator.brave API
    isBraveSync,    // Sync - checks for navigator.brave
    isEdge,
    isOpera,
    isIOS,
    isAndroid,
    isMobile,
    isTouchDevice,
    
    // CSS Feature Detection
    supportsBackdropFilter,
    supportsGrid,
    supportsFlexGap,
    supportsContainerQueries,
    supportsHasSelector,
    supportsCSSProperty,
    supportsAspectRatio,
    supportsColorMix,
    
    // Media Format Detection
    supportsWebP,
    supportsAVIF,
    
    // User Preferences
    prefersReducedMotion,
    prefersDarkMode,
    prefersHighContrast,
    prefersReducedTransparency,
    
    // Viewport Utilities
    getViewportHeight,
    getViewportWidth,
    isHighDPI,
    
    // Comprehensive Info
    getBrowserInfo,
    getBrowserName,
} from '@/utils/browserDetection';
```

### Usage Examples

```typescript
// Check for Brave browser
const isBraveBrowser = await isBrave();
if (isBraveBrowser) {
    console.log('Running on Brave!');
}

// Get all browser info at once
const browserInfo = getBrowserInfo();
console.log('Browser:', getBrowserName());
console.log('Is Chromium:', browserInfo.isChromium);
console.log('Supports backdrop filter:', browserInfo.supportsBackdropFilter);
```

## CSS Utility Classes

### GPU Acceleration
```css
.transform-gpu     /* Force GPU acceleration */
.perspective-container  /* 3D container setup */
.smooth-transition /* Cross-browser smooth transitions */
```

### Layout Helpers
```css
.flex-center   /* Cross-browser flexbox centering */
.sticky-top    /* Cross-browser sticky positioning */
```

### Animation Helpers
```css
.animate-fadeIn  /* Vendor-prefixed fade animation */
```

## Testing Checklist

### Desktop Testing
- [ ] Chrome/Brave - Verify all animations and transitions
- [ ] Firefox - Check backdrop-filter fallbacks
- [ ] Safari - Test 100vh and sticky positioning
- [ ] Edge - Verify smooth scrolling

### Mobile Testing
- [ ] iOS Safari - Test viewport behavior on notched devices
- [ ] Chrome/Brave Mobile - Verify touch interactions
- [ ] Firefox Mobile - Check scrollbar styling
- [ ] Samsung Internet - Test on Samsung devices

### Accessibility Testing
- [ ] Enable reduced motion and verify
- [ ] Test with high contrast mode
- [ ] Verify keyboard navigation
- [ ] Test with screen readers

## Known Limitations

1. **Internet Explorer**: Not supported (EOL browser)
2. **Opera Mini**: Not supported (limited JavaScript)
3. **Backdrop Filter Firefox**: Uses solid background fallback (Firefox < 103)
4. **Container Queries**: Not supported in older browsers

## Troubleshooting

### Issue: Animations janky on Brave
**Solution**: Brave may have more aggressive resource management. Our GPU acceleration hints help mitigate this.

### Issue: Backdrop blur not working
**Solution**: 
- Firefox: Uses solid background fallback
- Older browsers: Uses opaque background

### Issue: Viewport height issues on iOS
**Solution**: Already handled with `-webkit-fill-available` and viewport-fit.

### Issue: Gradient text not showing
**Solution**: Fallback to solid primary color for unsupported browsers.

## Print Styles

Print-friendly styles are automatically applied:
- Backgrounds simplified for ink saving
- Animations disabled
- Layout optimized for paper

## Future Improvements

- [ ] Service Worker for offline support
- [ ] AVIF image format with fallbacks
- [ ] Container Queries with fallbacks
- [ ] View Transitions API when widely supported
