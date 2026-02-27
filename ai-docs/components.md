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

## Our Center

- `src/components/OurCenter/*` - center info components:
    - `CenterGallery`, `FacilityStats`, `SafetyPillars`, `TechnologyFeatures`

## Services

- `src/components/Services/*` - service components:
    - `ServiceCard`

## Heavy/Optional

- `src/components/3d/*` and effect modules under `src/components/effects/*` are performance-sensitive and lazily loaded where possible.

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
