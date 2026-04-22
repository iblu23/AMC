# Components

## Server vs Client Component Boundaries

### Understanding Component Types

Next.js 15 App Router uses Server Components by default. Understanding when to use each type is critical for optimal performance.

#### Server Components (Default)

Server Components execute exclusively on the server:

```tsx
// Server Component - No 'use client' directive
import { db } from '@/db/drizzle';
import { procedures } from '@/db/schema';

export default async function ProcedureList() {
    // Direct database access - no API needed
    const data = await db.query.procedures.findMany();

    return (
        <ul>
            {data.map((proc) => (
                <li key={proc.id}>{proc.name}</li>
            ))}
        </ul>
    );
}
```

**Key characteristics:**

- No `'use client'` directive
- Can be async
- Access server-only resources (database, file system)
- Zero client JavaScript for pure Server Components
- Rendered to HTML on server
- Cannot use React hooks or browser APIs

#### Client Components

Client Components run in the browser with server-side pre-rendering:

```tsx
// Client Component - Must include 'use client'
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

export default function AnimatedCard({ children }) {
    const [isHovered, setIsHovered] = useState(false);

    return (
        <motion.div
            animate={{ scale: isHovered ? 1.02 : 1 }}
            onHoverStart={() => setIsHovered(true)}
            onHoverEnd={() => setIsHovered(false)}
        >
            {children}
        </motion.div>
    );
}
```

**Key characteristics:**

- Must include `'use client'` at the very top
- Can use all React hooks
- Can access browser APIs (window, document, localStorage)
- Included in client JavaScript bundle
- Pre-rendered on server, hydrated on client

### Component Type Decision Matrix

| Requirement                      | Server             | Client             |
| -------------------------------- | ------------------ | ------------------ |
| Database queries                 | ✅ Direct access   | ❌ Requires API    |
| SEO-critical content             | ✅ In initial HTML | ✅ In initial HTML |
| React hooks (useState/useEffect) | ❌ Not available   | ✅ Available       |
| Browser APIs                     | ❌ Not available   | ✅ Available       |
| Third-party React components     | ❌ Usually not     | ✅ Yes             |
| Bundle size optimization         | ✅ Zero JS         | ⚠️ Adds JS         |

### Component Type by Category

| Component              | Type   | Reason                               |
| ---------------------- | ------ | ------------------------------------ |
| `Hero`                 | Client | Animations, interactive elements     |
| `LandingHeader`        | Client | Scroll detection, mobile menu state  |
| `Partners`             | Client | Framer Motion animations             |
| `GlassPanel`           | Client | Motion animations, hover effects     |
| `FeaturedGallery`      | Client | Image interactions, lightbox         |
| `DeferredHomeSections` | Client | Dynamic imports, client-side loading |
| `AdminDashboard`       | Client | State management, forms              |
| `BookingManager`       | Client | Real-time updates, form handling     |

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
    - `ChatbotManager`, `TranslationTabs`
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

## Pricing & Price List

> See `ai-docs/pricing-system.md` for comprehensive documentation.

### Main Components

| Component                       | File                                               | Purpose           |
| ------------------------------- | -------------------------------------------------- | ----------------- |
| `UnifiedPriceList`              | `src/components/UnifiedPriceList.tsx` (1144 LOC)   | Main orchestrator |
| `UnifiedPriceListServerWrapper` | `src/components/UnifiedPriceListServerWrapper.tsx` | SSR wrapper       |
| `UnifiedPriceListClientIsland`  | `src/components/UnifiedPriceListClientIsland.tsx`  | Client island     |

### Header & Controls

| Component                   | File                                                   |
| --------------------------- | ------------------------------------------------------ |
| `PricingHeaderPanel`        | `src/components/pricing/PricingHeaderPanel.tsx`        |
| `PriceListInteractivePanel` | `src/components/pricing/PriceListInteractivePanel.tsx` |
| `ProcedureSearchBar`        | `src/components/pricing/ProcedureSearchBar.tsx`        |
| `CurrencySelector`          | `src/components/pricing/CurrencySelector.tsx`          |
| `ViewToggle`                | `src/components/pricing/ViewToggle.tsx`                |

### Category Navigation

| Component            | File                                            |
| -------------------- | ----------------------------------------------- |
| `CategoryList`       | `src/components/pricing/CategoryList.tsx`       |
| `CategoryCardHeader` | `src/components/pricing/CategoryCardHeader.tsx` |
| `categoryGrouping`   | `src/components/pricing/categoryGrouping.ts`    |
| `categoryMetadata`   | `src/components/pricing/categoryMetadata.ts`    |

