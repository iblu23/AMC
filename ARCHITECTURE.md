# Architecture Overview

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        User Browser                          │
├─────────────────────────────────────────────────────────────┤
│  Service Worker (sw.js)                                      │
│  ├── Cache First Strategy (Static Assets)                   │
│  └── Network First Strategy (API/Dynamic Content)           │
├─────────────────────────────────────────────────────────────┤
│  React Application (SPA)                                     │
│  ├── React Router (Client-side routing)                     │
│  ├── TanStack Query (Data fetching & caching)              │
│  ├── Theme System (OKLCH-based Design Tokens)              │
│  │   ├── ThemeConfigContext (Global State)                 │
│  │   ├── themeEditorStore (Zustand - Fine-grained)         │
│  │   └── BroadcastChannel (Cross-tab Sync)                 │
│  ├── i18next (Internationalization)                         │
│  └── Framer Motion (Animations)                             │
├─────────────────────────────────────────────────────────────┤
│  Performance & Observability Layer                          │
│  ├── Performance Monitor (Web Vitals)                       │
│  ├── Error Tracker (Sentry)                                 │
│  └── Analytics (Vercel)                                     │
└─────────────────────────────────────────────────────────────┘
```

## Core Modules

### 0. Theme System Architecture (NEW - Critical)

**Location**: `src/contexts/ThemeConfigContext.tsx`, `src/utils/oklchStyleResolver.ts`, `src/utils/designTokenSync.ts`

**Purpose**: Unified design token system with OKLCH color space, draft/commit separation, and auto-derivation

**Key Components**:

#### State Management
- **ThemeConfigContext** (React Context) - Global theme state
  - `theme` - Committed theme (applied to site)
  - `draftTheme` - Draft theme (editor preview only)
  - `isEditMode` - Flag controlling write target
  - Draft/commit separation prevents accidental site changes

- **themeEditorStore** (Zustand) - Fine-grained editor controls
  - Prevents re-renders when adjusting individual sliders/pickers
  - Ephemeral state (not persisted)

#### Color System - OKLCH (Perceptually Uniform)
```typescript
// OKLCH color space for consistent brightness/saturation
interface OKLCHColor {
  l: number;  // Lightness (0-1)
  c: number;  // Chroma (saturation, 0-0.4)
  h: number;  // Hue (0-360)
}

// Auto-derivation chain
primary color → 
  ├─→ glowColor (lighten)
  ├─→ focusRing (saturate)
  ├─→ borderGlow (desaturate)
  └─→ premiumGradient (gradient stops)
```

**Why OKLCH over HSL/RGB**:
- Perceptually uniform (equal visual steps)
- Consistent brightness across hues
- Better color mixing
- WCAG AA compliance easier to maintain

#### Token Generation Pipeline
```
User edits theme
    ↓
designTokenSync.syncTokens()
    ├─→ deriveGlowFromPrimary()
    ├─→ deriveFocusRingFromPrimary()
    ├─→ deriveBorderGlowFromPrimary()
    ├─→ derivePremiumGradient()
    └─→ enforceWCAGContrast() (AA compliance)
    ↓
oklchStyleResolver.generateGlobalTokens()
    ├─→ OKLCH → HSL conversion
    ├─→ Generate --primary, --secondary, etc.
    ├─→ Generate --primary-rgb for rgba()
    └─→ Generate glow/line/effect tokens
    ↓
injectCSSVariables()
    └─→ <style> tag injection into document <head>
