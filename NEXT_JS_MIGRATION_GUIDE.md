# Next.js Migration Guide

## Overview

This guide outlines the path to migrate the Art Medical Center website from Vite + React to Next.js for improved SEO, performance, and developer experience.

## Why Next.js?

### Benefits
1. **Server-Side Rendering (SSR)**: Better SEO and faster initial page loads
2. **Static Site Generation (SSG)**: Pre-render pages at build time
3. **Incremental Static Regeneration (ISR)**: Update static content without full rebuilds
4. **Built-in API Routes**: Serverless functions without separate backend
5. **Automatic Code Splitting**: Better performance out of the box
6. **Image Optimization**: Built-in `next/image` component
7. **File-based Routing**: Simpler routing structure
8. **Better TypeScript Support**: Enhanced type checking and IntelliSense

### Trade-offs
1. **Migration Effort**: High - requires significant refactoring
2. **Learning Curve**: Team needs Next.js expertise
3. **Build Complexity**: More complex than Vite
4. **Vendor Lock-in**: Optimized for Vercel (though works elsewhere)

## Current Architecture

```
Vite + React SPA
├── Client-side routing (React Router)
├── Client-side rendering only
├── Separate API endpoints (Vercel serverless)
├── Manual code splitting (lazy loading)
└── Vite build optimization
```

## Target Architecture

```
Next.js 14+ (App Router)
├── File-based routing
├── Server + Client components
├── Built-in API routes
├── Automatic code splitting
└── Next.js build optimization
```

## Migration Steps

### Phase 1: Preparation (1-2 days)

1. **Audit Current Application**
   - [ ] List all routes
   - [ ] Identify client-only components
   - [ ] Document API endpoints
   - [ ] Review third-party integrations

2. **Set Up Next.js Project**
   ```bash
   npx create-next-app@latest amc-nextjs --typescript --tailwind --app
   ```

3. **Configure Next.js**
   ```typescript
   // next.config.js
   /** @type {import('next').NextConfig} */
   const nextConfig = {
     images: {
       domains: ['artmedicalcenter.pl'],
     },
     i18n: {
       locales: ['pl', 'en', 'de'],
       defaultLocale: 'pl',
     },
   }
   module.exports = nextConfig
   ```

### Phase 2: Routing Migration (2-3 days)

#### Current React Router Structure
```typescript
// src/App.tsx
<Routes>
  <Route path="/" element={<Home />} />
  <Route path="/nasze-centrum" element={<OurCenter />} />
  <Route path="/zespol" element={<StaffPage />} />
  // ... more routes
</Routes>
```

#### Next.js App Router Structure
```
app/
├── page.tsx                    // Home (/)
├── nasze-centrum/
│   └── page.tsx               // Our Center
├── zespol/
│   └── page.tsx               // Staff
├── zabiegi/
│   └── page.tsx               // Procedures
├── dla-pacjentow/
│   └── page.tsx               // For Patients
├── cennik/
│   └── page.tsx               // Price List
├── aktualnosci/
│   └── page.tsx               // News
├── galeria/
│   └── page.tsx               // Gallery
├── kontakt/
│   └── page.tsx               // Contact
└── layout.tsx                 // Root layout
```

#### Migration Pattern
```typescript
// Before (Vite + React Router)
// src/pages/Home.tsx
export default function Home() {
  return <div>Home Page</div>;
}

// After (Next.js)
// app/page.tsx
export default function HomePage() {
  return <div>Home Page</div>;
}

// Add metadata for SEO
export const metadata = {
  title: 'Art Medical Center - Medycyna Estetyczna Szczecin',
  description: 'Profesjonalne zabiegi estetyczne...',
};
```

### Phase 3: Component Migration (3-5 days)

#### Server vs Client Components

**Server Components (default in Next.js 14+)**
- Static content
- Data fetching
- SEO-critical content

**Client Components (need 'use client')**
- Interactive elements
- Hooks (useState, useEffect)
- Event handlers
- Browser APIs

#### Migration Examples

**Static Component (Server Component)**
```typescript
// app/components/About.tsx
export default function About() {
  return (
    <section>
      <h2>O Nas</h2>
      <p>Art Medical Center...</p>
    </section>
  );
}
```

**Interactive Component (Client Component)**
```typescript
// app/components/Contact.tsx
'use client';

import { useState } from 'react';
import HCaptcha from '@hcaptcha/react-hcaptcha';

export default function Contact() {
  const [formData, setFormData] = useState({...});
  
  const handleSubmit = async (e) => {
    // Form handling
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
      <HCaptcha />
    </form>
  );
}
```

### Phase 4: Data Fetching Migration (2-3 days)

#### React Query → Next.js Data Fetching

**Before (Client-side with React Query)**
```typescript
import { useQuery } from '@tanstack/react-query';

function NewsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['news'],
    queryFn: () => fetch('/api/news').then(r => r.json()),
  });

  if (isLoading) return <div>Loading...</div>;
  return <div>{/* Render news */}</div>;
}
```

**After (Server-side with Next.js)**
```typescript
// app/aktualnosci/page.tsx
async function getNews() {
  const res = await fetch('https://api.artmedicalcenter.pl/news', {
    next: { revalidate: 3600 } // Revalidate every hour
  });
  return res.json();
}

export default async function NewsPage() {
  const news = await getNews();
  
  return (
    <div>
      {news.map(item => (
        <NewsCard key={item.id} {...item} />
      ))}
    </div>
  );
}
```

**For Client-side Data Fetching (when needed)**
```typescript
'use client';

import { useQuery } from '@tanstack/react-query';

export default function DynamicNews() {
  const { data } = useQuery({
    queryKey: ['news'],
    queryFn: () => fetch('/api/news').then(r => r.json()),
  });

  return <div>{/* Render */}</div>;
}
```