### Doctor Selection

| Component               | File                                              |
| ----------------------- | ------------------------------------------------- |
| `DoctorSelectionCards`  | `src/components/pricing/DoctorSelectionCards.tsx` |
| `DoctorFilter`          | `src/components/pricing/DoctorFilter.tsx`         |
| `doctorDisplayOrdering` | `src/components/pricing/doctorDisplayOrdering.ts` |
| `priceScopeHeuristics`  | `src/components/pricing/priceScopeHeuristics.ts`  |

### Filter & State

| Component          | File                                          |
| ------------------ | --------------------------------------------- |
| `priceListFilters` | `src/components/pricing/priceListFilters.tsx` |
| `FilterSummary`    | `src/components/pricing/FilterSummary.tsx`    |
| `ResultsCounter`   | `src/components/pricing/ResultsCounter.tsx`   |

### Views & Display

| Component             | File                                             |
| --------------------- | ------------------------------------------------ |
| `ListView`            | `src/components/pricing/ListView.tsx`            |
| `PriceOverview`       | `src/components/pricing/PriceOverview.tsx`       |
| `PhysicianComparison` | `src/components/pricing/PhysicianComparison.tsx` |
| `PriceTag`            | `src/components/pricing/PriceTag.tsx`            |
| `ScopeBadge`          | `src/components/pricing/ScopeBadge.tsx`          |
| `InfoTooltip`         | `src/components/pricing/InfoTooltip.tsx`         |
| `PremiumSelect`       | `src/components/pricing/PremiumSelect.tsx`       |

### Typography & Design

| Component         | File                                        |
| ----------------- | ------------------------------------------- |
| `priceTypography` | `src/components/pricing/priceTypography.ts` |
| `tokens`          | `src/components/pricing/tokens.ts`          |

### Interactive Helpers

| Component               | File                                               |
| ----------------------- | -------------------------------------------------- |
| `DecisionHelper`        | `src/components/pricing/DecisionHelper.tsx`        |
| `PriceListIntroSection` | `src/components/pricing/PriceListIntroSection.tsx` |
| `PriceListFootnotes`    | `src/components/pricing/PriceListFootnotes.tsx`    |

### Skeletons & Loading

| Component                    | File                                                    |
| ---------------------------- | ------------------------------------------------------- |
| `PriceListHydrationSkeleton` | `src/components/pricing/PriceListHydrationSkeleton.tsx` |
| `PriceListSkeletonShell`     | `src/components/pricing/PriceListSkeletonShell.tsx`     |

### Central Export

- `src/components/pricing/index.ts` - 104 exports for all pricing components

### /cennik Page

- `src/app/[locale]/(marketing)/cennik/page.tsx` - Main price list route
- `src/app/[locale]/(marketing)/cennik/actions.ts` - Server actions

## Heavy/Optional

- `src/components/3d/*` and effect modules under `src/components/effects/*` are performance-sensitive and lazily loaded where possible.

## Medical Travel Components

- `src/components/medical-travel/*` - Medical tourism wizard and tools:
    - `WizardShell`, `WizardPhaseIndicator` - Multi-phase wizard navigation
    - `ConciergeChat` - AI-powered travel concierge chat
    - `CostComparisonWidget` - Cross-country price comparison
    - `TravelDossier` - Personalized travel document generator
    - `MedicalTravelWidget` - Embeddable travel CTA widget
    - `phases/` - Individual wizard phase components
    - `shared/` - Shared medical travel sub-components

## Landing Components

- `src/components/landing/*` - Landing page specific components.

## Cookie & Privacy Components

- `src/components/cookies/*` - Cookie consent banner/management.
- `src/components/privacy/*` - Privacy policy display.
- `src/components/terms/*` - Terms of service display.
- `src/components/documents/*` - Document viewer components.

## UI Primitives

- `src/components/ui/*` - Base UI components.
- `src/components/motion/*` - Animation components:
    - `PageTransitionOrchestrator.tsx` - Page transition animations

## Performance Components

- `src/components/performance/*` - Performance monitoring UI.

## Additional Top-Level Components

