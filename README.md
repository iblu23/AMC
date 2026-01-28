# Art Medical Center - Website

> Modern, accessible, and performant medical center website built with React, TypeScript, and Vite.

[![Performance](https://img.shields.io/badge/Lighthouse-95%2B-brightgreen)](https://developers.google.com/web/tools/lighthouse)
[![Accessibility](https://img.shields.io/badge/WCAG-AA-blue)](https://www.w3.org/WAI/WCAG2AA-Conformance)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue)](https://www.typescriptlang.org/)

## 🚀 Features

### Core Features
- **Multi-language Support** - Polish, English, and German (i18next)
- **Responsive Design** - Mobile-first approach with TailwindCSS
- **Performance Optimized** - Code splitting, lazy loading, image optimization
- **SEO Optimized** - Meta tags, structured data (JSON-LD), Open Graph
- **Accessibility (a11y)** - WCAG 2.1 AA compliant with ARIA roles
- **Error Tracking** - Sentry integration for production monitoring
- **Analytics** - Vercel Analytics and Speed Insights

### Technical Features
- **Service Worker** - Offline support and advanced caching strategies
- **Network Optimization** - Request batching, debouncing, retry logic
- **Performance Monitoring** - Web Vitals tracking (FCP, LCP, CLS, FID, INP)
- **Type Safety** - Full TypeScript coverage
- **Testing** - Vitest + React Testing Library
- **CI/CD** - GitHub Actions for automated testing and deployment

## 📋 Table of Contents

- [Quick Start](#quick-start)
- [Architecture](#architecture)
- [Accessibility](#accessibility)
- [SEO & Metadata](#seo--metadata)
- [Performance](#performance)
- [Caching Strategy](#caching-strategy)
- [Network Optimization](#network-optimization)
- [Observability](#observability)
- [Development](#development)
- [Deployment](#deployment)
- [Contributing](#contributing)

## 🏃 Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/amc-website-vision.git
cd amc-website-vision

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Start development server
npm run dev
```

Visit `http://localhost:5173` to see the application.

### Environment Variables

Create a `.env` file in the root directory:

```env
# Sentry Error Tracking (Optional)
VITE_SENTRY_DSN=your_sentry_dsn_here
VITE_SENTRY_ENVIRONMENT=production
VITE_ENABLE_ERROR_TRACKING=true

# App Version
VITE_APP_VERSION=1.0.0
```

## 🏗️ Architecture

### Project Structure

```
src/
├── components/          # React components
│   ├── __tests__/      # Component tests
│   └── icons/          # Icon components
├── pages/              # Page components (lazy loaded)
├── hooks/              # Custom React hooks
│   ├── useKeyboardNavigation.ts
│   ├── useFocusTrap.ts
│   └── useOptimizedScroll.ts
├── utils/              # Utility functions
│   ├── accessibility.ts
│   ├── structuredData.ts
│   ├── cache.ts
│   ├── networkOptimization.ts
│   ├── performance.ts
│   └── errorTracking.ts
├── lib/                # Third-party integrations
│   ├── queryClient.ts
│   └── sentry.ts
├── data/               # Static data
├── constants/          # App constants
└── i18n/              # Internationalization

public/
├── images/            # Static images
├── sw.js             # Service Worker
├── manifest.json     # PWA manifest
└── _headers          # HTTP headers configuration
```

### Tech Stack

- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 6
- **Styling**: TailwindCSS 3
- **Routing**: React Router 7
- **State Management**: TanStack Query (React Query)
- **Animations**: Framer Motion
- **i18n**: i18next + react-i18next
- **Testing**: Vitest + React Testing Library
- **Error Tracking**: Sentry
- **Analytics**: Vercel Analytics

## ♿ Accessibility

### WCAG 2.1 AA Compliance

The website implements comprehensive accessibility features:

#### Keyboard Navigation
- **Skip to main content** link for screen readers
- Full keyboard navigation support (Tab, Enter, Escape, Arrow keys)
- Focus trap in modals and overlays
- Visible focus indicators

#### ARIA Roles & Labels
- Semantic HTML5 elements
- Proper ARIA roles, labels, and descriptions
- Live regions for dynamic content announcements
- Screen reader-friendly navigation

#### Custom Hooks
```typescript
// Focus trap for modals
import { useFocusTrap } from '@/hooks/useFocusTrap';

// Keyboard navigation
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';

// Usage
const modalRef = useFocusTrap(isOpen);
useKeyboardNavigation({
  onEscape: closeModal,
  onEnter: submitForm,
});
```

#### Utilities
```typescript
import { announceToScreenReader } from '@/utils/accessibility';

// Announce to screen readers
announceToScreenReader('Form submitted successfully', 'polite');
```

### Testing Accessibility
```bash
# Run accessibility tests
npm run test

# Manual testing with screen readers:
# - macOS: VoiceOver (Cmd + F5)
# - Windows: NVDA or JAWS
# - Chrome: ChromeVox extension
```

## 🔍 SEO & Metadata

### Meta Tags & Open Graph

Each page uses the `SEO` component for comprehensive metadata:

```tsx
import { SEO } from '@/components/SEO';

<SEO
  title="Page Title"
  description="Page description for search engines"
  image="/images/og-image.jpg"
  type="website"
  canonical="https://artmedicalcenter.eu/page"
/>
```

### Structured Data (JSON-LD)

Implemented Schema.org structured data for better search engine understanding:

```typescript
import { 
  getOrganizationSchema,
  getMedicalBusinessSchema,
  getBreadcrumbSchema 
} from '@/utils/structuredData';

// Organization schema
const orgSchema = getOrganizationSchema();

// Medical business schema
const medicalSchema = getMedicalBusinessSchema();

// Breadcrumb navigation
const breadcrumbSchema = getBreadcrumbSchema([
  { name: 'Home', url: 'https://artmedicalcenter.eu' },
  { name: 'Services', url: 'https://artmedicalcenter.eu/zabiegi' },
]);
```

### Sitemap & Robots

- `public/sitemap.xml` - Auto-generated sitemap
- `public/robots.txt` - Search engine directives
- Canonical URLs on all pages
- hreflang tags for multi-language support

## ⚡ Performance

### Web Vitals Monitoring

Automatic tracking of Core Web Vitals:

- **FCP** (First Contentful Paint) - Target: < 1.8s
- **LCP** (Largest Contentful Paint) - Target: < 2.5s
- **FID** (First Input Delay) - Target: < 100ms
- **CLS** (Cumulative Layout Shift) - Target: < 0.1
- **TTFB** (Time to First Byte) - Target: < 800ms
- **INP** (Interaction to Next Paint) - Target: < 200ms

```typescript
import { performanceMonitor } from '@/utils/performance';

// Get all metrics
const metrics = performanceMonitor.getMetrics();

// Get navigation timing
const timing = performanceMonitor.getNavigationTiming();

// Measure function performance
import { measureFunction } from '@/utils/performance';

const result = await measureFunction('fetchData', async () => {
  return await api.getData();
});
```

### Optimization Techniques

1. **Code Splitting** - Route-based lazy loading
2. **Image Optimization** - WebP format, lazy loading, responsive images
3. **Bundle Optimization** - Vendor chunking, tree shaking
4. **CSS Optimization** - PurgeCSS, critical CSS inlining
5. **Font Loading** - font-display: swap, preload critical fonts

### Build Optimization

```bash
# Production build with optimizations
npm run build

# Analyze bundle size
npm run build -- --mode analyze

# Preview production build
npm run preview
```

## 💾 Caching Strategy

### HTTP Caching Headers

Configured in `public/_headers`:

- **HTML**: `max-age=0, must-revalidate` (always fresh)
- **Assets (JS/CSS/Images)**: `max-age=31536000, immutable` (1 year)
- **Fonts**: `max-age=31536000, immutable` (1 year)
- **Manifest**: `max-age=86400` (24 hours)
- **Service Worker**: `max-age=0, must-revalidate` (always fresh)

### Service Worker Caching

Two caching strategies implemented in `public/sw.js`:

1. **Cache First** - For static assets (images, fonts, CSS, JS)
2. **Network First** - For API calls and HTML pages

```javascript
// Service worker automatically handles:
// - Offline support
// - Background sync
// - Cache invalidation
// - Version management
```

### Storage Caching

```typescript
import { localCache, sessionCache } from '@/utils/cache';

// Local storage (persistent)
localCache.set('user-preferences', preferences);
const prefs = localCache.get('user-preferences');

// Session storage (temporary)
sessionCache.set('form-data', formData);
const data = sessionCache.get('form-data');

// Memory cache (fastest, in-memory)
import { setToMemoryCache, getFromMemoryCache } from '@/utils/cache';
```

## 🌐 Network Optimization

### Request Debouncing & Throttling

```typescript
import { debounce, throttle } from '@/utils/networkOptimization';

// Debounce search input (waits for user to stop typing)
const debouncedSearch = debounce(searchFunction, 300);

// Throttle scroll handler (limits execution rate)
const throttledScroll = throttle(scrollHandler, 100);
```

### Retry Logic with Exponential Backoff

```typescript
import { withRetry } from '@/utils/networkOptimization';

const data = await withRetry(
  () => fetch('/api/data').then(r => r.json()),
  {
    maxRetries: 3,
    delay: 1000,
    backoff: true,
    onRetry: (attempt, error) => {
      console.log(`Retry attempt ${attempt}:`, error);
    }
  }
);
```

### Request Batching

```typescript
import { batchRequests } from '@/utils/networkOptimization';

const results = await batchRequests(items, {
  batchSize: 10,
  delay: 100,
  processBatch: async (batch) => {
    return await api.processMultiple(batch);
  }
});
```

### Request Queue

```typescript
import { createRequestQueue } from '@/utils/networkOptimization';

const queue = createRequestQueue();

// Add requests to queue (processed sequentially)
queue.add(() => api.request1());
queue.add(() => api.request2());
queue.add(() => api.request3());
```

## 📊 Observability

### Error Tracking (Sentry)

Production error tracking with Sentry:

```typescript
import { captureException, captureMessage } from '@/utils/errorTracking';

try {
  // Your code
} catch (error) {
  captureException(error, {
    tags: { feature: 'contact-form' },
    extra: { formData },
    user: { id: userId }
  });
}

// Log messages
captureMessage('Important event occurred', 'info');
```

### Performance Monitoring

```typescript
import { markPerformance, measurePerformance } from '@/utils/performance';

// Mark start and end points
markPerformance('data-fetch-start');
await fetchData();
markPerformance('data-fetch-end');

// Measure duration
const duration = measurePerformance(
  'data-fetch',
  'data-fetch-start',
  'data-fetch-end'
);
```

### Analytics Integration

- **Vercel Analytics** - Page views, user behavior
- **Vercel Speed Insights** - Real user performance metrics
- **Custom Events** - Track specific user interactions

## 🛠️ Development

### Available Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build           # Production build
npm run preview         # Preview production build

# Testing
npm run test            # Run tests
npm run test:ui         # Run tests with UI
npm run test:coverage   # Generate coverage report

# Code Quality
npm run lint            # Run ESLint
npm run lint:fix        # Fix ESLint errors
npm run format          # Format with Prettier
npm run format:check    # Check formatting

# Storybook
npm run storybook       # Start Storybook
npm run build-storybook # Build Storybook

# Image Optimization
npm run optimize-images # Optimize images in Gallery/
```

### Code Style

- **ESLint** - TypeScript and React best practices
- **Prettier** - Consistent code formatting
- **Husky** - Pre-commit hooks for linting and formatting
- **lint-staged** - Run linters on staged files only

### Testing Strategy

```typescript
// Component testing
import { render, screen } from '@testing-library/react';
import { Contact } from './Contact';

test('renders contact form', () => {
  render(<Contact />);
  expect(screen.getByRole('form')).toBeInTheDocument();
});

// Hook testing
import { renderHook } from '@testing-library/react';
import { useKeyboardNavigation } from './useKeyboardNavigation';
```

## 🚀 Deployment

### Vercel (Recommended)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Production deployment
vercel --prod
```

### Build Configuration

The project is optimized for production with:
- Minification (Terser)
- Tree shaking
- Code splitting
- Asset optimization
- Source map generation (disabled in production)

### Environment Setup

1. Set environment variables in Vercel dashboard
2. Configure custom domain
3. Enable HTTPS (automatic with Vercel)
4. Set up preview deployments for PRs

## 📈 Performance Benchmarks

Current Lighthouse scores (target):

- **Performance**: 95+
- **Accessibility**: 100
- **Best Practices**: 100
- **SEO**: 100

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Commit Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add new feature
fix: fix bug
docs: update documentation
style: format code
refactor: refactor code
test: add tests
chore: update dependencies
```

## 📝 License

This project is proprietary and confidential.

## 🙏 Acknowledgments

- Design inspiration from modern medical websites
- Icons from [Lucide](https://lucide.dev/)
- Fonts from Google Fonts and CDN Fonts

## 📞 Support

For issues and questions:
- Email: contact@artmedicalcenter.eu
- Website: https://artmedicalcenter.eu

---

**Built with ❤️ by the AMC Development Team**
