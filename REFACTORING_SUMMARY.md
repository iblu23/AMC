# Code Refactoring Summary

## Overview
This document summarizes the refactoring work completed to reduce code duplication, extract repeated patterns, and improve code maintainability across the AMC website codebase.

## 1. Custom Hooks Created

### `useModal` (`/src/hooks/useModal.ts`)
**Purpose**: Centralized modal state management with focus management and keyboard controls.

**Features**:
- Open/close/toggle modal state
- Automatic body scroll prevention
- Focus restoration when modal closes
- Optional escape key to close
- Customizable callbacks for open/close events

**Usage**:
```typescript
const { isOpen, open, close, toggle } = useModal({
    onOpen: () => console.log('Modal opened'),
    onClose: () => console.log('Modal closed'),
    closeOnEscape: true,
    restoreFocus: true,
});
```

### `useGalleryNavigation` (`/src/hooks/useGalleryNavigation.ts`)
**Purpose**: Reusable gallery navigation logic with keyboard and swipe support.

**Features**:
- Next/previous navigation
- Direct index navigation
- Keyboard arrow key support
- Swipe gesture handling (via Framer Motion)
- Direction tracking for animations
- Configurable swipe threshold

**Usage**:
```typescript
const { currentIndex, direction, showNext, showPrev, handleDragEnd } = useGalleryNavigation({
    totalImages: images.length,
    initialIndex: 0,
    isOpen: true,
    swipeThreshold: 50,
    enableKeyboardNav: true,
});
```

### `useCarouselDrag` (`/src/hooks/useCarouselDrag.ts`)
**Purpose**: Complex drag interaction logic for carousel components.

**Features**:
- Drag state management
- Velocity tracking
- Momentum physics
- Smooth rotation with fractional positioning
- Mobile-optimized friction
- Animation frame cleanup

**Usage**:
```typescript
const { isDragging, handleDragStart, handleDragMove, handleDragEnd, cleanup } = useCarouselDrag({
    totalItems: services.length,
    onRotate: (newIndex) => console.log('Rotated to:', newIndex),
    isMobile: true,
});
```

## 2. Reusable Components Created

### `GlassPanel` (`/src/components/shared/GlassPanel.tsx`)
**Purpose**: Standardized glass morphism panel with gradient borders and animations.

**Features**:
- Consistent gradient glow effects
- Animated border gradients
- Optional shimmer effect
- Hover animations
- Dark mode support

**Usage**:
```tsx
<GlassPanel animate={true} showDecorations={true}>
    <h2>Panel Content</h2>
    <p>Your content here</p>
</GlassPanel>
```

**Replaces**: Repeated glass panel patterns in Gallery, FeaturedProcedures, and other components.

### `DecorativeLine` (`/src/components/shared/DecorativeLine.tsx`)
**Purpose**: Animated decorative gradient lines.

**Features**:
- Two variants (primary/secondary)
- Configurable animation delay
- Consistent gradient colors
- Smooth width animation

**Usage**:
```tsx
<DecorativeLine variant="primary" delay={0.2} />
<DecorativeLine variant="secondary" delay={0.3} />
```

### `BackgroundDecoration` (`/src/components/shared/BackgroundDecoration.tsx`)
**Purpose**: Reusable animated gradient blob backgrounds.

**Features**:
- Three variants: default, hero, section
- Animated gradient blobs
- Custom color support
- Optional animation toggle
- Responsive sizing

**Usage**:
```tsx
<BackgroundDecoration variant="section" animate={true} />
<BackgroundDecoration 
    variant="hero" 
    customColors={{ primary: '#6e6185', secondary: '#d7c1e4' }} 
/>
```

## 3. Data Extraction

### Gallery Images (`/src/data/galleryImages.ts`)
**Already existed** - Centralized gallery image paths with utility functions:
- `getRandomGalleryImages(count)` - Get random subset
- `getGalleryImagesByIndices(indices)` - Get specific images

### Featured Procedures (`/src/data/featuredProcedures.ts`)
**New file** - Extracted featured procedure data from inline definitions.

**Structure**:
```typescript
export interface FeaturedProcedure {
    translationKey: string;
    image: string;
    link: string;
}

export const featuredProceduresData: FeaturedProcedure[];
```

### Staff Data (`/src/data/staffData.ts`)
**Already existed** - Comprehensive staff member data with utility functions:
- `getStaffMemberById(id)`
- `getStaffBySpecialty(specialty)`
- `getAvailableStaff(day)`
- `getStaffByLanguage(language)`
- `searchStaff(query)`
- `getSeniorStaff()`
- `sortStaffByExperience(ascending)`

## 4. Component Updates

### `Gallery.tsx`
**Changes**:
- ✅ Removed inline gallery images array
- ✅ Imported from `galleryImages` data file
- ✅ Replaced inline background decorations with `BackgroundDecoration` component
- ✅ Reduced code by ~20 lines