```

#### Cross-Tab Synchronization
- **BroadcastChannel** `amc-theme-orchestrator`
  - Syncs page/section/object selection between editor and preview
  - Syncs theme updates to iframe preview
  - Enables real-time multi-tab editing

#### Persistence Strategy
- **localStorage** - Committed theme only
  - Key: `amc-theme-config`
  - Version: `THEME_STORAGE_VERSION = 2` (cache busting)
- **Backend (PostgreSQL)** - Active preset sync
  - Table: `theme_presets`
  - 16 built-in presets + unlimited custom
  - Active preset endpoint: `/api/settings/theme-presets/active`

#### WCAG AA Auto-Enforcement
```typescript
enforceWCAGContrast(theme: ThemeConfig): ThemeConfig {
  // Light backgrounds → adjust text toward DEEP_EBONY_TAUPE
  // Ensure 4.5:1 contrast ratio (normal text)
  // Ensure 3:1 contrast ratio (large text)
  return adjustedTheme;
}
```

**Usage Pattern**:
```typescript
// In editor components
const { theme, updateTheme, commitDraftToSite } = useTheme();

// Update (writes to draft if in edit mode)
updateTheme({ 
  colors: { 
    ...theme.colors, 
    primary: newOklchColor 
  } 
});

// Commit to site
await commitDraftToSite();
```

**Critical Files** (NEVER delete):
- `src/contexts/ThemeConfigContext.tsx`
- `src/utils/oklchStyleResolver.ts`
- `src/utils/designTokenSync.ts`
- `src/types/theme.ts`
- `src/store/themeEditorStore.ts`

### 1. Accessibility Module

**Location**: `src/hooks/`, `src/utils/accessibility.ts`

**Purpose**: Ensure WCAG 2.1 AA compliance

**Components**:
- `useKeyboardNavigation` - Keyboard event handling
- `useFocusTrap` - Focus management in modals
- `announceToScreenReader` - Screen reader announcements
- `trapFocus` - Focus trapping utility

**Usage Pattern**:
```typescript
// In modal components
const modalRef = useFocusTrap(isOpen);

useKeyboardNavigation({
  onEscape: handleClose,
  onEnter: handleSubmit,
  enabled: isOpen
});
```

### 2. SEO & Metadata Module

**Location**: `src/components/SEO.tsx`, `src/utils/structuredData.ts`

**Purpose**: Search engine optimization and social media sharing

**Features**:
- Dynamic meta tags (Open Graph, Twitter Cards)
- Structured data (JSON-LD) for rich snippets
- Canonical URLs
- Multi-language support (hreflang)

**Schema Types**:
- Organization Schema
- Medical Business Schema
- Website Schema
- Breadcrumb Schema

**Usage Pattern**:
```typescript
import { SEO } from '@/components/SEO';
import { getMedicalBusinessSchema } from '@/utils/structuredData';

<SEO
  title="Our Services"
  description="Professional medical services"
  schema={getMedicalBusinessSchema()}
/>
```

### 3. Caching Module

**Location**: `src/utils/cache.ts`, `public/sw.js`

**Purpose**: Multi-layer caching for performance

**Cache Layers**:

1. **Memory Cache** (Fastest, volatile)
   - In-memory Map storage
   - No persistence
   - Cleared on page reload

2. **Session Storage** (Session-scoped)
   - Browser session storage
   - Cleared when tab closes
   - ~5MB limit

3. **Local Storage** (Persistent)
   - Browser local storage
   - Persists across sessions
   - ~5-10MB limit

4. **Service Worker Cache** (Network-level)
   - HTTP cache
   - Offline support
   - Configurable strategies

**Cache Strategies**:
```typescript
// Cache First - Static assets
// Network First - Dynamic content
// Stale While Revalidate - Background updates
```

### 4. Network Optimization Module

**Location**: `src/utils/networkOptimization.ts`

**Purpose**: Optimize network requests and reduce load

**Utilities**:

1. **Debouncing** - Delay execution until input stops
   ```typescript
   const debouncedSearch = debounce(search, 300);
   ```

2. **Throttling** - Limit execution frequency
   ```typescript
   const throttledScroll = throttle(handleScroll, 100);
   ```

3. **Retry Logic** - Exponential backoff for failed requests
   ```typescript
   await withRetry(fetchData, {
     maxRetries: 3,
     delay: 1000,
     backoff: true
   });
   ```

4. **Request Batching** - Batch multiple requests
   ```typescript
   await batchRequests(items, {
     batchSize: 10,
     processBatch: api.processMultiple
   });
   ```

5. **Request Queue** - Sequential request processing
   ```typescript
   const queue = createRequestQueue();
   queue.add(() => api.request());
   ```

### 5. Performance Monitoring Module

**Location**: `src/utils/performance.ts`

**Purpose**: Track and optimize performance metrics

**Metrics Tracked**:
- **FCP** (First Contentful Paint)
- **LCP** (Largest Contentful Paint)
- **FID** (First Input Delay)
- **CLS** (Cumulative Layout Shift)
- **TTFB** (Time to First Byte)
- **INP** (Interaction to Next Paint)

**Performance Observers**:
```typescript
class PerformanceMonitor {
  - Paint Observer (FCP)
  - LCP Observer
  - Layout Shift Observer (CLS)
  - First Input Observer (FID)
}
```

**Usage**:
```typescript
import { performanceMonitor, measureFunction } from '@/utils/performance';

