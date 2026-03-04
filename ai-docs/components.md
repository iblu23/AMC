# Components

## Marketing Shell

- `LandingHeader`, `MedicalHeader`, `Hero`, `HeroSection`, `SafePremiumBackground`, `Footer`, `Partners`, `ChatWidget`.
- Loaded from `src/app/[locale]/(marketing)/layout.tsx`.

## Header Design (Transparent)

The platform uses a transparent header approach that adapts based on scroll state:

- **Scrolled state**: `bg-transparent backdrop-blur-none shadow-none border border-transparent`
- **Default state**: `bg-transparent backdrop-blur-none border border-transparent`
- Navigation items use: `rounded-full bg-transparent px-6 py-3 text-sm font-medium tracking-widest uppercase`
- Buttons use: `rounded-full bg-transparent px-8 py-4 border border-primary/20`
- Components: `LandingHeader` (transparent, scroll-aware), `MedicalHeader` (silk layer effects)

## GlassPanel Design

GlassPanel component uses multi-layer glassmorphism:

- **Layer 0**: Ambient glow behind card (`blur-2xl`)
- **Layer 1**: Purple/gold glow effect
- **Layer 2**: Gradient border frame using `linear-gradient(135deg, rgba(255,255,255,0.5) 0%, rgba(255,255,255,0.15) 50%, rgba(206, 162, 119, 0.35) 100%)`
- **Layer 3**: Main glass panel with backdrop blur
- **Layer 4**: Inner glass with `bg-gradient-to-br from-white/45 via-white/30 to-white/40`
- **Layer 5**: Radial highlights (`ellipse at 30% 0%` and `ellipse at 70% 100%`)
- Optional texture overlay with SVG noise filter
- Component: `GlassPanel` in `src/components/shared/`

## Content Sections

- Home/marketing sections: `Hero`, `FeaturedProcedures`, `News`, `Testimonials`, `Gallery`, `Contact`, `About`, `Services`, `Staff`, `Pricing`, `ForPatients`, `StaffCarousel`.
- Shared primitives: `src/components/shared/*` (Modal, Panel, Dividers, Section headers, GlassPanel, BackgroundDecoration).

## Admin

- `src/components/admin/*` contains manager-style modules:
    - `AdminDashboard`, `Dashboard`, `AdminLogin`
    - `BookingManager`, `StaffManager`, `ProceduresManager`, `ProcedureEditor`
    - `PatientsManager`, `PriceManager`, `TestimonialsManager`
    - `NewsManager`, `GallerySectionsManager`, `ImageManager`
    - `ChatbotManager`, `TranslationTabs`, `FontManager`
    - `ServiceManager`, `SectionBackgroundsManager`
    - `StaffCalendarModal`, `StaffCertificationsManager`
    - `ProfilesMediaUploader`, `AIFormFillButton`
    - `AccountSettings`, `SaveStatusBar`, `CategoryEditor`

## Booking

- `src/components/booking/*` - booking flow steps:
    - `ServiceStep`, `DateTimeStep`, `DetailsStep`, `PaymentStep`, `ConfirmationStep`
    - `types.ts` - booking type definitions

## 3D Components

- `src/components/3d/*` - Three.js/R3F components:
    - `PremiumBackground`, `PremiumBackgroundFallback`
    - `AestheticMedicineIcon3D`, `SpecialtyIcon3D`, `MedicalModel`
    - `Hero3D`, `Scene3D`, `AnimatedLogo3D`, `ParticleField`
    - `SlideTransition`

## Effects

- `src/components/effects/*` - visual effects:
    - `GlassElevation`, `LiquidMorph`, `MagneticTilt3D`
    - `OrchidBloom`, `ParallaxDepth`, `PrismHover`
    - `SilkReveal`, `VelvetFrame`

## Icons

- `src/components/icons/*` - specialty icons:
    - `AestheticMedicineIcon`, `AestheticGynecologyIcon`
    - `GeneralSurgeryIcon`, `LaryngologyIcon`
    - `OrthopedicsIcon`, `PlasticSurgeryIcon`

## Images

- `src/components/images/*` - image components:
    - `ProgressiveImage`, `ResponsiveImage`

## Loading

- `src/components/loading/*` - loading states:
    - `ContentSkeleton`, `ImageSkeleton`, `WebGLSkeleton`

## Performance & Deferred Loading

- `src/components/DeferredHomeSections.tsx` - Lazy loads below-fold homepage sections.
- `src/components/OptimizedImage.tsx` - Image component with automatic optimization.

