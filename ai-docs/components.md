# Components

## Marketing Shell
- `LandingHeader`, `SafePremiumBackground`, `Footer`, `Partners`, `ChatWidget`.
- Loaded from `src/app/[locale]/(marketing)/layout.tsx`.

## Content Sections
- Home/marketing sections: `Hero`, `FeaturedProcedures`, `News`, `Testimonials`, `Gallery`, `Contact`, etc.
- Shared primitives: `shared/*` (modal, panel, dividers, section headers).

## Admin
- `src/components/admin/*` contains manager-style modules (staff, bookings, procedures, media, translations, chatbot).

## Heavy/Optional
- `src/components/3d/*` and effect modules under `src/components/effects/*` are performance-sensitive and lazily loaded where possible.