// Automatic monitoring
const metrics = performanceMonitor.getMetrics();

// Manual measurement
const result = await measureFunction('operation', async () => {
  return await expensiveOperation();
});
```

### 6. Error Tracking Module

**Location**: `src/utils/errorTracking.ts`, `src/lib/sentry.ts`

**Purpose**: Capture and track errors in production

**Features**:
- Error logging with context
- Warning and info logging
- Sentry integration
- Error boundary support

**Error Levels**:
- `error` - Critical errors
- `warning` - Non-critical issues
- `info` - Informational messages

**Usage**:
```typescript
import { captureException, withErrorBoundary } from '@/utils/errorTracking';

try {
  await riskyOperation();
} catch (error) {
  captureException(error, {
    tags: { feature: 'payment' },
    extra: { userId, amount },
    user: { id: userId }
  });
}

// Wrap functions
const safeFunction = withErrorBoundary(unsafeFunction, context);
```

## Data Flow

### 1. Page Load Flow

```
User Request
    ↓
Service Worker Check
    ↓
Cache Hit? → Yes → Return Cached Response
    ↓ No
Network Request
    ↓
Server Response
    ↓
Cache Response
    ↓
Render React App
    ↓
Initialize Performance Monitoring
    ↓
Load Page Components (Lazy)
    ↓
Fetch Data (TanStack Query)
    ↓
Render Complete
```

### 2. Data Fetching Flow

```
Component Mount
    ↓
TanStack Query Check
    ↓
Cache Hit? → Yes → Return Cached Data
    ↓ No
Check Storage Cache
    ↓
Cache Hit? → Yes → Return & Revalidate
    ↓ No
Network Request
    ↓
Apply Retry Logic
    ↓
Success? → No → Error Tracking
    ↓ Yes
Cache in Multiple Layers
    ↓
Update UI
```

### 3. Error Handling Flow

```
Error Occurs
    ↓
Error Boundary Catches
    ↓
Log to Error Tracker
    ↓
Send to Sentry (Production)
    ↓
Display User-Friendly Message
    ↓