## Image Components

- `src/components/images/ProgressiveImage.tsx` - Progressive image loading with blur-up effect.
- `src/components/images/ResponsiveImage.tsx` - Responsive images with srcset support.
- `src/components/PhotoGridCarousel.tsx` - Photo grid with carousel functionality.
- `src/components/RotatingImages.tsx` - Auto-rotating image showcase.

## Content Rendering

- `src/components/NewsContentRenderer.tsx` - Sanitized HTML content renderer with poll widgets.
- `src/app/components/AnalyticsTracker.tsx` - Analytics initialization and tracking.

## Our Center

- `src/components/OurCenter/*` - center info components:
    - `CenterGallery`, `FacilityStats`, `SafetyPillars`, `TechnologyFeatures`

## Services

- `src/components/Services/*` - service components:
    - `ServiceCard`

## Heavy/Optional

- `src/components/3d/*` and effect modules under `src/components/effects/*` are performance-sensitive and lazily loaded where possible.

---

## SEO Management Components

### ProcedureSeoFields (`src/components/admin/ProcedureSeoFields.tsx`)

Comprehensive SEO configuration panel for medical procedures with real-time scoring.

**Features:**

- Real-time SEO score analysis (0-100%)
- Visual score meters with color coding (red/yellow/green)
- Auto-generation of SEO fields via AI
- Polish transliteration for URL slugs (ą→a, ć→c, ę→e, ł→l, ń→n, ó→o, ś→s, ź→z, ż→z)
- Field validation with character counters
- Open Graph preview

**SEO Metrics Analyzed:**

1. Title length (30-60 characters optimal)
2. Meta description (120-160 characters optimal)
3. Slug validity (URL-safe, max 75 chars)
4. Keywords (3-10 keywords optimal)
5. Image alt text
6. Open Graph tags completeness
7. Canonical URL format
8. Readability score
9. Keyword density

### StaffSeoFields (`src/components/admin/StaffSeoFields.tsx`)

SEO configuration panel for staff/doctor profiles.

**Features:**

- Mirrors ProcedureSeoFields functionality
- Schema.org Physician structured data support
- Slug availability checking with real-time validation
- Staff-specific SEO recommendations
- Bio content analysis for keyword density

### SEO Quality Utilities (`src/lib/seoQuality.ts`)

SEO quality assurance library with duplicate detection.

**Features:**

- SimHash-based duplicate content detection (64-bit hashes)
- Content fingerprinting with n-gram analysis
- Canonical URL management
- Google indexation status tracking
- Content quality scoring (readability, keyword density)

---

## Patient Content Management Components

### PatientContentManager (`src/components/admin/PatientContentManager.tsx`)

Admin interface for managing "Dla Pacjentów" (For Patients) dynamic content.

**Features:**

- Content type selection (guide, preparation, faq, resource)
- Category assignment (before-visit, post-op, stay, finance, general)
- Icon picker (Lucide icons)
- File upload for downloadable resources
- Translation management via TranslationTabs integration
- AI-assisted content generation
- Publish/unpublish workflow with scheduling
- Drag-and-drop reordering

**Content Types:**

| Type          | Icon          | Purpose                                |
| ------------- | ------------- | -------------------------------------- |
| `guide`       | BookOpen      | Medical guides and educational content |
| `preparation` | ClipboardList | Pre-visit preparation instructions     |
| `faq`         | HelpCircle    | Frequently asked questions             |
| `resource`    | Download      | Downloadable documents                 |

---

## Location-Based SEO Components

### Location Management

Components for managing geographic targeting and location-procedure intersections.

**Location Types:** `city`, `region`, `country`, `metro_area`, `district`

**Entity Types:** `procedure`, `staff`, `news`, `patient_content`, `service`

### AI Content Generation

- `ai/generate-location-content/` - Generates E-E-A-T compliant content
- Content types: `full_page`, `summary`, `faq`, `meta`, `testimonial_prompt`
- Includes medical disclaimers and evidence-based guidelines

---

## News System Components

### NewsManager (`src/components/admin/NewsManager.tsx`)

Admin interface for managing news articles with the following features:

**Core Functionality:**

- List all news articles with pagination (50 items per page)
- Search articles by title, slug, excerpt, or author
- Filter by status: All, Published, Drafts
- Toggle publish status inline
- Delete articles with confirmation
- Navigate to article editor

**State Management:**

