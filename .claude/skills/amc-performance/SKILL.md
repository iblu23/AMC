# AMC Performance Skill

**Specialized expertise in performance optimization for the AMC luxury medical platform**

## Scope

Applies to LCP, INP, FPS, bundle size, caching, and overall performance optimization for a premium medical website.

## Performance Targets

### Core Web Vitals
- **LCP (Largest Contentful Paint)**: < 1.8s (target 1.5s)
- **INP (Interaction to Next Paint)**: < 200ms (target 100ms)
- **CLS (Cumulative Layout Shift)**: < 0.1
- **FCP (First Contentful Paint)**: < 1.2s
- **TTI (Time to Interactive)**: < 3.8s

### Lighthouse Scores
- **Performance**: ≥ 90
- **Accessibility**: ≥ 95
- **Best Practices**: ≥ 90
- **SEO**: ≥ 90

### Frame Rate
- **Target**: 60fps locked
- **Minimum**: 45fps
- **3D Components**: 55fps (Premium mode)

## Performance Architecture

### 4-Tier Caching System
1. **HTTP Cache** - CDN edge caching (Vercel)
2. **Distributed Cache** - Redis for session/data
3. **Session Cache** - In-memory for requests
4. **Client Cache** - Browser storage

### Quality Modes
- **Premium**: 55fps, full effects
- **Balanced**: 45fps, reduced effects
- **Efficient**: 30fps, minimal effects
- **Survival**: 20fps, essential only

## Bundle Optimization

### Code Splitting
- **Route-based** - Automatic with Next.js App Router
- **Component-based** - Dynamic imports for heavy components
- **3D Components** - `dynamic(() => import(...), { ssr: false })`
- **Admin Components** - `React.lazy()` for dashboard

### Tree Shaking
- **Unused imports** - Eliminated automatically
- **Polyfills** - Only what's needed
- **Dependencies** - Audit and remove unused

### Bundle Analysis
```bash
# Analyze bundle size
npm run build
npx @next/bundle-analyzer

# Check for large dependencies
npx webpack-bundle-analyzer .next/static/chunks/
```

## Image Optimization

### Format Priority
1. **AVIF** - Modern, best compression
2. **WebP** - Wide support, good compression
3. **JPEG** - Fallback for older browsers

### Optimization Techniques
- **Responsive images** - `srcset` with proper sizes
- **Lazy loading** - `loading="lazy"` for below-fold
- **Priority loading** - `priority` for above-fold
- **Proper sizing** - Avoid layout shift

### Next.js Image Component
```tsx
import Image from 'next/image';

<Image
  src="/path/to/image.jpg"
  alt="Description"
  width={800}
  height={600}
  priority // Above fold
  placeholder="blur"
  blurDataURL="data:image/jpeg;base64,..."
/>
```

## Font Optimization

### Loading Strategy
- **`next/font`** - Optimized font loading
- **Display swap** - `font-display: swap`
- **Fallback fonts** - Metric-matched local fonts
- **Preload critical fonts** - `<link rel="preload">`

### Font Performance
```tsx
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});
```

## Server-Side Performance

### SSR/ISR Strategy
- **Static Generation** - When possible
- **ISR** - `revalidate` for dynamic content
- **SSR** - Only when necessary
- **Client Components** - Minimal

### Database Optimization
- **Connection pooling** - `pg` pool configuration
- **Query optimization** - Proper indexing
- **Prepared statements** - Query plan caching
- **Read replicas** - For scaling

### API Performance
```typescript
// Cache API responses
export const revalidate = 3600; // 1 hour

// Stream responses for large data
export async function GET() {
  const stream = new ReadableStream({
    async start(controller) {
      // Stream data
    }
  });
  
  return new Response(stream);
}
```

## Client-Side Performance

### React Optimization
- **Memoization** - `React.memo`, `useMemo`, `useCallback`
- **State management** - Avoid unnecessary re-renders
- **Effect cleanup** - Prevent memory leaks
- **Virtualization** - For long lists

### Animation Performance
- **CSS transforms** - Use GPU acceleration
- **Will-change** - Hint for animations
- **Reduced motion** - Respect user preferences
- **60fps animations** - Use `requestAnimationFrame`

```tsx
// Performance-optimized animation
const prefersReducedMotion = useReducedMotion();

const animation = prefersReducedMotion 
  ? {} 
  : {
      initial: { opacity: 0, y: 20 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.3 }
    };
```

## Monitoring & Measurement

### Performance Budgets
- **JavaScript**: < 100KB gzipped per page
- **CSS**: < 50KB gzipped per page
- **Images**: Optimized per viewport
- **Fonts**: < 200KB total

### Real User Monitoring
- **Web Vitals** - Built-in Next.js support
- **Sentry** - Performance monitoring
- **Vercel Analytics** - Real metrics
- **Custom metrics** - Business-specific KPIs

### Lab Testing
```bash
# Lighthouse CI
npm run lighthouse

# WebPageTest
npx webpagetest test https://example.com

# Bundle analysis
npm run analyze
```

## Common Performance Issues

### Layout Shift
- **Reserve space** - For dynamic content
- **Skeleton loading** - Maintain layout
- **Proper image dimensions** - Prevent reflow
- **Font display swap** - Avoid FOUT/FOIT

### Long Tasks
- **Code splitting** - Reduce main thread work
- **Web Workers** - Off heavy computation
- **Time slicing** - Break up long operations
- **Idle callbacks** - Use `requestIdleCallback`

### Memory Leaks
- **Event listeners** - Cleanup on unmount
- **Intervals** - Clear properly
- **Closures** - Avoid circular references
- **Observer patterns** - Unsubscribe

## Performance Tools

### Development Tools
- **Chrome DevTools** - Performance tab
- **Lighthouse** - Auditing
- **React DevTools** - Profiler
- **Bundle analyzer** - Size analysis

### Production Tools
- **Sentry** - Error and performance
- **Vercel Analytics** - Real metrics
- **WebPageTest** - Detailed analysis
- **SpeedCurve** - Continuous monitoring

## Optimization Checklist

### Before Deploy
- [ ] Bundle size analyzed
- [ ] Images optimized
- [ ] Fonts loaded efficiently
- [ ] Critical CSS inlined
- [ ] Lazy loading implemented
- [ ] Caching strategy configured
- [ ] Performance budget met

### After Deploy
- [ ] Core Web Vitals monitored
- [ ] Real user data collected
- [ ] Performance regressions detected
- [ ] Optimization opportunities identified
- [ ] Budget adjustments made

## Emergency Performance Fixes

### Critical Issues
1. **Bundle too large** - Aggressive code splitting
2. **Slow API calls** - Add caching, optimize queries
3. **Layout shift** - Add skeleton states
4. **Long tasks** - Break up with `setTimeout`

### Quick Wins
- **Image compression** - Immediate gains
- **Font optimization** - Reduce FOUT
- **CSS minification** - Smaller bundles
- **Enable compression** - Server-level

---

**Remember**: Performance is a feature. Monitor continuously, optimize incrementally, and always measure the impact of changes.