- `CurrencySelector.tsx` - Currency preference selector.
- `UnifiedPriceList.tsx` - Unified price list display.
- `BreadcrumbNav.tsx` - Breadcrumb navigation.
- `StructuredData.tsx` - Schema.org structured data injection.
- `ScrollRevealContainer.tsx` - Scroll-based reveal wrapper.
- `AnimatedSection.tsx` - Animated section wrapper.
- `ErrorBoundary.tsx` - React error boundary.
- `WebGLErrorBoundary.tsx` - WebGL-specific error boundary.
- `ProtectedRoute.tsx` - Auth-required route wrapper.
- `AdminLayout.tsx` - Admin layout wrapper.
- `PublicLayout.tsx` - Public layout wrapper.
- `TransitionLink.tsx` - View transition link.
- `BookingWidget.tsx` - Booking CTA widget.
- `ProcedureCard.tsx` - Procedure display card.
- `ProcedureFilters.tsx` - Procedure filter controls.
- `ProcedureModal.tsx` - Procedure detail modal.
- `StaffModal.tsx` - Staff detail modal.
- `CertificationsModal.tsx` - Certifications modal.
- `GalleryModal.tsx` - Gallery image modal.
- `NewsModal.tsx` - News article modal.
- `MagneticButton.tsx` - Interactive magnetic button effect.
- `HeartbeatSeparator.tsx` - Decorative heartbeat line.
- `FacialSilhouette.tsx` - Decorative facial silhouette.
- `HelixIcon.tsx` - DNA helix icon.
- `LiquidClinicalIcon.tsx` - Liquid clinical icon.
- `MedicalCursor.tsx` - Custom medical cursor.
- `PageIntroBackground.tsx` - Page intro background effect.
- `SectionIntroBackground.tsx` - Section intro background effect.
- `LuxuryImage.tsx` - Premium image display.
- `LoadingOverlay.tsx` - Global loading overlay.
- `SkeletonLoader.tsx` - Generic skeleton loader.

---

## Component Hierarchy & Dynamic Import Strategy

### Marketing Page Component Tree

```
HomePage (Server Component)
├── JSON-LD Schema Scripts (Server)
├── ScrollNarrativeSection (Client)
│   └── Hero (Client - 'use client')
│       ├── SafePremiumBackground (Client - 3D/WebGL)
│       ├── LandingHeader (Client - scroll detection)
│       └── Hero content
├── ScrollNarrativeSection (Client)
│   ├── FeaturedGallery (Dynamic - SSR enabled)
│   │   └── ProgressiveImage (Client)
│   └── AboutSection (Dynamic - SSR enabled)
├── DeferredHomeSections (Client wrapper)
│   ├── FeaturedProcedures (Dynamic - ssr: false)
│   ├── News (Dynamic - ssr: false)
│   └── Testimonials (Dynamic - ssr: false)
└── Partners (Dynamic - SSR enabled)
    └── PartnerLogo (Client)
        └── motion.div animations
```

### Dynamic Import Patterns

#### Pattern 1: Critical Content (Static Import)

```tsx
// page.tsx - Static import for above-fold critical content
import Hero from '@/components/Hero';

export default function Page() {
    return <Hero />; // Included in initial bundle
}
```

#### Pattern 2: SEO-Important Content (Dynamic with SSR)

```tsx
// Dynamic import but pre-rendered on server for SEO
const Partners = dynamic(() => import('@/components/Partners'));
const AboutSection = dynamic(() => import('@/components/AboutSection'));

export default function Page() {
    return (
        <>
            <AboutSection /> {/* SSR for SEO */}
            <Partners /> {/* SSR for partner logo visibility */}
        </>
    );
}
```

#### Pattern 3: Below-Fold Content (Client-Only)

```tsx
// DeferredHomeSections.tsx
'use client';

const FeaturedProcedures = dynamic(() => import('@/components/FeaturedProcedures'), {
    ssr: false, // Client-only rendering
    loading: () => null, // No loading state to prevent layout shift
});

export default function DeferredHomeSections() {
    const [show, setShow] = useState(false);

    useEffect(() => {
        // Defer loading until after critical content
        const timer = setTimeout(() => setShow(true), 250);
        return () => clearTimeout(timer);
    }, []);

    return show ? <FeaturedProcedures /> : null;
}
```

#### Pattern 4: Heavy 3D Components (Lazy + No SSR)

```tsx
// Lazy load heavy 3D components
const PremiumBackground = dynamic(() => import('@/components/3d/PremiumBackground'), {
    ssr: false,
    loading: () => <div className="bg-gradient-to-b from-gray-900 to-gray-800" />,
});
```