### Phase 5: API Routes Migration (1-2 days)

#### Before (Vercel Serverless Functions)
```typescript
// api/contact.ts
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Handle request
}
```

#### After (Next.js API Routes)
```typescript
// app/api/contact/route.ts
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const body = await request.json();
  
  // Validate and process
  
  return NextResponse.json({ success: true });
}

// Rate limiting with middleware
export const config = {
  runtime: 'edge',
};
```

### Phase 6: Styling Migration (1 day)

#### Tailwind CSS
- Already compatible with Next.js
- Move `tailwind.config.js` to root
- Update paths in config

```javascript
// tailwind.config.js
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  // ... rest of config
}
```

### Phase 7: i18n Migration (2-3 days)

#### Before (react-i18next)
```typescript
import { useTranslation } from 'react-i18next';

function Component() {
  const { t } = useTranslation();
  return <h1>{t('title')}</h1>;
}
```

#### After (next-intl or next-i18next)
```typescript
// app/[locale]/layout.tsx
import { NextIntlClientProvider } from 'next-intl';

export default function LocaleLayout({ children, params: { locale } }) {
  return (
    <NextIntlClientProvider locale={locale}>
      {children}
    </NextIntlClientProvider>
  );
}

// Usage in components
import { useTranslations } from 'next-intl';

function Component() {
  const t = useTranslations();
  return <h1>{t('title')}</h1>;
}
```

### Phase 8: Image Optimization (1-2 days)

#### Migrate to next/image
```typescript
// Before
<img src="/images/hero.jpg" alt="Hero" />

// After
import Image from 'next/image';

<Image
  src="/images/hero.jpg"
  alt="Hero"
  width={1920}
  height={1080}
  priority // For above-the-fold images
  placeholder="blur"
/>
```

### Phase 9: Testing & Optimization (3-5 days)

1. **Test All Routes**
   - [ ] Verify all pages load correctly
   - [ ] Check dynamic routes
   - [ ] Test API endpoints

2. **Performance Testing**
   - [ ] Run Lighthouse audits
   - [ ] Check Core Web Vitals
   - [ ] Verify bundle sizes

3. **SEO Verification**
   - [ ] Check meta tags
   - [ ] Verify structured data
   - [ ] Test social sharing

4. **Analytics Integration**
   - [ ] Migrate Vercel Analytics
   - [ ] Set up Plausible
   - [ ] Configure Sentry

### Phase 10: Deployment (1 day)

1. **Vercel Deployment**
   ```bash
   vercel --prod
   ```

2. **Environment Variables**
   - Migrate all env vars to Vercel dashboard
   - Update API endpoints if needed

3. **DNS & Domain**
   - Point domain to new deployment
   - Set up redirects if needed

## Migration Checklist

### Pre-Migration
- [ ] Backup current codebase
- [ ] Document all features
- [ ] Set up new Next.js project
- [ ] Configure development environment

### During Migration
- [ ] Migrate routing structure
- [ ] Convert components (Server/Client)
- [ ] Migrate data fetching
- [ ] Convert API routes
- [ ] Update styling
- [ ] Migrate i18n
- [ ] Optimize images
- [ ] Update third-party integrations

### Post-Migration
- [ ] Run full test suite
- [ ] Performance audit
- [ ] SEO verification
- [ ] Deploy to staging
- [ ] User acceptance testing
- [ ] Deploy to production
- [ ] Monitor for issues

## Estimated Timeline

| Phase | Duration | Complexity |
|-------|----------|------------|
| Preparation | 1-2 days | Low |
| Routing | 2-3 days | Medium |
| Components | 3-5 days | High |
| Data Fetching | 2-3 days | Medium |
| API Routes | 1-2 days | Low |
| Styling | 1 day | Low |
| i18n | 2-3 days | Medium |
| Images | 1-2 days | Low |
| Testing | 3-5 days | High |
| Deployment | 1 day | Low |
| **Total** | **17-26 days** | **High** |

## Risks & Mitigation

### Risks
1. **Breaking Changes**: Components may not work as expected
2. **Performance Regression**: Improper Server/Client split
3. **SEO Issues**: Incorrect metadata or rendering
4. **Third-party Compatibility**: Some libraries may not work with SSR

### Mitigation
1. **Incremental Migration**: Migrate page by page
2. **Parallel Development**: Keep Vite version running
3. **Extensive Testing**: Test each phase thoroughly
4. **Feature Flags**: Use feature flags for gradual rollout
5. **Rollback Plan**: Keep ability to rollback to Vite version

## Recommendation

### When to Migrate
✅ **Migrate if:**
- SEO is critical for business growth
- Team has Next.js experience
- Budget allows 3-4 weeks of development
- Current setup shows performance limitations

❌ **Don't migrate if:**
- Current Vite setup meets all needs
- Team lacks Next.js expertise
- Tight deadlines or budget constraints
- Recent major refactoring completed

### Current Status
The current Vite + React setup with all implemented enhancements (React Query, Analytics, Sentry, etc.) provides:
- ✅ Excellent performance
- ✅ Modern developer experience
- ✅ Comprehensive monitoring
- ✅ Production-ready features

**Recommendation**: Postpone Next.js migration until there's a clear business need or performance bottleneck that Next.js specifically solves.

## Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Next.js App Router](https://nextjs.org/docs/app)
- [Migrating from Vite](https://nextjs.org/docs/app/building-your-application/upgrading/from-vite)
- [Next.js Examples](https://github.com/vercel/next.js/tree/canary/examples)

---

**Last Updated:** January 28, 2026