Attempt Recovery
```

## Performance Optimization Strategy

### 1. Build-Time Optimizations

- **Code Splitting**: Route-based lazy loading
- **Tree Shaking**: Remove unused code
- **Minification**: Terser for JS, cssnano for CSS
- **Bundle Analysis**: Identify large dependencies
- **Asset Optimization**: Image compression, WebP conversion

### 2. Runtime Optimizations

- **Lazy Loading**: Components, images, routes
- **Memoization**: React.memo, useMemo, useCallback
- **Virtual Scrolling**: For long lists
- **Debouncing/Throttling**: Event handlers
- **Request Batching**: Multiple API calls

### 3. Network Optimizations

- **HTTP/2**: Multiplexing, server push
- **CDN**: Static asset delivery
- **Compression**: Gzip/Brotli
- **Caching**: Multi-layer strategy
- **Preloading**: Critical resources

### 4. Rendering Optimizations

- **SSR/SSG**: (Future enhancement)
- **Critical CSS**: Inline above-fold styles
- **Font Loading**: font-display: swap
- **Image Loading**: Lazy, responsive, WebP
- **Animation**: GPU-accelerated (transform, opacity)

## Security Considerations

### HTTP Headers

Configured in `public/_headers`:

```
Content-Security-Policy: Restrict resource loading
X-Frame-Options: Prevent clickjacking
X-Content-Type-Options: Prevent MIME sniffing
Referrer-Policy: Control referrer information
Permissions-Policy: Restrict browser features
Strict-Transport-Security: Enforce HTTPS
```

### Input Validation

- Client-side validation with schemas
- Server-side validation (API)
- XSS prevention (DOMPurify)
- CSRF protection

### Data Protection

- No sensitive data in localStorage
- Secure cookie flags
- HTTPS-only in production
- Environment variable protection

## Scalability Considerations

### Current Scale

- **Users**: Thousands per day
- **Pages**: ~10 main pages
- **Assets**: Optimized images, fonts
- **API Calls**: Minimal, mostly static content

### Future Enhancements

1. **Server-Side Rendering (SSR)**
   - Improve SEO
   - Faster initial load
   - Better social media previews

2. **Static Site Generation (SSG)**
   - Pre-render pages at build time
   - CDN distribution
   - Near-instant page loads

3. **API Layer**
   - GraphQL for flexible queries
   - REST API for simple endpoints
   - WebSocket for real-time features

4. **Database Integration**
   - User accounts
   - Appointment booking
   - Content management

5. **Microservices**
   - Separate services for different features
   - Independent scaling
   - Better fault isolation

## Monitoring & Observability

### Metrics Collected

1. **Performance Metrics**
   - Web Vitals (FCP, LCP, CLS, FID, INP, TTFB)
   - Navigation timing
   - Resource timing
   - Custom performance marks

2. **Error Metrics**
   - JavaScript errors
   - Network errors
   - Unhandled promise rejections
   - Error rates and trends

3. **User Metrics**
   - Page views
   - User flows
   - Conversion rates
   - Bounce rates

4. **Business Metrics**
   - Contact form submissions
   - Appointment requests
   - Newsletter signups
   - Popular services

### Monitoring Tools

- **Vercel Analytics**: Page views, user behavior
- **Vercel Speed Insights**: Real user monitoring (RUM)
- **Sentry**: Error tracking and performance
- **Lighthouse CI**: Automated performance testing
- **Custom Monitoring**: Performance monitor class

## Testing Strategy

### Unit Tests

- Component logic
- Utility functions
- Custom hooks
- State management

### Integration Tests

- Component interactions
- API integration
- Form submissions
- Navigation flows

### E2E Tests

- User journeys
- Critical paths
- Cross-browser testing
- Accessibility testing

### Performance Tests

- Lighthouse CI
- Bundle size monitoring
- Load time benchmarks
- Web Vitals tracking

## Deployment Pipeline

```
Code Push
    ↓
GitHub Actions Trigger
    ↓
Run Tests (Vitest)
    ↓
Run Linters (ESLint, Prettier)
    ↓
Build Application (Vite)
    ↓
Run Lighthouse CI
    ↓
Deploy to Vercel Preview
    ↓
Manual Review
    ↓
Merge to Main
    ↓
Deploy to Production
    ↓
Monitor Performance
```

## Best Practices

### Code Organization

- Feature-based folder structure
- Consistent naming conventions
- Single responsibility principle
- DRY (Don't Repeat Yourself)

### Performance

- Lazy load non-critical resources
- Optimize images and assets
- Minimize bundle size
- Use production builds

### Accessibility

- Semantic HTML
- ARIA labels and roles
- Keyboard navigation
- Screen reader support

### SEO

- Meta tags on all pages
- Structured data
- Sitemap and robots.txt
- Fast page loads

### Security

- Input validation
- XSS prevention
- HTTPS only
- Secure headers

---

**Last Updated**: January 2026
**Version**: 1.0.0