### SSR Configuration Reference

| Pattern           | `ssr` Option        | Loading      | Use Case          |
| ----------------- | ------------------- | ------------ | ----------------- |
| Critical          | N/A (static)        | N/A          | Hero, header      |
| SEO-Important     | `true` or undefined | Optional     | Partners, About   |
| Below-fold        | `false`             | `() => null` | Deferred sections |
| Browser-only      | `false`             | Fallback     | 3D backgrounds    |
| Heavy interactive | `false`             | Skeleton     | Charts, maps      |

### Component Loading Priority

```
Priority 1: Critical Path (Immediate)
├── Hero
├── LandingHeader
└── SafePremiumBackground (with fallback)

Priority 2: Important (After critical)
├── FeaturedGallery
├── AboutSection
└── Partners

Priority 3: Deferred (requestIdleCallback)
├── FeaturedProcedures (0ms delay)
├── News (250ms delay)
└── Testimonials (500ms delay)

Priority 4: Interaction-triggered
├── Modals
├── Lightboxes
└── ChatWidget
```

### Performance Optimization Rules

1. **Use Server Components by default** - Only add `'use client'` when necessary
2. **Static import critical content** - Hero, navigation, above-fold
3. **Dynamic import with SSR for SEO** - Content that should be indexed
4. **ssr: false for below-fold** - Defer loading until after initial paint
5. **Provide loading fallbacks** - Prevent layout shift with skeletons
6. **Use requestIdleCallback** - Load non-critical content during idle time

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

## International Patient Components (Medical Tourism)

Components for targeting international patients seeking plastic surgery in Poland.

### SatellitePageClient (`src/components/international/SatellitePageClient.tsx`)

Main client-side wrapper for country-specific landing pages.

**Props:**

```typescript
interface SatellitePageClientProps {
    country: 'us' | 'uk' | 'de';
    title: string;
    subtitle: string;
    description: string;
}
```

**Features:**

- Country-specific configuration via `COUNTRY_CONFIG`
- Dynamic badge generation (savings range, languages)
- Composes all international sections
- Uses global LLM chatbot (`src/components/ChatWidget.tsx`) mounted by marketing shell

### InternationalHero (`src/components/international/InternationalHero.tsx`)

Hero section optimized for international patient conversion.

**Features:**

- Country flag emoji display
- Multi-language badge support
- Trust indicators (EU standards, board certifications)
- Animated entrance with Framer Motion
- Glassmorphism styling

### WhyPolandSection (`src/components/international/WhyPolandSection.tsx`)

Value proposition section explaining benefits of choosing Poland.

**Features:**

- Cost savings comparison (50-75% vs home country)
- EU medical standards highlighting
- Geographic proximity (for German patients)
- English-speaking team emphasis
- Glassmorphism card layout

### PricingComparison (`src/components/international/PricingComparison.tsx`)

Interactive price comparison table by procedure and currency.

**Features:**

- Multi-currency display (PLN, EUR, GBP, USD)
- Procedure filtering by category
- Savings percentage calculation
- Mobile-responsive accordion layout
- Currency conversion based on country

### PatientJourneySection (`src/components/international/PatientJourneySection.tsx`)

Step-by-step visualization of the medical tourism journey.

**Features:**

- 5-step journey: Inquiry → Consultation → Travel → Procedure → Recovery
- Airport transfer information (SZZ and BER)
- Timeline visualization
- Glassmorphism step cards
- Animated transitions

### AccommodationRecoverySection (`src/components/international/AccommodationRecoverySection.tsx`)

Information about stay options and recovery support.

**Features:**

- Recommended stay duration by procedure
- Recovery timeline phases
- Accommodation recommendations
- Post-operative care details
- Language support information

### InternationalFAQSection (`src/components/international/InternationalFAQSection.tsx`)

Country-specific FAQ accordion with localized content.

**Features:**

- Country-specific FAQ data (USA_FAQS, UK_FAQS, GERMANY_FAQS)
- Expandable accordion interface
- Categorized questions
- Glassmorphism styling
- Animated open/close transitions

### Data Layer (`src/components/international/internationalData.ts`)

Centralized data source for all international patient components.

**Exports:**

