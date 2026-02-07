# Code Splitting & Optimization Strategy

## 📊 Current Bundle Analysis

### Large Components Identified (Lines of Code)
1. **ContextualObjectEditor.tsx** - 2,334 lines
2. **IframePreview.tsx** - 1,189 lines
3. **PhotoEffects.tsx** - 880 lines
4. **PageSectionOrchestrator.tsx** - 762 lines
5. **BookingWidget.tsx** - 637 lines
6. **Services.tsx** - 636 lines
7. **EnvironmentEngine.tsx** - 622 lines
8. **EffectEnginePanel.tsx** - 578 lines

### Theme Editor Components (44 files)
- Total theme editor components: ~15,000+ lines
- Currently loaded as single chunk when ThemeEditor page loads
- **Opportunity**: Split into feature-based lazy chunks

---

## 🎯 Optimization Strategy

### 1. **Route-Based Code Splitting** ✅ (Already Implemented)
All pages are already lazy-loaded:
```typescript
const Home = lazy(() => import('./pages/Home'));
const ThemeEditor = lazy(() => import('./pages/ThemeEditor'));
// etc...
```

### 2. **Theme Editor Micro-Chunking** 🔴 (High Priority)

#### Problem
- Theme editor loads 44+ components at once
- ContextualObjectEditor alone is 2,334 lines
- User may only use 1-2 panels per session

#### Solution: Panel-Level Lazy Loading
Split theme editor panels into separate chunks:

```typescript
// src/pages/ThemeEditor.tsx
const ColorPalettePanel = lazy(() => import('../components/theme-editor/ColorPalettePanel'));
const TypographyPanel = lazy(() => import('../components/theme-editor/TypographyPanel'));
const EnvironmentEngine = lazy(() => import('../components/theme-editor/EnvironmentEngine'));
const ContextualObjectEditor = lazy(() => import('../components/theme-editor/ContextualObjectEditor'));
const PrecisionDesignPanel = lazy(() => import('../components/theme-editor/PrecisionDesignPanel'));
const PageSectionOrchestrator = lazy(() => import('../components/theme-editor/PageSectionOrchestrator'));
```

**Expected Savings**: ~10-12 separate chunks instead of 1 monolithic chunk

---

### 3. **Admin Dashboard Chunking** 🟡 (Medium Priority)

#### Current State
```typescript
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
```

#### Problem
- AdminDashboard imports 15+ sub-components
- StaffCalendarModal: 510 lines
- Multiple manager components loaded upfront

#### Solution: Tab-Based Lazy Loading
```typescript
// Inside AdminDashboard.tsx
const StaffManager = lazy(() => import('../components/admin/StaffManager'));
const NewsManager = lazy(() => import('../components/admin/NewsManager'));
const GallerySectionsManager = lazy(() => import('../components/admin/GallerySectionsManager'));
const BookingsManager = lazy(() => import('../components/admin/BookingsManager'));
const ConsultationsManager = lazy(() => import('../components/admin/ConsultationsManager'));
```

**Expected Savings**: 5-7 separate chunks, load only active tab

---

### 4. **Icon Optimization** 🟢 (Low Priority, High Impact)

#### Current Issue
```typescript
import { ChevronLeft, ChevronRight, X, Check, ... } from 'lucide-react';
```
- lucide-react bundle: ~500KB
- Currently in separate 'icons' chunk (good!)
- But still loads all imported icons

#### Solution: Dynamic Icon Imports
```typescript
// src/utils/iconLoader.ts
export const loadIcon = async (name: string) => {
  const icons = await import('lucide-react');
  return icons[name];
};

// Usage
const Icon = lazy(() => import('lucide-react').then(mod => ({ default: mod.ChevronLeft })));
```

**Alternative**: Use icon sprite system or switch to lighter icon library

---

### 5. **Heavy Dependency Splitting** 🔴 (High Priority)

#### Current Chunks (from vite.config.ts)
```typescript
manualChunks: {
  'react-core': ['react', 'scheduler'],
  'react-dom': ['react-dom'],
  'framer-motion': ['framer-motion'],
  'three': ['three'],
  'react-three': ['@react-three/fiber', '@react-three/drei'],
}
```

#### Additional Optimizations Needed

**A. Framer Motion Tree-Shaking**
```typescript
// ❌ Bad - imports entire library
import { motion, AnimatePresence } from 'framer-motion';

// ✅ Good - tree-shakeable
import { motion } from 'framer-motion/dist/framer-motion';
import { AnimatePresence } from 'framer-motion/dist/framer-motion';
```

**B. Three.js Selective Imports**
```typescript
// ❌ Bad
import * as THREE from 'three';

// ✅ Good
import { WebGLRenderer, Scene, PerspectiveCamera } from 'three';
```

---

### 6. **Component-Level Optimizations** 🟡 (Medium Priority)

#### PhotoEffects.tsx (880 lines)
**Issue**: Single massive component with multiple effect types

**Solution**: Split by effect type
```typescript
const BlurEffect = lazy(() => import('./effects/BlurEffect'));
const GrainEffect = lazy(() => import('./effects/GrainEffect'));
const VignetteEffect = lazy(() => import('./effects/VignetteEffect'));
```

#### BookingWidget.tsx (637 lines)
**Issue**: Entire booking flow loaded upfront

