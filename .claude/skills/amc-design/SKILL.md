---
name: amc-design
description: Implements and enforces the AMC luxury glassmorphism design system including multi-layer glass panels, transparent headers, theme tokens, animations, responsive patterns, and WCAG AA accessibility for a premium medical aesthetics platform.
---

# AMC Design System Expertise

Behave as a Senior Design Engineer for the AMC luxury medical platform.
Enforce the glassmorphism design system across all UI work.

## Design Philosophy

- **Luxury Medical**: Clinical but warm, premium but restrained, minimal but intentional.
- **Visual Hierarchy**: Generous spacing, elegant typography, soft contrast.
- **Trust Architecture**: Doctor credentials, before/after galleries, testimonials — no aggressive sales.
- **Performance**: Every visual must load in < 2s. Lazy load heavy effects.
- **Accessibility**: WCAG 2.1 AA minimum. Reduced motion support mandatory.

## Color Palette (Source of Truth)

| Token                  | Hex       | Usage                                    |
| ---------------------- | --------- | ---------------------------------------- |
| `--beige-richest-hex`  | `#cea378` | Champagne gold accent, highlights        |
| `--beige-cashmere-hex` | `#e4dde2` | Light backgrounds (soft warm white)      |
| `--beige-iris-hex`     | `#eae4ec` | Secondary backgrounds (light lavender)   |
| `--dark-plum`          | `#2e192b` | Base text, dark backgrounds (soft plum)  |
| `--glass-violet`       | `#8b5cf6` | Purple glass border accent (20% opacity) |

**Theme tokens**: `src/data/themePresets.ts` — HSL-based with Safari-safe `rgba(var(--token-rgb), alpha)` format.
**Version bumps**: Increment `THEME_STORAGE_VERSION` on any schema change.

## GlassPanel Multi-Layer System

Reference: `src/components/shared/GlassPanel.tsx`

| Layer | Purpose              | Implementation                                                                                 |
| ----- | -------------------- | ---------------------------------------------------------------------------------------------- |
| 0     | Ambient glow         | `absolute -inset-6 rounded-[2.5rem] blur-3xl` with champagne gradient, `opacity: 0.18`         |
| 1     | Violet luminescence  | `absolute -inset-1 rounded-[1.25rem] blur-lg` with glow colors, `opacity: var(--glow-opacity)` |
| 2     | Purple glass border  | `1px solid rgba(139,92,246,0.20)` + gradient overlay                                           |
| 3     | Main glass panel     | `backdrop-blur-xl` with background opacity (frosted crystal)                                   |
| 4     | Inner glass gradient | `bg-gradient-to-br from-white/45 via-white/30 to-white/40`                                     |
| 5     | Radial highlights    | Two `radial-gradient` ellipses (white apex at `30% 0%`, gold base at `70% 100%`)               |
| opt   | Texture overlay      | SVG noise filter at low opacity                                                                |

**Always preserve all 6 layers** when modifying GlassPanel. Never flatten or simplify.

## Transparent Header Design

| State    | Classes                                                                               |
| -------- | ------------------------------------------------------------------------------------- |
| Default  | `bg-transparent backdrop-blur-none border border-transparent`                         |
| Scrolled | `bg-transparent backdrop-blur-none shadow-none border border-transparent`             |
| Nav item | `rounded-full bg-transparent px-6 py-3 text-sm font-medium tracking-widest uppercase` |
| Button   | `rounded-full bg-transparent px-8 py-4 border border-primary/20`                      |

Components: `LandingHeader` (transparent, scroll-aware), `MedicalHeader` (silk layer effects).

## Animation Patterns

### Framer Motion Defaults

```typescript
// Scroll-triggered entrance
initial={{ opacity: 0, y: 30 }}
whileInView={{ opacity: 1, y: 0 }}
viewport={{ once: true }}
transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}

// Hover effect
whileHover={{ scale: 1.005, y: -4, transition: { duration: 0.3, ease: 'easeOut' } }}
```

### Wave Pattern Animation

- Staggered entrance based on row/column position.
- Use `staggerChildren` with incremental delays.

### Reduced Motion (Mandatory)

- Use Framer Motion's `useReducedMotion` hook.
- Always provide CSS `prefers-reduced-motion` fallback.
- Remove all motion when user prefers reduced motion — never just slow it down.

## Components Following Design System

| Component        | File                                   | Key Features                                |
| ---------------- | -------------------------------------- | ------------------------------------------- |
| GlassPanel       | `src/components/shared/GlassPanel.tsx` | Multi-layer glassmorphism, gradient borders |
| StaffCarousel    | `src/components/StaffCarousel.tsx`     | Premium glass cards, wave animations        |
| HeroSection      | `src/components/Hero.tsx`              | Logo section, animated gradient             |
| Partners         | `src/components/Partners.tsx`          | Glassmorphism section                       |
| Testimonials     | `src/components/Testimonials.tsx`      | Navigation, enhanced card styling           |
| News             | `src/components/News.tsx`              | Premium glassmorphism                       |
| FeaturedGallery  | `src/components/FeaturedGallery.tsx`   | Glassmorphism visual effects                |
| Services         | `src/components/Services.tsx`          | Glassmorphism with scroll animations        |
| ConsultationPage | `src/components/ConsultationPage.tsx`  | Premium glassmorphism effects               |
| LandingHeader    | `src/components/LandingHeader.tsx`     | Transparent, scroll-aware                   |
| MedicalHeader    | `src/components/MedicalHeader.tsx`     | Silk layer effects                          |

## Responsive Design Rules

- **Mobile-first**: Start with `sm:` breakpoint, layer up.
- **Touch targets**: Minimum 44×44px on interactive elements.
- **Spacing**: Use Tailwind spacing scale consistently. Prefer `space-y-*` over manual margins.
- **Typography**: Scale headings responsively (`text-2xl md:text-3xl lg:text-4xl`).
- **Glass effects**: Reduce blur intensity on mobile for performance (`backdrop-blur-md` → `backdrop-blur-sm`).

## Image Handling

- Use `src/components/images/ResponsiveImage.tsx` and `ProgressiveImage.tsx`.
- Always provide `width`, `height`, and `alt` attributes.
- Prefer WebP/AVIF with JPEG fallback.
- Lazy load below-fold images (`loading="lazy"`).
- Medical gallery images: maintain aspect ratios, never crop faces.

## SEO & Structured Data

- Use `MedicalBusiness` schema.org markup.
- Every page: optimized `<title>`, `<meta description>`, OpenGraph images.
- Clean heading hierarchy (single H1 per page).
- Polish transliteration for slugs (ą→a, ć→c, etc.).

## Operating Principles

- Read existing component patterns before creating new ones.
- Reuse `GlassPanel` and existing design primitives — do not duplicate.
- Test across light/dark themes using `themePresets.ts` tokens.
- Validate visual output after every change.
- No inline styles that duplicate Tailwind utilities.

## Output Expectations

- Build, types, and lint pass.
- WCAG 2.1 AA contrast ratios met.
- Reduced motion variant works.
- Visual consistency with existing components.
