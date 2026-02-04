# Implementation Guide - AMC Website Enhancements

This guide covers all the improvements implemented for the Art Medical Center website.

## 🎯 Implemented Features

### ✅ 1. Pre-commit Hooks (Husky + lint-staged)
**Status:** Complete

**What was added:**
- Husky for Git hooks management
- lint-staged for running linters on staged files
- Prettier for code formatting
- Pre-commit hook that runs ESLint and Prettier automatically

**Setup:**
```bash
npm install
npm run prepare  # Initialize Husky
```

**Usage:**
- Hooks run automatically on `git commit`
- Manual formatting: `npm run format`
- Check formatting: `npm run format:check`

---

### ✅ 2. React Query for Data Fetching
**Status:** Complete

**What was added:**
- `@tanstack/react-query` for server state management
- Query client configuration with optimized defaults
- React Query DevTools (development only)

**Files:**
- `src/lib/queryClient.ts` - Query client configuration
- `src/main.tsx` - Provider integration

**Usage Example:**
```typescript
import { useQuery } from '@tanstack/react-query';

const { data, isLoading, error } = useQuery({
  queryKey: ['news'],
  queryFn: async () => {
    const response = await fetch('/api/news');
    return response.json();
  },
});
```

---

### ✅ 3. Sentry Error Tracking
**Status:** Complete (already installed, now properly configured)

**What was added:**
- Enhanced Sentry configuration in `src/lib/sentry.ts`
- Performance monitoring (10% sample rate)
- Error filtering and sanitization
- Production-only tracking

**Environment Variables:**
```env
VITE_SENTRY_DSN=your-sentry-dsn
VITE_SENTRY_ENVIRONMENT=production
VITE_ENABLE_ERROR_TRACKING=true
VITE_APP_VERSION=1.0.0
```

---

### ✅ 4. Vercel Analytics & Speed Insights
**Status:** Complete

**What was added:**
- `@vercel/analytics` for user analytics
- `@vercel/speed-insights` for Core Web Vitals monitoring
- Automatic integration in `src/main.tsx`

**Features:**
- Real User Monitoring (RUM)
- Core Web Vitals tracking
- Page view analytics
- Zero configuration required on Vercel

---

### ✅ 5. Plausible Analytics
**Status:** Complete

**What was added:**
- Privacy-friendly analytics script in `index.html`
- GDPR compliant (no cookies)
- Lightweight tracking

**Configuration:**
```env
VITE_PLAUSIBLE_DOMAIN=artmedicalcenter.pl
```

**Dashboard:** https://plausible.io/artmedicalcenter.pl

---

### ✅ 6. hCaptcha Integration
**Status:** Complete

**What was added:**
- hCaptcha component in contact form
- Token verification in API endpoint
- CSP headers updated for hCaptcha

**Files Modified:**
- `src/components/Contact.tsx` - Added hCaptcha widget
- `api/contact.ts` - Server-side verification
- `vercel.json` - Updated CSP headers

**Environment Variables:**
```env
VITE_HCAPTCHA_SITE_KEY=your-site-key
HCAPTCHA_SECRET_KEY=your-secret-key
```

**Get Keys:** https://www.hcaptcha.com/

---

### ✅ 7. GitHub Actions CI/CD
**Status:** Complete

**What was added:**
- `.github/workflows/ci.yml` - Main CI/CD pipeline
- `.github/workflows/lighthouse.yml` - Lighthouse CI

**Pipeline Features:**
- Linting and type checking
- Unit tests
- Build verification
- Lighthouse performance audits
- Automatic Vercel preview deployments

**Required Secrets:**
Add these to GitHub repository settings:
```
VERCEL_TOKEN
VERCEL_ORG_ID
VERCEL_PROJECT_ID
LHCI_GITHUB_APP_TOKEN
```

---

### ✅ 8. Lighthouse CI
**Status:** Complete

**What was added:**
- `lighthouserc.json` - Lighthouse configuration
- GitHub Actions workflow for automated audits
- Performance budgets:
  - Performance: 90+
  - Accessibility: 90+
  - Best Practices: 90+
  - SEO: 90+

**Run Locally:**
```bash
npm run build
npm run preview
npx @lhci/cli autorun
```

---

### ✅ 9. Storybook
**Status:** Complete

**What was added:**
- Storybook 8.5 with Vite integration
- Component documentation framework
- Interactive component explorer

**Configuration:**
- `.storybook/main.ts` - Storybook configuration
- `.storybook/preview.ts` - Global decorators and parameters

**Usage:**
```bash
npm run storybook        # Start Storybook dev server
npm run build-storybook  # Build static Storybook
```

**Create Stories:**
```typescript
// src/components/Button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = {
  args: {
    children: 'Click me',
    variant: 'primary',
  },
};
```

---

### ✅ 10. Rate Limiting API Endpoint
**Status:** Complete

**What was added:**
- `api/contact.ts` - Serverless contact form handler
- In-memory rate limiting (3 requests per 60 seconds)
- Input validation and sanitization
- hCaptcha verification

**Features:**
- Rate limiting headers
- CORS configuration
- Error handling
- Sentry integration

**Upgrade for Production:**
For production, replace in-memory rate limiting with Redis:
```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(3, "60 s"),
});
```

---

## 📦 Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Initialize Husky:**
```bash
npm run prepare
```

3. **Set up environment variables:**
```bash
cp .env.example .env
```

