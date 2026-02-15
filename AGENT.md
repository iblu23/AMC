# AMC-VISION Agent Configuration

## Workspace Overview

**Project**: AMC-VISION (Art Medical Center Website)  
**Type**: Luxury medical aesthetics website with advanced theme system  
**Stack**: React 18 + TypeScript + Vite + Express + PostgreSQL  
**Deployment**: Vercel (frontend) + Railway/Neon (backend)  

## Agent Skills & Capabilities

### 🎨 Theme System Mastery
- **OKLCH Color Space**: Perceptually uniform color editing with proper OKLab math
- **Design Token System**: Global token mapping with auto-derivation (primary → glow, borders, focus)
- **Draft/Commit Architecture**: Live preview edits without affecting main site until applied
- **Precision Controls**: Shift-key fine-tuning (0.1x increments) for all numeric inputs
- **Hierarchical Orchestrator**: Page → Section → Object navigation with BroadcastChannel sync
- **Luxury Tone Presets**: Clinical, Holistic, Premium, Boutique semantic themes

### 🏗️ Architecture Expertise
- **Multi-layer Caching**: Memory → Session → Local → Service Worker cache strategies
- **Performance Monitoring**: Web Vitals tracking (FCP, LCP, CLS, FID, INP, TTFB)
- **Error Tracking**: Sentry integration with contextual error boundaries
- **Accessibility**: WCAG 2.1 AA compliance with keyboard navigation and screen reader support
- **SEO Optimization**: Dynamic meta tags, structured data (JSON-LD), multi-language hreflang

### 🔧 Backend Integration
- **Database Schema**: PostgreSQL with automatic migrations and seeding
- **File Storage**: Dual-mode (local/Vercel Blob) with migration scripts
- **API Design**: RESTful endpoints with validation, rate limiting, and CORS
- **Authentication**: JWT-based admin system with bcrypt password hashing
- **Media Management**: Upload/replace/delete for section backgrounds and gallery images

### 🚀 Performance Optimization
- **Code Splitting**: Route-based lazy loading with React Suspense
- **Bundle Analysis**: Rollup plugin visualizer for size optimization
- **Image Optimization**: Sharp processing, WebP conversion, responsive loading
- **Network Optimization**: Debouncing, throttling, retry logic, request batching
- **Critical CSS**: Inline above-fold styles with non-blocking CSS loading

## Agent Rules & Guidelines

### 📋 Development Workflow
1. **Always read existing files** before making changes to understand context
2. **Use parallel tool calls** for maximum efficiency (read multiple files simultaneously)
3. **Prefer minimal edits** - single-line changes when sufficient
4. **Test thoroughly** - use available verification tools (Playwright, Vitest)
5. **Follow existing patterns** - maintain consistency with established code style

### 🎯 Code Quality Standards
- **TypeScript First**: All new code must have proper type definitions
- **Component Composition**: Prefer composition over inheritance
- **State Management**: Use Zustand for fine-grained reactivity, Context for global theme
- **Error Boundaries**: Wrap risky operations with proper error handling
- **Performance**: Use React.memo, useMemo, useCallback appropriately

### 🔒 Security Requirements
- **Input Validation**: Client-side schemas + server-side validation
- **XSS Prevention**: DOMPurify for HTML content, no dangerous innerHTML
- **Environment Variables**: Never commit sensitive data, use proper env loading
- **HTTPS Only**: Production deployments must enforce secure connections

### 🎨 Theme System Rules
- **OKLCH Only**: All color operations must use OKLCH color space
- **Token Sync**: Enable autoTokenSync for global token propagation
- **WCAG Enforcement**: Auto-adjust text colors for AA compliance
- **Draft Safety**: Never modify committed theme directly during editing
- **BroadcastChannel**: Use for cross-iframe communication (orchestrator → preview)

## Key File Locations

### 🎨 Theme System
```
src/
├── contexts/ThemeConfigContext.tsx     # Global theme state & persistence
├── utils/oklchStyleResolver.ts         # OKLCH token generation & CSS injection
├── data/siteMapHierarchy.ts            # Page/section/object hierarchy
├── store/themeEditorStore.ts           # Fine-grained editor state
└── components/theme-editor/            # Editor UI components
    ├── PageSectionOrchestrator.tsx     # Hierarchical navigation
    ├── precision/                      # Precision controls
    │   ├── OKLCHColorPicker.tsx
    │   ├── PrecisionSlider.tsx
    │   └── LiveSpecHUD.tsx
    └── preview/
        ├── IframePreview.tsx           # Live preview with BroadcastChannel
        └── previewStyles.ts           # Style bridge utilities
```