```typescript
// Clinic Information
CLINIC_INFO: {
    name: string;
    address: string;
    airport: string;
    alternateAirport: string;
    languages: string[];
    certifications: string[];
}

// Procedures with Pricing
PROCEDURES: ProcedureRecoveryInfo[]
// Includes: Rhinoplasty, Breast Augmentation, Facelift, Liposuction, etc.

// Country Configurations
COUNTRY_CONFIG: {
    us: { name, flagEmoji, currency, savingsRange, faqs }
    uk: { name, flagEmoji, currency, savingsRange, faqs }
    de: { name, flagEmoji, currency, savingsRange, faqs }
}

// FAQ Collections
USA_FAQS, UK_FAQS, GERMANY_FAQS: FAQItem[]
```

---

## News Block Editor Components

Block-based content editor for news articles with drag-and-drop support.

### BlockEditor (`src/components/admin/news-editor/block-editor/BlockEditor.tsx`)

Main container for the block-based editing experience.

**Features:**

- Drag-and-drop block reordering (@dnd-kit/sortable)
- Full undo/redo history stack
- Keyboard shortcuts (Ctrl+Z, Ctrl+Y)
- Block add/remove/move operations

### Block Types

| Component        | Type          | Description                                |
| ---------------- | ------------- | ------------------------------------------ |
| ParagraphBlock   | `paragraph`   | Rich text paragraph with inline formatting |
| HeadingBlock     | `heading`     | H2, H3, H4 headings                        |
| ImageBlock       | `image`       | Image with caption and alignment options   |
| QuoteBlock       | `quote`       | Blockquote with attribution                |
| ListBlock        | `list`        | Bulleted/unordered lists                   |
| OrderedListBlock | `orderedList` | Numbered lists                             |
| TableBlock       | `table`       | Data tables with cells                     |
| DividerBlock     | `divider`     | Horizontal rule separator                  |
| CalloutBlock     | `callout`     | Highlighted info/warning boxes             |
| CodeBlock        | `code`        | Syntax-highlighted code                    |
| HtmlBlock        | `html`        | Raw HTML embed                             |
| PollBlock        | `poll`        | Interactive voting widget                  |

### Supporting Components

- **BlockWrapper** - Sortable wrapper with drag handle
- **BlockRenderer** - Type-based block component router
- **InlineToolbar** - Floating formatting toolbar for text selection
- **EditableContent** - Content-editable wrapper with cursor preservation

### Utilities

- `block-factory.ts` - Block creation helpers
- `html-parser.ts` - HTML to blocks conversion
- `html-serializer.ts` - Blocks to HTML export
- `selection.ts` - Text selection and range utilities

### Features

- Smart paste from Word/Google Docs
- ARIA labels and keyboard navigation
- Focus management and focus trap
- Reduced motion support
- Body scroll lock for modals
- Paste handling with format stripping

### SEO Sentinel (`src/components/admin/SeoSentinel.tsx`, `src/lib/seoSentinel.ts`)

Centralized SEO validation system with configurable profiles for different content types.

**Files:**

- `src/components/admin/SeoSentinel.tsx` - UI component for displaying SEO validation results
- `src/lib/seoSentinel.ts` - Core validation engine
- `src/config/seoSentinelProfiles.ts` - Profile configuration

**Features:**

- Profile-based validation (procedures, staff, news, local-seo, patient-content)
- Weighted scoring system for different SEO factors
- Configurable thresholds for publish gating
- Schema.org validation with required field checking
- Hreflang validation for multilingual content
- Real-time level indicators (red/yellow/green)

**Profile Configuration:**

```typescript
type SeoSentinelProfile =
    | 'default'
    | 'procedures'
    | 'staff'
    | 'news'
    | 'local-seo'
    | 'patient-content';

interface SeoSentinelProfileConfig {
    weights: {
        metaTitle: number;
        metaDescription: number;
        h1: number;
        slug: number;
        schema: number;
        hreflang: number;
    };
    thresholds: {
        green: number; // Score for green status
        yellow: number; // Score for yellow status
        publish: number; // Minimum to publish
        publishDraft: number; // Minimum for draft
    };
}
```

**Recommended Thresholds:**

| Profile           | Green ≥ | Yellow ≥ | Publish ≥ | Publish Draft ≥ |
| ----------------- | ------- | -------- | --------- | --------------- |
| `procedures`      | 82      | 55       | 74        | 64              |
| `staff`           | 82      | 55       | 74        | 64              |
| `news`            | 80      | 52       | 75        | 62              |
| `local-seo`       | 82      | 55       | 80        | 65              |
| `patient-content` | 78      | 50       | 68        | 58              |
| `default`         | 80      | 50       | 70        | 60              |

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