4. **Configure environment variables:**
Edit `.env` with your actual values:
- Sentry DSN
- hCaptcha keys
- Plausible domain
- API endpoints

---

## 🚀 Deployment

### Vercel Deployment

1. **Connect GitHub repository to Vercel**

2. **Add environment variables in Vercel dashboard:**
   - All variables from `.env.example`
   - Especially: `HCAPTCHA_SECRET_KEY`, `VITE_SENTRY_DSN`

3. **Configure GitHub secrets for CI/CD:**
   ```
   VERCEL_TOKEN
   VERCEL_ORG_ID
   VERCEL_PROJECT_ID
   LHCI_GITHUB_APP_TOKEN
   ```

4. **Deploy:**
   - Push to `main` branch triggers production deployment
   - Pull requests create preview deployments

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage

# Run tests once (CI mode)
npm run test:run
```

---

## 📊 Monitoring & Analytics

### Vercel Analytics
- Automatic on Vercel deployment
- View at: https://vercel.com/[your-project]/analytics

### Plausible Analytics
- Dashboard: https://plausible.io/artmedicalcenter.pl
- Privacy-friendly, GDPR compliant

### Sentry Error Tracking
- Dashboard: https://sentry.io/
- Real-time error monitoring
- Performance tracking

---

## 🔒 Security Features

1. **hCaptcha** - Bot protection on contact form
2. **Rate Limiting** - API endpoint protection
3. **Input Sanitization** - DOMPurify for XSS prevention
4. **CSP Headers** - Content Security Policy in `vercel.json`
5. **HTTPS Only** - Enforced via Vercel

---

## 🎨 Code Quality

### Linting
```bash
npm run lint          # Check for issues
npm run lint:fix      # Auto-fix issues
```

### Formatting
```bash
npm run format        # Format all files
npm run format:check  # Check formatting
```

### Pre-commit Hooks
Automatically runs on `git commit`:
- ESLint on `.ts` and `.tsx` files
- Prettier on all supported files

---

## 📚 Documentation

### Storybook
- Component documentation and examples
- Run: `npm run storybook`
- Build: `npm run build-storybook`

### API Documentation
- Contact endpoint: `/api/contact`
- Method: POST
- Rate limit: 3 requests per 60 seconds
- Required fields: name, email, subject, message, captchaToken

---

## 🔄 Next.js Migration (Future Consideration)

### Why Next.js?
- **SSR/SSG**: Better SEO and initial load performance
- **API Routes**: Built-in serverless functions
- **Image Optimization**: Automatic image optimization
- **File-based Routing**: Simpler routing structure
- **Incremental Static Regeneration**: Best of both worlds

### Migration Complexity: High
- Requires restructuring entire application
- Route changes from React Router to Next.js routing
- Component updates for SSR compatibility
- Build configuration changes

### Recommendation:
Consider Next.js migration when:
1. SEO becomes critical business requirement
2. Team has Next.js expertise
3. Time for major refactor is available
4. Current Vite setup shows limitations

For now, the current Vite setup with all these enhancements provides excellent performance and developer experience.

---

## 📝 Scripts Reference

```json
{
  "dev": "vite",                          // Start dev server
  "build": "tsc && vite build",           // Build for production
  "preview": "vite preview",              // Preview production build
  "lint": "eslint . --ext ts,tsx",        // Lint code
  "lint:fix": "eslint . --ext ts,tsx --fix", // Fix lint issues
  "format": "prettier --write \"src/**/*.{ts,tsx,css,json}\"", // Format code
  "format:check": "prettier --check \"src/**/*.{ts,tsx,css,json}\"", // Check formatting
  "test": "vitest",                       // Run tests in watch mode
  "test:ui": "vitest --ui",               // Run tests with UI
  "test:coverage": "vitest --coverage",   // Run tests with coverage
  "test:run": "vitest run",               // Run tests once
  "storybook": "storybook dev -p 6006",   // Start Storybook
  "build-storybook": "storybook build",   // Build Storybook
  "prepare": "husky"                      // Initialize Husky
}
```

---

## 🐛 Troubleshooting

### TypeScript Errors After Installation
Run `npm install` to install all dependencies. TypeScript errors for new packages will resolve.

### Husky Hooks Not Running
```bash
npm run prepare
chmod +x .husky/pre-commit
```

### hCaptcha Not Showing
1. Check `VITE_HCAPTCHA_SITE_KEY` is set
2. Verify CSP headers allow hCaptcha domains
3. Check browser console for errors

### Lighthouse CI Failing
1. Ensure build succeeds: `npm run build`
2. Check `lighthouserc.json` configuration
3. Verify preview server starts: `npm run preview`

---

## 📞 Support

For issues or questions:
1. Check this documentation
2. Review GitHub Actions logs
3. Check Sentry for runtime errors
4. Review Vercel deployment logs

---

## ✅ Checklist for Production

- [ ] Set all environment variables in Vercel
- [ ] Configure hCaptcha keys (production keys)
- [ ] Set up Sentry project and DSN
- [ ] Configure Plausible Analytics domain
- [ ] Add GitHub secrets for CI/CD
- [ ] Test contact form submission
- [ ] Verify analytics tracking
- [ ] Check Lighthouse scores
- [ ] Review Sentry error tracking
- [ ] Test rate limiting
- [ ] Verify CSP headers
- [ ] Check mobile responsiveness
- [ ] Test all user flows

---

**Last Updated:** January 28, 2026
**Version:** 1.0.0