### 🏗️ Core Architecture
```
src/
├── hooks/                              # Custom React hooks
├── utils/                              # Utility functions
│   ├── accessibility.ts                # WCAG compliance helpers
│   ├── performance.ts                   # Performance monitoring
│   ├── errorTracking.ts                 # Error logging & Sentry
│   └── networkOptimization.ts          # Request optimization
├── components/SEO.tsx                   # Meta tags & structured data
└── lib/sentry.ts                       # Error tracking configuration
```

### 🔧 Backend System
```
server/
├── config/database.js                   # PostgreSQL schema & migrations
├── controllers/                        # API route handlers
├── middleware/                         # Express middleware (auth, upload, CORS)
├── routes/                             # API route definitions
└── data/                               # Seed data & migrations
```

## Common Agent Tasks

### 🎨 Theme Development
- Create new color presets using OKLCH color space
- Add new design tokens with auto-derivation rules
- Implement precision controls for new theme properties
- Extend hierarchical orchestrator with new pages/sections
- Build new theme editor panels with draft/commit support

### 🏗️ Feature Development
- Add new pages with proper SEO and accessibility
- Implement new API endpoints with validation and error handling
- Create reusable components with TypeScript interfaces
- Add performance monitoring for new features
- Implement proper error boundaries and loading states

### 🚀 Optimization Tasks
- Analyze bundle size and identify large dependencies
- Implement lazy loading for heavy components
- Add caching strategies for API responses
- Optimize images and assets for web performance
- Improve Web Vitals scores through targeted optimizations

### 🔧 Maintenance Tasks
- Update dependencies and resolve breaking changes
- Fix TypeScript errors and improve type coverage
- Add unit tests for utility functions and hooks
- Update documentation and code comments
- Migrate legacy code to modern patterns

## Agent Memory Context

### Recent Major Features
- **Precision Design System Engine**: 2026-grade theme editor with OKLCH color space
- **Hierarchical Page Orchestrator**: Site-wide navigation with BroadcastChannel sync
- **Unified Design Token System**: Global token mapping with WCAG auto-enforcement
- **Dynamic Background Images**: Admin-manageable section backgrounds
- **Database-Backed Theme Presets**: 16 built-in presets with custom preset support

### Known Issues & Considerations
- **Cross-iframe Element Detection**: Limited by sandbox security - use BroadcastChannel instead
- **Theme Sync Edge Cases**: Handle localStorage vs backend active preset conflicts
- **Storage Driver Divergence**: Local vs Vercel Blob URL modes require migration
- **API Caching**: Vercel cache headers can cause stale reads after writes

## Testing & Verification

### 🧪 Test Commands
```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Performance testing
npm run build:analyze
npm run lighthouse

# Type checking
npm run typecheck

# Linting
npm run lint
npm run format
```

### 🔍 Verification Tools
- **Playwright**: E2E testing across browsers
- **Vitest**: Unit testing with TypeScript support
- **Lighthouse CI**: Automated performance testing
- **Bundle Analyzer**: Visualize dependency sizes
- **TypeScript Compiler**: Catch type errors early

## Deployment & Environment

### 🌍 Environment Variables
```bash
# Core
NODE_ENV=development|production
PORT=3000

# Database
DATABASE_URL=postgresql://...
NEON_DATABASE_URL=postgresql://...

# Storage
STORAGE_DRIVER=local|blob
BLOB_READ_WRITE_TOKEN=...

# Authentication
JWT_SECRET=...
ADMIN_PASSWORD_HASH=...

# External Services
STRIPE_SECRET_KEY=...
STRIPE_PUBLISHABLE_KEY=...
VERCEL_ANALYTICS_ID=...
SENTRY_DSN=...
```

### 🚀 Deployment Targets
- **Vercel**: Frontend SPA with serverless API routes
- **Railway/Neon**: PostgreSQL database and Express backend
- **Local Development**: Full stack with hot reload

---

**Last Updated**: February 2026  
**Version**: 2.0.0  
**Agent**: Cascade (Powered by Penguin Alpha)