**Before**: Duplicated gallery images array and background decoration code
**After**: Clean imports and reusable components

### `GalleryModal.tsx`
**Changes**:
- ✅ Replaced complex state management with `useGalleryNavigation` hook
- ✅ Removed duplicate navigation logic (~40 lines)
- ✅ Cleaner, more maintainable code

**Before**: 
```typescript
const [currentIndex, setCurrentIndex] = useState(initialIndex);
const [direction, setDirection] = useState(0);
const showNext = useCallback(() => { /* ... */ }, []);
const showPrev = useCallback(() => { /* ... */ }, []);
const handleDragEnd = useCallback(() => { /* ... */ }, []);
```

**After**:
```typescript
const { currentIndex, direction, showNext, showPrev, handleDragEnd } = useGalleryNavigation({
    totalImages: images.length,
    initialIndex,
    isOpen,
});
```

### `FeaturedProcedures.tsx`
**Changes**:
- ✅ Removed inline procedure data array
- ✅ Imported from `featuredProcedures` data file
- ✅ Replaced complex glass panel markup with `GlassPanel` component
- ✅ Used `DecorativeLine` component for decorative lines
- ✅ Reduced code by ~70 lines

**Before**: 100+ lines of repeated glass panel markup
**After**: Clean, semantic component usage

## 5. Benefits Achieved

### Code Reduction
- **Gallery.tsx**: ~20 lines removed
- **GalleryModal.tsx**: ~40 lines removed
- **FeaturedProcedures.tsx**: ~70 lines removed
- **Total**: ~130 lines of duplicate code eliminated

### Maintainability Improvements
1. **Single Source of Truth**: Data changes only need to be made in one place
2. **Consistent Patterns**: All glass panels, decorative lines, and backgrounds use the same components
3. **Reusable Logic**: Complex state management extracted into hooks
4. **Type Safety**: Proper TypeScript interfaces for all data structures

### Performance Benefits
1. **Reduced Bundle Size**: Less duplicate code
2. **Better Code Splitting**: Shared components can be lazy-loaded
3. **Easier Testing**: Isolated hooks and components are easier to test

### Developer Experience
1. **Faster Development**: Reuse existing components instead of copying code
2. **Easier Debugging**: Centralized logic means fewer places to check
3. **Better Documentation**: Clear component APIs and usage examples

## 6. Future Refactoring Opportunities

### Additional Hooks to Consider
1. **`useImageCycling`** - For components like `CenterGallery` that cycle through images
2. **`useFocusTrap`** - Extract focus trap logic from modals
3. **`useScrollLock`** - Centralize body scroll prevention

### Additional Components to Extract
1. **`ProcedureCard`** - Standardize procedure card styling
2. **`StaffCard`** - Consolidate staff member card patterns
3. **`SectionHeader`** - Reusable section header with decorative lines

### Data to Extract
1. **Services data** - Currently inline in `Services.tsx`
2. **Testimonials data** - If not already extracted
3. **News/blog data** - Centralize content data

## 7. Migration Guide

### Using the New Hooks

**Before** (manual state management):
```typescript
const [isOpen, setIsOpen] = useState(false);
useEffect(() => {
    if (isOpen) {
        document.body.style.overflow = 'hidden';
    } else {
        document.body.style.overflow = '';
    }
}, [isOpen]);
```

**After** (using `useModal`):
```typescript
const { isOpen, open, close } = useModal();
```

### Using GlassPanel Component

**Before** (repeated markup):
```tsx
<div className="absolute -inset-1 bg-gradient-to-r from-primary/20...">
    <div className="absolute -inset-[1px] bg-gradient-to-r...">
        <div className="relative overflow-hidden rounded-[1.25rem]...">
            {/* Content */}
        </div>
    </div>
</div>
```

**After** (clean component):
```tsx
<GlassPanel>
    {/* Content */}
</GlassPanel>
```

### Using Extracted Data

**Before** (inline data):
```typescript
const procedures = [
    { name: 'Procedure 1', image: '...', link: '...' },
    // ...
];
```

**After** (imported data):
```typescript
import { featuredProceduresData } from '../data/featuredProcedures';
```

## 8. Testing Recommendations

### Unit Tests for Hooks
- Test `useModal` open/close behavior
- Test `useGalleryNavigation` navigation logic
- Test `useCarouselDrag` drag calculations

### Component Tests
- Test `GlassPanel` rendering with different props
- Test `DecorativeLine` animation variants
- Test `BackgroundDecoration` variant rendering

### Integration Tests
- Test updated components still function correctly
- Test data imports work as expected
- Test no regressions in user interactions

## Conclusion

This refactoring significantly improves code quality, maintainability, and developer experience while reducing duplication and potential bugs. The extracted hooks and components can be reused across the application, making future development faster and more consistent.