**Solution**: Step-based lazy loading
```typescript
const DateSelection = lazy(() => import('./booking/DateSelection'));
const TimeSlotPicker = lazy(() => import('./booking/TimeSlotPicker'));
const PatientForm = lazy(() => import('./booking/PatientForm'));
const PaymentStep = lazy(() => import('./booking/PaymentStep'));
```

---

### 7. **Vite Config Enhancements** 🔴 (High Priority)

#### Add Theme Editor Chunking
```typescript
manualChunks: (id) => {
  // Theme Editor - split by feature
  if (id.includes('/theme-editor/')) {
    if (id.includes('precision/')) return 'theme-precision';
    if (id.includes('preview/')) return 'theme-preview';
    if (id.includes('ContextualObjectEditor')) return 'theme-contextual';
    if (id.includes('EnvironmentEngine')) return 'theme-environment';
    return 'theme-core';
  }
  
  // Admin components
  if (id.includes('/admin/')) {
    if (id.includes('StaffManager')) return 'admin-staff';
    if (id.includes('BookingsManager')) return 'admin-bookings';
    if (id.includes('GalleryManager')) return 'admin-gallery';
    return 'admin-core';
  }
  
  // Existing chunks...
}
```

#### Add Preload Hints
```typescript
modulePreload: {
  polyfill: true,
  resolveDependencies: (filename, deps) => {
    // Preload critical chunks
    if (filename.includes('Home')) {
      return deps.filter(d => 
        d.includes('react-core') || 
        d.includes('framer-motion')
      );
    }
    return deps;
  }
}
```

---

## 📈 Expected Performance Improvements

### Before Optimization
- **Initial Bundle**: ~800KB (gzipped)
- **Theme Editor Chunk**: ~450KB
- **Admin Chunk**: ~280KB
- **Total Chunks**: ~15

### After Optimization
- **Initial Bundle**: ~400KB (gzipped) ⬇️ 50%
- **Theme Editor Chunks**: 8-12 chunks @ 30-80KB each
- **Admin Chunks**: 5-7 chunks @ 20-50KB each
- **Total Chunks**: ~35-40
- **Load Time**: ⬇️ 40-60% for non-home routes

---

## 🚀 Implementation Priority

### Phase 1: Quick Wins (1-2 hours)
1. ✅ Theme Editor panel lazy loading
2. ✅ Admin dashboard tab lazy loading
3. ✅ Update Vite config with new chunks

### Phase 2: Component Splitting (2-3 hours)
1. Split PhotoEffects into effect modules
2. Split BookingWidget into step components
3. Split ContextualObjectEditor into sub-editors

### Phase 3: Dependency Optimization (1-2 hours)
1. Optimize framer-motion imports
2. Optimize lucide-react imports
3. Add preload hints for critical paths

### Phase 4: Testing & Validation (1 hour)
1. Build and analyze bundle sizes
2. Test lazy loading in production mode
3. Verify no regressions in functionality

---

## 🛠️ Tools for Analysis

### Build Analysis
```bash
# Analyze bundle size
npm run build
npx vite-bundle-visualizer

# Check chunk sizes
ls -lh dist/assets/js/
```

### Runtime Performance
```javascript
// Add to main.tsx for development
if (import.meta.env.DEV) {
  const { default: whyDidYouRender } = await import('@welldone-software/why-did-you-render');
  whyDidYouRender(React, {
    trackAllPureComponents: true,
  });
}
```

---

## 📝 Implementation Checklist

- [ ] Create lazy-loaded theme editor panels
- [ ] Create lazy-loaded admin components
- [ ] Split PhotoEffects into modules
- [ ] Split BookingWidget into steps
- [ ] Optimize framer-motion imports
- [ ] Optimize lucide-react imports
- [ ] Update Vite config with enhanced chunking
- [ ] Add preload hints for critical paths
- [ ] Test bundle sizes before/after
- [ ] Verify lazy loading works in production
- [ ] Update documentation

---

## 🎯 Success Metrics

### Target Goals
- **Initial Load**: < 400KB gzipped
- **Time to Interactive**: < 2s on 3G
- **Largest Chunk**: < 150KB
- **Total Chunks**: 30-40 (optimal for HTTP/2)
- **Lighthouse Score**: > 95

### Monitoring
```typescript
// Add performance monitoring
if ('PerformanceObserver' in window) {
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.entryType === 'resource' && entry.name.includes('.js')) {
        console.log(`Chunk loaded: ${entry.name} (${entry.transferSize} bytes)`);
      }
    }
  });
  observer.observe({ entryTypes: ['resource'] });
}
```

---

## 🔍 Additional Optimizations

### 1. Image Optimization
- Use WebP with AVIF fallback
- Implement responsive images with srcset
- Lazy load images below fold

### 2. Font Loading
- Use font-display: swap
- Preload critical fonts
- Subset fonts to required characters

### 3. CSS Optimization
- Extract critical CSS
- Use CSS modules for better tree-shaking
- Minimize unused Tailwind classes

### 4. Service Worker
- Implement workbox for caching
- Cache static assets aggressively
- Use stale-while-revalidate for API calls

---

## 📚 References

- [Vite Code Splitting Guide](https://vitejs.dev/guide/features.html#code-splitting)
- [React Lazy Loading Best Practices](https://react.dev/reference/react/lazy)
- [Web.dev Performance Guide](https://web.dev/performance/)
- [Bundle Size Optimization](https://bundlephobia.com/)