```typescript
- news: NewsArticle[]              // All loaded articles
- loading: boolean                 // Initial load state
- searchQuery: string              // Search input
- filterMode: 'all' | 'published' | 'draft'
- togglingId: number | null        // Article being toggled
- saveStatus: { type, message }    // Status notifications
```

**Auto-Refresh Behavior:**

- Refreshes on window focus event
- Refreshes on pageshow (browser back button)
- Refreshes when visibility changes to visible
- Uses `loadNews(false)` for silent refreshes

**Recent Changes (Feb 2026):**

1. **Search & Filter** - Added real-time search and status filtering
2. **SEO Indicators** - Shows SEO configuration status with badge
3. **Live Updates** - Auto-refresh on window focus/visibility change
4. **Route Consolidation** - Editor now uses `create?edit=slug` pattern
5. **Improved UX** - Loading skeletons, keyboard navigation, hover states

### NewsModal (`src/components/NewsModal.tsx`)

Premium glassmorphism modal for displaying news article content.

**Features:**

- Full-screen overlay with radial gradient backdrop
- Glassmorphism panel with multi-layer effects
- Hero image with gradient overlays
- Rich content rendering with `NewsContentRenderer`
- Author and date badges
- Smooth animations with Framer Motion

**Accessibility:**

- ARIA attributes: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`
- Focus trap using `useFocusTrap` hook
- Escape key handler for closing
- Body scroll lock when open
- Returns focus to trigger element on close
- Reduced motion support via `useReducedMotion`

**Animation Details:**

- Backdrop fade: 0.22s duration
- Panel entrance: scale 0.96→1, y 16→0, 0.36s with ease [0.22, 1, 0.36, 1]
- Staggered content animations: 0.08s, 0.14s, 0.22s, 0.28s, 0.35s delays
- Shimmer effect on load (respects reduced motion)

**Recent Changes (Feb 2026):**

1. **Accessibility Overhaul** - Added focus trap, escape handling, ARIA labels
2. **Portal Rendering** - Uses `createPortal` to render outside component tree
3. **i18n Support** - Date localization for pl/en/de locales
4. **Memoization** - Date formatting cached with `useMemo`
5. **Premium Styling** - Gold accent lines, radial highlights, gradient borders

### NewsContentRenderer (`src/components/NewsContentRenderer.tsx`)

Client component for rendering sanitized HTML news content with interactive widgets.

**Features:**

- Renders sanitized HTML content safely
- Poll widget with voting functionality
- ARIA live regions for poll updates
- Keyboard navigation (Arrow keys, Home, End, Enter/Space)

---

## Glassmorphism Components (Recent Updates)

The following components have been enhanced with glassmorphism design:

| Component        | File                                   | Key Features                                           |
| ---------------- | -------------------------------------- | ------------------------------------------------------ |
| StaffCarousel    | `src/components/StaffCarousel.tsx`     | Premium glass cards, wave animations, hover effects    |
| GlassPanel       | `src/components/shared/GlassPanel.tsx` | Gradient borders, radial highlights, scroll animations |
| HeroSection      | `src/components/Hero.tsx`              | Premium logo section, animated gradient                |
| Partners         | `src/components/Partners.tsx`          | Glassmorphism section design                           |
| Testimonials     | `src/components/Testimonials.tsx`      | Navigation, enhanced card styling                      |
| News             | `src/components/News.tsx`              | Premium glassmorphism design                           |
| FeaturedGallery  | `src/components/FeaturedGallery.tsx`   | Glassmorphism visual effects                           |
| Services         | `src/components/Services.tsx`          | Glassmorphism with scroll animations                   |
| ConsultationPage | `src/components/ConsultationPage.tsx`  | Premium glassmorphism effects                          |

---

## Admin Components (Recent Additions)

### SEO Management Components

#### ProcedureSeoFields (`src/components/admin/ProcedureSeoFields.tsx`)

Comprehensive SEO configuration panel for medical procedures.

**Features:**

- Real-time SEO score analysis (0-100%)
- Visual score meters with color coding (red/yellow/green)
- Auto-generation of SEO fields via AI
- Polish transliteration for URL slugs
- Field validation with character counters
- Open Graph preview

**Props Interface:**

```typescript
interface ProcedureSeoFieldsProps {
    name: string;
    slug: string;
    description: string;
    category: string;
    hasImage: boolean;
    imageUrl?: string;
    seoData: SeoFormData;
    onSeoChange: (data: SeoFormData) => void;
    onSlugChange?: (slug: string) => void;
}
```

**SEO Metrics Analyzed:**

1. Title length (30-60 characters optimal)
2. Meta description (120-160 characters optimal)
3. Slug validity (URL-safe, max 75 chars)
4. Keywords (3-10 keywords optimal)
5. Image alt text
6. Open Graph tags completeness
7. Canonical URL format
8. Readability score
9. Keyword density

#### StaffSeoFields (`src/components/admin/StaffSeoFields.tsx`)

SEO configuration panel for staff/doctor profiles.

**Features:**

- Mirrors ProcedureSeoFields functionality
- Schema.org Physician structured data support
- Slug availability checking with real-time validation
- Staff-specific SEO recommendations
- Bio content analysis for keyword density

**Additional Props:**

```typescript
interface StaffSeoFieldsProps {
    name: string;
    title: string;
    specialization: string;
    bio: string;
    existingId?: number | null; // For exclude in slug check
    // ... (inherited from ProcedureSeoFields)
}
```

---

### Patient Content Management

#### PatientContentManager (`src/components/admin/PatientContentManager.tsx`)

Admin interface for managing "Dla Pacjentów" (For Patients) dynamic content.

**Features:**

- Content type selection (guide, preparation, faq, resource)
- Category assignment (before-visit, post-op, stay, finance, general)
- Icon picker (Lucide icons)
- File upload for downloadable resources
- Translation management via TranslationTabs
- AI-assisted content generation
- Publish/unpublish workflow
- Drag-and-drop reordering

**Content Types:**

| Type          | Icon          | Purpose                                |
| ------------- | ------------- | -------------------------------------- |
| `guide`       | BookOpen      | Medical guides and educational content |
| `preparation` | ClipboardList | Pre-visit preparation instructions     |
| `faq`         | HelpCircle    | Frequently asked questions             |
| `resource`    | Download      | Downloadable documents                 |

---

### News Block Editor System

#### BlockEditor (`src/components/admin/news-editor/block-editor/BlockEditor.tsx`)

Main container for the block-based content editor.

**Features:**

- Drag-and-drop block reordering (@dnd-kit)
- Visual / Preview / HTML view modes
- Undo/Redo history (50 steps)
- Block insertion menu
- Keyboard shortcuts (Ctrl+Z, Ctrl+Y)

**Block Types Supported:**

| Block        | Type          | Description                        |
| ------------ | ------------- | ---------------------------------- |
| Paragraph    | `paragraph`   | Rich text with inline formatting   |
| Heading      | `heading`     | H2, H3, H4 with level options      |
| Image        | `image`       | With caption, alignment, alt text  |
| Quote        | `quote`       | Blockquote with attribution        |
| List         | `list`        | Bulleted lists                     |
| Ordered List | `orderedList` | Numbered lists                     |
| Table        | `table`       | Data tables with cells             |
| Divider      | `divider`     | Horizontal rule                    |
| Callout      | `callout`     | Highlighted info/tip/warning boxes |
| Code         | `code`        | Syntax-highlighted code blocks     |
| HTML         | `html`        | Raw HTML embed                     |
| Poll         | `poll`        | Interactive voting widget          |

#### InlineToolbar (`src/components/admin/news-editor/block-editor/InlineToolbar.tsx`)

Floating formatting toolbar for text selection.

**Features:**

- Appears on text selection
- Bold, italic, underline, strikethrough
- Text alignment (left, center, right, justify)
- Link insertion/editing
- Heading level conversion
- List conversion

#### BlockWrapper (`src/components/admin/news-editor/block-editor/BlockWrapper.tsx`)

Sortable wrapper for individual blocks.

**Features:**

- Drag handle for reordering
- Block actions menu (duplicate, delete, move)
- Focus state management
- Animation on reorder

#### BlockRenderer (`src/components/admin/news-editor/block-editor/BlockRenderer.tsx`)

Renders different block types based on type property.

#### EditableContent (`src/components/admin/news-editor/block-editor/EditableContent.tsx`)

Content-editable wrapper with cursor preservation.

**Features:**

- Preserves cursor position on updates
- Handles paste events (plain text, HTML, Word)
- Emits change events
- Manages focus state

#### Utility Modules

- `block-factory.ts` - Block creation helpers
- `html-parser.ts` - HTML to blocks conversion
- `html-serializer.ts` - Blocks to HTML export
- `selection.ts` - Text selection utilities

#### useBlockEditor Hook (`src/components/admin/news-editor/block-editor/hooks/useBlockEditor.ts`)

Main state management hook for the block editor with undo/redo history.
