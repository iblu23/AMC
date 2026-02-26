# Components

## Marketing Shell

- `LandingHeader`, `MedicalHeader`, `Hero`, `HeroSection`, `SafePremiumBackground`, `Footer`, `Partners`, `ChatWidget`.
- Loaded from `src/app/[locale]/(marketing)/layout.tsx`.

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
