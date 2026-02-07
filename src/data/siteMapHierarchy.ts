/**
 * Site-Map Hierarchy Definition
 * 
 * Defines the complete page-to-section-to-object mapping for the AMC-VISION
 * Theme Editor Orchestrator. Each page contains sections identified by data-bp
 * attributes, and each section contains specific styleable objects.
 */

export interface StyleableObject {
  id: string;
  name: string;
  description: string;
  cssTargets: string[];  // CSS selectors to target
  tokenMappings: {
    property: string;
    token: string;
    defaultValue?: string;
  }[];
  editableText?: {
    key: string;           // unique localStorage key for text override
    defaultValue: string;  // default/original text
    multiline?: boolean;   // true for paragraphs, false for single-line
  };
}

export interface PageSection {
  id: string;
  name: string;
  dataBp: string;  // data-bp attribute value
  description: string;
  objects: StyleableObject[];
}

export interface SitePage {
  id: string;
  name: string;
  route: string;
  icon: string;
  description: string;
  sections: PageSection[];
}

export interface SiteManifest {
  version: string;
  pages: SitePage[];
  globalTokens: Record<string, string>;
  lastUpdated: string;
}

// ─── Page Definitions ──────────────────────────────────────────────────────────

export const SITE_PAGES: SitePage[] = [
  {
    id: 'home',
    name: 'Home',
    route: '/',
    icon: 'Home',
    description: 'Landing page with hero, gallery, about, featured procedures, news, partners, and footer',
    sections: [
      // ── 1. Hero Section ──────────────────────────────────────────────────────
      {
        id: 'home-hero',
        name: 'Hero Section',
        dataBp: 'hero',
        description: 'Full-screen hero with glass panel, team carousel, and specialties grid',
        objects: [
          {
            id: 'hero-glass-panel',
            name: 'Hero Glass Panel',
            description: '4-layer card: glow → gradient border → surface-elevated → surface-glass',
            cssTargets: ['#start .surface-elevated', '#start .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--glass-bg' },
              { property: 'backdrop-filter', token: '--glass-blur' },
              { property: 'border-color', token: '--glass-border' },
              { property: 'box-shadow', token: '--glass-shadow' },
              { property: 'border-radius', token: '--glass-radius', defaultValue: '1.25rem' },
              { property: 'max-width', token: '--glass-panel-max-width', defaultValue: '1600px' },
              { property: 'min-height', token: '--glass-panel-min-height', defaultValue: '0px' },
              { property: 'padding', token: '--glass-panel-padding', defaultValue: '24px' },
            ],
          },
          {
            id: 'hero-glow-layer',
            name: 'Glow Layer',
            description: 'Outer glow gradient blur behind glass panel',
            cssTargets: ['#start .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--hero-glow-bg' },
              { property: 'filter', token: '--hero-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--hero-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'hero-gradient-border',
            name: 'Gradient Border',
            description: 'Animated gradient border ring from-primary to-accent',
            cssTargets: ['#start .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--hero-border-gradient' },
              { property: 'opacity', token: '--hero-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'hero-decorative-line-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px] divider above headline',
            cssTargets: ['#start .surface-glass .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--hero-line-gradient' },
              { property: 'height', token: '--hero-line-height', defaultValue: '2px' },
            ],
          },
          {
            id: 'hero-headline',
            name: 'Headline',
            description: 'font-script h1 with 3 text spans (line1Start, highlight, line2)',
            cssTargets: ['#start h1', '#start .font-script'],
            tokenMappings: [
              { property: 'color', token: '--text-hero-headline' },
              { property: 'text-shadow', token: '--shadow-hero-headline' },
              { property: 'font-size', token: '--typo-hero-headline-size' },
              { property: 'font-weight', token: '--typo-hero-headline-weight', defaultValue: '600' },
              { property: 'line-height', token: '--typo-hero-headline-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-hero-headline-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-hero-headline-transform', defaultValue: 'none' },
              { property: 'max-width', token: '--hero-headline-max-width', defaultValue: '900px' },
            ],
            editableText: { key: 'hero-headline', defaultValue: 'Art Medical Center', multiline: false },
          },
          {
            id: 'hero-description',
            name: 'Description',
            description: 'Subtitle paragraph below headline',
            cssTargets: ['#start .surface-glass p'],
            tokenMappings: [
              { property: 'color', token: '--text-hero-description' },
              { property: 'font-size', token: '--typo-hero-desc-size' },
              { property: 'font-family', token: '--typo-hero-desc-family', defaultValue: 'body' },
              { property: 'max-width', token: '--hero-description-max-width', defaultValue: '800px' },
            ],
            editableText: { key: 'hero-description', defaultValue: 'Medycyna estetyczna i chirurgia plastyczna na najwyższym poziomie', multiline: true },
          },
          {
            id: 'hero-cta-primary',
            name: 'Primary CTA Button',
            description: 'CTA link to /kontakt with cta-animated-border wrapper',
            cssTargets: ['#start .cta-animated-border:first-child .btn-premium'],
            tokenMappings: [
              { property: 'background', token: '--bg-cta-primary' },
              { property: 'color', token: '--text-cta-primary' },
              { property: 'box-shadow', token: '--shadow-cta-primary' },
              { property: 'border-radius', token: '--radius-cta', defaultValue: '9999px' },
              { property: 'padding', token: '--padding-cta', defaultValue: '1.25rem 1.5rem' },
              { property: 'font-family', token: '--typo-cta-primary-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-cta-primary-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'hero-cta-primary', defaultValue: 'Umów wizytę', multiline: false },
          },
          {
            id: 'hero-cta-secondary',
            name: 'Secondary CTA Button',
            description: 'CTA link to /nasze-centrum with cta-animated-border wrapper',
            cssTargets: ['#start .cta-animated-border:last-child .btn-premium'],
            tokenMappings: [
              { property: 'background', token: '--bg-cta-secondary' },
              { property: 'color', token: '--text-cta-secondary' },
              { property: 'box-shadow', token: '--shadow-cta-secondary' },
              { property: 'border-radius', token: '--radius-cta-secondary', defaultValue: '9999px' },
              { property: 'font-family', token: '--typo-cta-secondary-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-cta-secondary-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'hero-cta-secondary', defaultValue: 'Nasze centrum', multiline: false },
          },
          {
            id: 'hero-cta-animated-border',
            name: 'CTA Animated Border',
            description: 'Rotating gradient border wrapper around CTA buttons',
            cssTargets: ['#start .cta-animated-border'],
            tokenMappings: [
              { property: 'border-color', token: '--cta-border-gradient' },
              { property: 'border-radius', token: '--cta-border-radius', defaultValue: '9999px' },
            ],
          },
          {
            id: 'hero-decorative-line-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider below CTA buttons',
            cssTargets: ['#start .surface-glass .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--hero-line-bottom-gradient' },
              { property: 'height', token: '--hero-line-bottom-height', defaultValue: '2px' },
            ],
          },
          {
            id: 'hero-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated overlay sweep across glass panel',
            cssTargets: ['#start .surface-glass > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--hero-shimmer-gradient' },
              { property: 'opacity', token: '--hero-shimmer-opacity', defaultValue: '0.15' },
            ],
          },
          {
            id: 'hero-team-carousel',
            name: 'Team Photos Carousel',
            description: 'Auto-advancing photo carousel from home_team gallery section',
            cssTargets: ['#start .rounded-2xl.overflow-hidden.shadow-xl'],
            tokenMappings: [
              { property: 'border-radius', token: '--carousel-radius', defaultValue: '1rem' },
              { property: 'box-shadow', token: '--carousel-shadow' },
              { property: 'max-width', token: '--carousel-max-width', defaultValue: '1024px' },
              { property: 'aspect-ratio', token: '--carousel-aspect-ratio', defaultValue: '16/7' },
            ],
          },
          {
            id: 'hero-team-label',
            name: 'Team Section Label',
            description: '"Nasz Zespół" uppercase text above carousel',
            cssTargets: ['#start .text-primary.uppercase.tracking-\\[0\\.2em\\]'],
            tokenMappings: [
              { property: 'color', token: '--text-team-label' },
              { property: 'font-size', token: '--typo-team-label-size', defaultValue: '0.75rem' },
              { property: 'letter-spacing', token: '--typo-team-label-tracking', defaultValue: '0.2em' },
              { property: 'font-family', token: '--typo-team-label-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-team-label-transform', defaultValue: 'uppercase' },
            ],
            editableText: { key: 'hero-team-label', defaultValue: 'Nasz Zespół', multiline: false },
          },
          {
            id: 'hero-team-gradient-overlay',
            name: 'Carousel Gradient Overlay',
            description: 'from-black/20 gradient overlay on carousel photos',
            cssTargets: ['#start .rounded-2xl .bg-gradient-to-t'],
            tokenMappings: [
              { property: 'background', token: '--carousel-overlay-gradient' },
            ],
          },
          {
            id: 'hero-team-conic-border',
            name: 'Carousel Conic Border',
            description: 'Gradient ring around carousel from-primary/30 to-accent/30',
            cssTargets: ['#start .rounded-2xl > div[style*="z-index: -1"]'],
            tokenMappings: [
              { property: 'background', token: '--carousel-conic-gradient' },
            ],
          },
          {
            id: 'hero-team-nav-buttons',
            name: 'Carousel Nav Buttons',
            description: 'Prev/Next ChevronLeft/ChevronRight buttons, visible on hover',
            cssTargets: ['#start .rounded-2xl button'],
            tokenMappings: [
              { property: 'background', token: '--carousel-nav-bg', defaultValue: 'rgba(255,255,255,0.2)' },
              { property: 'backdrop-filter', token: '--carousel-nav-blur', defaultValue: 'blur(12px)' },
              { property: 'border-color', token: '--carousel-nav-border', defaultValue: 'rgba(255,255,255,0.3)' },
              { property: 'color', token: '--carousel-nav-icon-color', defaultValue: '#fff' },
            ],
          },
          {
            id: 'hero-team-dots',
            name: 'Carousel Dot Indicators',
            description: 'Up to 10 dot indicators for carousel slides',
            cssTargets: ['#start .rounded-2xl .rounded-full.w-2.h-2'],
            tokenMappings: [
              { property: 'background', token: '--carousel-dot-bg', defaultValue: 'rgba(255,255,255,0.4)' },
              { property: 'background', token: '--carousel-dot-active-bg', defaultValue: '#fff' },
            ],
          },
          {
            id: 'hero-lc-panel',
            name: 'Liquid Clinical Panel',
            description: 'Container panel for 6 Liquid Clinical specialty icons with glow + gradient border',
            cssTargets: ['[data-bp="hero-liquid-clinical"]', '[data-bp="hero-liquid-clinical"] .surface-elevated'],
            tokenMappings: [
              { property: 'background', token: '--lc-panel-bg' },
              { property: 'box-shadow', token: '--lc-panel-shadow' },
              { property: 'border-radius', token: '--lc-panel-radius', defaultValue: '1.25rem' },
              { property: 'padding', token: '--lc-panel-padding', defaultValue: '1.5rem 2rem' },
              { property: 'gap', token: '--lc-grid-gap', defaultValue: '2rem' },
              { property: 'max-width', token: '--lc-panel-max-width', defaultValue: '1024px' },
              { property: 'min-height', token: '--lc-panel-min-height', defaultValue: '0px' },
            ],
          },
          {
            id: 'hero-lc-shell',
            name: 'LC Icon Shell',
            description: 'Frosted glass container with 3D magnetic tilt, backdrop-filter blur(12px)',
            cssTargets: ['.liquid-clinical-shell'],
            tokenMappings: [
              { property: 'width', token: '--lc-shell-size', defaultValue: '5.5rem' },
              { property: 'border-radius', token: '--lc-shell-radius', defaultValue: '1.15rem' },
              { property: 'box-shadow', token: '--lc-shell-shadow' },
              { property: 'box-shadow', token: '--lc-shell-shadow-hover' },
            ],
          },
          {
            id: 'hero-lc-frost',
            name: 'LC Frost Layer',
            description: 'Translucent frosted glass inside shell — backdrop-blur(12px) saturate(1.4)',
            cssTargets: ['.liquid-clinical-frost'],
            tokenMappings: [
              { property: 'background', token: '--lc-frost-bg', defaultValue: 'rgba(255,255,255,0.88)' },
              { property: 'backdrop-filter', token: '--lc-frost-blur', defaultValue: 'blur(12px) saturate(1.4)' },
              { property: 'border-color', token: '--lc-frost-border', defaultValue: 'rgba(255,255,255,0.5)' },
            ],
          },
          {
            id: 'hero-lc-core',
            name: 'LC Icon Image',
            description: 'Core specialty icon image with drop-shadow and hover glow',
            cssTargets: ['.liquid-clinical-core'],
            tokenMappings: [
              { property: 'filter', token: '--lc-core-shadow', defaultValue: 'drop-shadow(0 1px 2px rgba(0,0,0,0.08))' },
              { property: 'filter', token: '--lc-core-shadow-hover' },
              { property: 'width', token: '--lc-core-size', defaultValue: '60%' },
            ],
          },
          {
            id: 'hero-lc-aura',
            name: 'LC Aura Mesh',
            description: 'Radial mesh gradient activated on hover — primary/accent/warm blend',
            cssTargets: ['.liquid-clinical-aura'],
            tokenMappings: [
              { property: 'background', token: '--lc-aura-gradient' },
              { property: 'filter', token: '--lc-aura-blur', defaultValue: 'blur(18px)' },
              { property: 'opacity', token: '--lc-aura-opacity-hover', defaultValue: '1' },
            ],
          },
          {
            id: 'hero-lc-conic-glow',
            name: 'LC Conic Glow',
            description: 'Cursor-following conic-gradient light simulation on glass surface',
            cssTargets: ['.liquid-clinical-conic-glow'],
            tokenMappings: [
              { property: 'opacity', token: '--lc-conic-opacity', defaultValue: '0.5' },
            ],
          },
          {
            id: 'hero-lc-morph',
            name: 'LC Morph Overlay',
            description: 'SVG feGaussianBlur + feColorMatrix mercury-like organic edge filter',
            cssTargets: ['.liquid-clinical-morph-overlay'],
            tokenMappings: [
              { property: 'background', token: '--lc-morph-gradient' },
              { property: 'opacity', token: '--lc-morph-opacity-hover', defaultValue: '1' },
            ],
          },
          {
            id: 'hero-lc-tooltip',
            name: 'LC Tooltip',
            description: 'GSAP-animated luxury tooltip above icons — left-aligned for first 3, right for last 3',
            cssTargets: ['.liquid-clinical-tooltip', '.lc-tooltip-body'],
            tokenMappings: [
              { property: 'background', token: '--lc-tooltip-bg', defaultValue: 'rgba(255,255,255,0.92)' },
              { property: 'backdrop-filter', token: '--lc-tooltip-blur', defaultValue: 'blur(20px) saturate(1.5)' },
              { property: 'border-color', token: '--lc-tooltip-border' },
              { property: 'box-shadow', token: '--lc-tooltip-shadow' },
              { property: 'color', token: '--lc-tooltip-text' },
              { property: 'font-size', token: '--lc-tooltip-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-lc-tooltip-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-lc-tooltip-transform', defaultValue: 'uppercase' },
            ],
          },
          {
            id: 'hero-lc-ghost',
            name: 'LC Click Ripple',
            description: 'Ghost ring burst spawned on click — 3 staggered rings scale up and fade',
            cssTargets: ['.liquid-clinical-ghost'],
            tokenMappings: [
              { property: 'border-color', token: '--lc-ghost-border', defaultValue: 'hsl(var(--primary) / 0.3)' },
            ],
          },
        ],
      },
      // ── 2a. Featured Gallery (left column) ───────────────────────────────────
      {
        id: 'home-gallery',
        name: 'Featured Gallery',
        dataBp: 'featured-gallery',
        description: 'Interactive SVG-based gallery with GSAP circle-clip animations (left column of 2-col grid)',
        objects: [
          {
            id: 'gallery-container',
            name: 'Gallery Container',
            description: '80vmin × 80vmin (max 600px) glassmorphism wrapper with backdrop-blur(10px)',
            cssTargets: ['[data-bp="featured-gallery"]', '.interactive-gallery'],
            tokenMappings: [
              { property: 'background', token: '--gallery-container-bg' },
              { property: 'backdrop-filter', token: '--gallery-container-blur', defaultValue: 'blur(10px)' },
              { property: 'border-radius', token: '--gallery-container-radius' },
              { property: 'box-shadow', token: '--gallery-container-shadow' },
            ],
          },
          {
            id: 'gallery-image',
            name: 'Gallery Images',
            description: 'Up to 6 SVG-based images with GSAP circle-clip animations from interiors section',
            cssTargets: ['[data-bp="featured-gallery"] svg image', '.interactive-gallery svg'],
            tokenMappings: [
              { property: 'border-radius', token: '--image-radius' },
              { property: 'box-shadow', token: '--image-shadow' },
            ],
          },
          {
            id: 'gallery-tabs',
            name: 'Gallery Tab Indicators',
            description: 'SVG circle dot indicators at bottom of gallery',
            cssTargets: ['[data-bp="featured-gallery"] svg circle', '.interactive-gallery .gallery-tab'],
            tokenMappings: [
              { property: 'fill', token: '--gallery-tab-fill' },
              { property: 'fill', token: '--gallery-tab-active-fill' },
            ],
          },
          {
            id: 'gallery-click-zones',
            name: 'Click Zones',
            description: 'Left/right halves for prev/next navigation + touch swipe support',
            cssTargets: ['[data-bp="featured-gallery"] .click-zone'],
            tokenMappings: [
              { property: 'cursor', token: '--gallery-cursor', defaultValue: 'pointer' },
            ],
          },
        ],
      },
      // ── 2b. About Section (right column) ─────────────────────────────────────
      {
        id: 'home-about',
        name: 'About Section',
        dataBp: 'about',
        description: 'Multi-layer glass card with tag, title, paragraphs, and Read More button (right column)',
        objects: [
          {
            id: 'about-outer-glow',
            name: 'Outer Glow',
            description: 'Gradient blur layer from-primary/20 to-accent/20',
            cssTargets: ['[data-bp="about"] .group > div:first-child', '[data-bp="about"] .blur-lg'],
            tokenMappings: [
              { property: 'background', token: '--about-glow-bg' },
              { property: 'filter', token: '--about-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--about-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'about-gradient-border',
            name: 'Gradient Border',
            description: 'from-primary to-accent border ring',
            cssTargets: ['[data-bp="about"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--about-border-gradient' },
              { property: 'opacity', token: '--about-border-opacity', defaultValue: '0.3' },
              { property: 'border-radius', token: '--about-border-radius', defaultValue: '2.5rem' },
            ],
          },
          {
            id: 'about-surface-card',
            name: 'Surface Card',
            description: 'surface-elevated container with rounded-[2.5rem]',
            cssTargets: ['[data-bp="about"] .surface-elevated'],
            tokenMappings: [
              { property: 'background', token: '--about-surface-bg' },
              { property: 'box-shadow', token: '--about-surface-shadow' },
              { property: 'border-radius', token: '--about-surface-radius', defaultValue: '2.5rem' },
            ],
          },
          {
            id: 'about-glass-panel',
            name: 'Inner Glass Panel',
            description: 'surface-glass inner panel with rounded-[2rem]',
            cssTargets: ['[data-bp="about"] .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--about-glass-bg' },
              { property: 'backdrop-filter', token: '--about-glass-blur' },
              { property: 'box-shadow', token: '--about-glass-shadow' },
              { property: 'border-radius', token: '--about-glass-radius', defaultValue: '2rem' },
            ],
          },
          {
            id: 'about-gradient-overlay',
            name: 'Gradient Overlay',
            description: 'Subtle from-primary/5 to-accent/5 overlay',
            cssTargets: ['[data-bp="about"] .bg-gradient-to-tl'],
            tokenMappings: [
              { property: 'background', token: '--about-overlay-gradient' },
            ],
          },
          {
            id: 'about-shimmer',
            name: 'Shimmer Sweep',
            description: 'Hover-triggered shine effect translating across panel',
            cssTargets: ['[data-bp="about"] .via-white\\/10'],
            tokenMappings: [
              { property: 'background', token: '--about-shimmer-gradient' },
            ],
          },
          {
            id: 'about-tag',
            name: 'Tag Heading',
            description: 'Uppercase tracking-wide h2 label',
            cssTargets: ['[data-bp="about"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-about-tag' },
              { property: 'font-size', token: '--typo-about-tag-size', defaultValue: '0.75rem' },
              { property: 'letter-spacing', token: '--typo-about-tag-tracking', defaultValue: '0.3em' },
              { property: 'font-family', token: '--typo-about-tag-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-about-tag-transform', defaultValue: 'uppercase' },
            ],
            editableText: { key: 'about-tag', defaultValue: 'O nas', multiline: false },
          },
          {
            id: 'about-title',
            name: 'Title Heading',
            description: 'Large bold h3 heading',
            cssTargets: ['[data-bp="about"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-about-title' },
              { property: 'font-size', token: '--typo-about-title-size' },
              { property: 'font-weight', token: '--typo-about-title-weight', defaultValue: '900' },
              { property: 'font-family', token: '--typo-about-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-about-title-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'about-title', defaultValue: 'Twój wygląd, nasza pasja', multiline: false },
          },
          {
            id: 'about-paragraphs',
            name: 'Description Paragraphs',
            description: '2 paragraphs of description text',
            cssTargets: ['[data-bp="about"] .space-y-4 p'],
            tokenMappings: [
              { property: 'color', token: '--text-about-body' },
              { property: 'font-size', token: '--typo-about-body-size' },
              { property: 'line-height', token: '--typo-about-body-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-about-body-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'about-read-more',
            name: 'Read More Button',
            description: 'Link to /nasze-centrum with ArrowRight icon, btn-premium style',
            cssTargets: ['[data-bp="about"] .btn-premium'],
            tokenMappings: [
              { property: 'background', token: '--btn-about-bg' },
              { property: 'color', token: '--btn-about-text', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--btn-about-shadow' },
              { property: 'border-radius', token: '--btn-about-radius', defaultValue: '9999px' },
              { property: 'font-family', token: '--typo-about-btn-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-about-btn-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'about-read-more', defaultValue: 'Poznaj nas bliżej', multiline: false },
          },
        ],
      },
      // ── 3. Featured Procedures Section ────────────────────────────────────────
      {
        id: 'home-featured',
        name: 'Featured Procedures',
        dataBp: 'featured-procedures',
        description: 'GlassPanel header + grid-cols-4 procedure cards from API',
        objects: [
          {
            id: 'featured-header-glass',
            name: 'Header GlassPanel',
            description: 'Shared GlassPanel component wrapping header content',
            cssTargets: ['[data-bp="featured-procedures"] .glass-panel'],
            tokenMappings: [
              { property: 'background', token: '--glass-bg' },
              { property: 'backdrop-filter', token: '--glass-blur' },
              { property: 'border-color', token: '--glass-border' },
              { property: 'box-shadow', token: '--glass-shadow' },
            ],
          },
          {
            id: 'featured-decorative-line-top',
            name: 'Top Decorative Line',
            description: 'DecorativeLine variant="primary"',
            cssTargets: ['[data-bp="featured-procedures"] .decorative-line:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--decorative-line-primary' },
            ],
          },
          {
            id: 'featured-tag',
            name: 'Tag Heading',
            description: 'Uppercase subtitle h2',
            cssTargets: ['[data-bp="featured-procedures"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-featured-tag' },
              { property: 'font-size', token: '--typo-featured-tag-size' },
              { property: 'letter-spacing', token: '--typo-featured-tag-tracking', defaultValue: '0.3em' },
              { property: 'font-family', token: '--typo-featured-tag-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-featured-tag-transform', defaultValue: 'uppercase' },
            ],
            editableText: { key: 'featured-tag', defaultValue: 'Nasze zabiegi', multiline: false },
          },
          {
            id: 'featured-title',
            name: 'Title Heading',
            description: 'Large bold h3 with highlight span',
            cssTargets: ['[data-bp="featured-procedures"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-featured-title' },
              { property: 'font-size', token: '--typo-featured-title-size' },
              { property: 'font-weight', token: '--typo-featured-title-weight', defaultValue: '900' },
              { property: 'font-family', token: '--typo-featured-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-featured-title-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'featured-title', defaultValue: 'Popularne zabiegi', multiline: false },
          },
          {
            id: 'featured-subtitle',
            name: 'Subtitle',
            description: 'Description paragraph below title',
            cssTargets: ['[data-bp="featured-procedures"] .glass-panel p'],
            tokenMappings: [
              { property: 'color', token: '--text-featured-subtitle' },
              { property: 'font-size', token: '--typo-featured-subtitle-size' },
              { property: 'font-family', token: '--typo-featured-subtitle-family', defaultValue: 'body' },
            ],
            editableText: { key: 'featured-subtitle', defaultValue: 'Odkryj najczęściej wybierane zabiegi przez naszych pacjentów', multiline: true },
          },
          {
            id: 'featured-decorative-line-bottom',
            name: 'Bottom Decorative Line',
            description: 'DecorativeLine variant="secondary"',
            cssTargets: ['[data-bp="featured-procedures"] .decorative-line:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--decorative-line-secondary' },
            ],
          },
          {
            id: 'featured-procedure-card',
            name: 'Procedure Card',
            description: 'Link card to /zabiegi#slug, rounded-[2rem], bg-card',
            cssTargets: ['[data-bp="featured-procedures"] .bg-card'],
            tokenMappings: [
              { property: 'background', token: '--card-bg' },
              { property: 'border-color', token: '--card-border' },
              { property: 'box-shadow', token: '--card-shadow' },
              { property: 'border-radius', token: '--card-radius', defaultValue: '2rem' },
            ],
          },
          {
            id: 'featured-procedure-image',
            name: 'Procedure Image',
            description: 'OptimizedImage h-48/h-64 with gradient overlay',
            cssTargets: ['[data-bp="featured-procedures"] .bg-card img'],
            tokenMappings: [
              { property: 'border-radius', token: '--card-image-radius' },
              { property: 'object-fit', token: '--card-image-fit', defaultValue: 'cover' },
            ],
          },
          {
            id: 'featured-procedure-overlay',
            name: 'Image Gradient Overlay',
            description: 'from-black/60 via-black/20 to-transparent gradient over image',
            cssTargets: ['[data-bp="featured-procedures"] .bg-gradient-to-t'],
            tokenMappings: [
              { property: 'background', token: '--card-image-overlay' },
            ],
          },
          {
            id: 'featured-procedure-name',
            name: 'Procedure Name',
            description: 'h4 procedure title',
            cssTargets: ['[data-bp="featured-procedures"] h4'],
            tokenMappings: [
              { property: 'color', token: '--text-card-title' },
              { property: 'font-size', token: '--typo-card-title-size' },
              { property: 'font-weight', token: '--typo-card-title-weight' },
              { property: 'font-family', token: '--typo-card-title-family', defaultValue: 'heading' },
            ],
          },
          {
            id: 'featured-procedure-desc',
            name: 'Procedure Description',
            description: '3-line clamp description text',
            cssTargets: ['[data-bp="featured-procedures"] .line-clamp-3'],
            tokenMappings: [
              { property: 'color', token: '--text-card-body' },
              { property: 'font-size', token: '--typo-card-body-size' },
              { property: 'font-family', token: '--typo-card-body-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'featured-see-more',
            name: 'See More Link',
            description: '"See More" text with ArrowRight icon',
            cssTargets: ['[data-bp="featured-procedures"] .text-primary.font-medium'],
            tokenMappings: [
              { property: 'color', token: '--text-card-link' },
              { property: 'font-family', token: '--typo-card-link-family', defaultValue: 'body' },
              { property: 'gap', token: '--card-link-gap', defaultValue: '0.5rem' },
            ],
          },
        ],
      },
      // ── 4. News Section ───────────────────────────────────────────────────────
      {
        id: 'home-news',
        name: 'News Section',
        dataBp: 'news',
        description: '4-layer glass header panel + grid-cols-3 news cards with modal',
        objects: [
          {
            id: 'news-header-glow',
            name: 'Header Glow Layer',
            description: 'Outer glow gradient behind news header panel',
            cssTargets: ['#aktualnosci .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--news-glow-bg' },
              { property: 'filter', token: '--news-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--news-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'news-header-border',
            name: 'Header Gradient Border',
            description: 'Gradient border from-primary to-accent',
            cssTargets: ['#aktualnosci .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--news-border-gradient' },
              { property: 'opacity', token: '--news-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'news-header-panel',
            name: 'Header Glass Panel',
            description: '4-layer card: glow → gradient border → surface-elevated → surface-glass',
            cssTargets: ['#aktualnosci .surface-elevated', '#aktualnosci .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--news-panel-bg' },
              { property: 'backdrop-filter', token: '--news-panel-blur' },
              { property: 'box-shadow', token: '--news-panel-shadow' },
            ],
          },
          {
            id: 'news-decorative-line-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient divider above title',
            cssTargets: ['#aktualnosci .surface-glass .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--news-line-gradient' },
            ],
          },
          {
            id: 'news-title',
            name: 'Section Title',
            description: 'font-script h2 large heading',
            cssTargets: ['#aktualnosci h2'],
            tokenMappings: [
              { property: 'color', token: '--text-news-heading' },
              { property: 'font-size', token: '--typo-news-heading-size' },
              { property: 'text-shadow', token: '--shadow-news-heading' },
              { property: 'font-family', token: '--typo-news-heading-family', defaultValue: 'accent' },
              { property: 'text-transform', token: '--typo-news-heading-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'news-title', defaultValue: 'Aktualności', multiline: false },
          },
          {
            id: 'news-decorative-line-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider below title',
            cssTargets: ['#aktualnosci .surface-glass .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--news-line-bottom-gradient' },
            ],
          },
          {
            id: 'news-see-all',
            name: 'See All Button',
            description: 'Link to /aktualnosci with ArrowRight icon',
            cssTargets: ['#aktualnosci .btn-premium'],
            tokenMappings: [
              { property: 'background', token: '--btn-news-bg' },
              { property: 'color', token: '--btn-news-text', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--btn-news-shadow' },
              { property: 'border-radius', token: '--btn-news-radius', defaultValue: '9999px' },
              { property: 'font-family', token: '--typo-news-btn-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-news-btn-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'news-see-all', defaultValue: 'Zobacz wszystkie', multiline: false },
          },
          {
            id: 'news-shimmer',
            name: 'Header Shimmer Effect',
            description: 'Animated sweep inside header panel',
            cssTargets: ['#aktualnosci .surface-glass > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--news-shimmer-gradient' },
            ],
          },
          {
            id: 'news-card',
            name: 'News Card',
            description: 'Clickable card with rounded-3xl, bg-card, opens modal',
            cssTargets: ['#aktualnosci .bg-card'],
            tokenMappings: [
              { property: 'background', token: '--card-bg' },
              { property: 'border-color', token: '--card-border' },
              { property: 'box-shadow', token: '--card-shadow' },
              { property: 'border-radius', token: '--card-radius-news', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'news-card-image',
            name: 'News Card Image',
            description: 'aspect-[4/3] image with gradient overlay',
            cssTargets: ['#aktualnosci .bg-card img'],
            tokenMappings: [
              { property: 'border-radius', token: '--news-image-radius', defaultValue: '1.5rem' },
              { property: 'object-fit', token: '--news-image-fit', defaultValue: 'cover' },
            ],
          },
          {
            id: 'news-date-badge',
            name: 'Date Badge',
            description: 'Calendar icon + date in pill-shaped badge',
            cssTargets: ['#aktualnosci .bg-primary\\/40', '#aktualnosci .backdrop-blur-md'],
            tokenMappings: [
              { property: 'background', token: '--badge-date-bg' },
              { property: 'color', token: '--badge-date-text' },
              { property: 'backdrop-filter', token: '--badge-date-blur', defaultValue: 'blur(12px)' },
              { property: 'border-color', token: '--badge-date-border', defaultValue: 'rgba(255,255,255,0.2)' },
            ],
          },
          {
            id: 'news-card-title',
            name: 'News Card Title',
            description: 'h3 article title',
            cssTargets: ['#aktualnosci .bg-card h3'],
            tokenMappings: [
              { property: 'color', token: '--text-news-title' },
              { property: 'font-size', token: '--typo-news-title-size' },
              { property: 'font-family', token: '--typo-news-title-family', defaultValue: 'heading' },
            ],
          },
          {
            id: 'news-card-excerpt',
            name: 'News Card Excerpt',
            description: 'Excerpt paragraph text',
            cssTargets: ['#aktualnosci .bg-card p'],
            tokenMappings: [
              { property: 'color', token: '--text-news-excerpt' },
              { property: 'font-size', token: '--typo-news-excerpt-size' },
              { property: 'font-family', token: '--typo-news-excerpt-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'news-read-more',
            name: 'Read More Text',
            description: 'Slide-in text that appears on hover with ArrowRight',
            cssTargets: ['#aktualnosci .bg-card .text-primary'],
            tokenMappings: [
              { property: 'color', token: '--text-news-link' },
              { property: 'font-family', token: '--typo-news-link-family', defaultValue: 'body' },
            ],
          },
        ],
      },
      // ── 5. Partners Section (shell) ───────────────────────────────────────────
      {
        id: 'home-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Background glows, glass header panel, 4-col partner logo grid, bottom accent line',
        objects: [
          {
            id: 'partners-bg-glow-left',
            name: 'Background Glow Left',
            description: 'Radial gradient blurred circle at left (blur 80px)',
            cssTargets: ['[data-bp="partners"] .pointer-events-none div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--partners-glow-left' },
              { property: 'filter', token: '--partners-glow-blur', defaultValue: 'blur(80px)' },
            ],
          },
          {
            id: 'partners-bg-glow-right',
            name: 'Background Glow Right',
            description: 'Radial gradient blurred circle at right (blur 80px)',
            cssTargets: ['[data-bp="partners"] .pointer-events-none div:last-child'],
            tokenMappings: [
              { property: 'background', token: '--partners-glow-right' },
              { property: 'filter', token: '--partners-glow-right-blur', defaultValue: 'blur(80px)' },
            ],
          },
          {
            id: 'partners-header-glow',
            name: 'Header Glow Layer',
            description: 'Outer glow behind header panel',
            cssTargets: ['[data-bp="partners"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--partners-header-glow' },
              { property: 'opacity', token: '--partners-header-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'partners-header-border',
            name: 'Header Gradient Border',
            description: 'Gradient border from-primary to-accent',
            cssTargets: ['[data-bp="partners"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--partners-header-border' },
              { property: 'opacity', token: '--partners-header-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'partners-header-panel',
            name: 'Header Glass Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical', '[data-bp="partners"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'backdrop-filter', token: '--partners-panel-blur' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'partners-decorative-line-top',
            name: 'Top Decorative Line',
            description: 'Gradient divider above title',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--partners-line-gradient' },
            ],
          },
          {
            id: 'partners-title',
            name: 'Section Title',
            description: '"Our Partners" h2 heading',
            cssTargets: ['[data-bp="partners"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-partners-title' },
              { property: 'font-size', token: '--typo-partners-title-size' },
              { property: 'font-weight', token: '--typo-partners-title-weight', defaultValue: '900' },
              { property: 'font-family', token: '--typo-partners-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-partners-title-transform', defaultValue: 'none' },
            ],
            editableText: { key: 'partners-title', defaultValue: 'Nasi partnerzy', multiline: false },
          },
          {
            id: 'partners-subtitle',
            name: 'Subtitle',
            description: 'Collaboration description paragraph',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl p'],
            tokenMappings: [
              { property: 'color', token: '--text-partners-subtitle' },
              { property: 'font-size', token: '--typo-partners-subtitle-size' },
              { property: 'font-family', token: '--typo-partners-subtitle-family', defaultValue: 'body' },
            ],
            editableText: { key: 'partners-subtitle', defaultValue: 'Współpracujemy z najlepszymi', multiline: true },
          },
          {
            id: 'partners-decorative-line-bottom',
            name: 'Bottom Decorative Line',
            description: 'Gradient divider below subtitle',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--partners-line-bottom-gradient' },
            ],
          },
          {
            id: 'partners-shimmer',
            name: 'Header Shimmer',
            description: 'Animated sweep inside header panel',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--partners-shimmer-gradient' },
            ],
          },
          {
            id: 'partners-logo-card',
            name: 'Partner Logo Card',
            description: 'Individual partner card with backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .grid > div', '[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'backdrop-filter', token: '--partner-card-blur', defaultValue: 'blur(4px)' },
              { property: 'border-color', token: '--partner-card-border', defaultValue: 'rgba(255,255,255,0.4)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
              { property: 'border-radius', token: '--partner-card-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'partners-logo-image',
            name: 'Partner Logo Image',
            description: 'Logo image with grayscale filter, color on hover',
            cssTargets: ['[data-bp="partners"] .grid img'],
            tokenMappings: [
              { property: 'filter', token: '--partner-logo-filter', defaultValue: 'grayscale(100%)' },
              { property: 'max-height', token: '--partner-logo-max-height', defaultValue: '4rem' },
            ],
          },
          {
            id: 'partners-accent-line',
            name: 'Bottom Accent Line',
            description: 'Gradient divider with infinite shimmer animation',
            cssTargets: ['[data-bp="partners"] .h-\\[1px\\]'],
            tokenMappings: [
              { property: 'background', token: '--partners-accent-gradient' },
            ],
          },
          {
            id: 'partners-accent-shimmer',
            name: 'Accent Line Shimmer',
            description: 'Infinite sliding shimmer on bottom accent line',
            cssTargets: ['[data-bp="partners"] .h-\\[1px\\] + div'],
            tokenMappings: [
              { property: 'background', token: '--partners-accent-shimmer' },
            ],
          },
        ],
      },
      // ── 6. Footer (shell) ────────────────────────────────────────────────────
      {
        id: 'home-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: '4-column grid footer with brand, navigation, procedures, contact, and bottom bar',
        objects: [
          {
            id: 'footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper, pt-6 pb-4',
            cssTargets: ['footer.theme-footer', '[data-bp="footer"]'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
              { property: 'padding-top', token: '--footer-pt', defaultValue: '1.5rem' },
              { property: 'padding-bottom', token: '--footer-pb', defaultValue: '1rem' },
            ],
          },
          {
            id: 'footer-brand',
            name: 'Brand Column',
            description: 'Logo, description text, and social links (Facebook, Instagram)',
            cssTargets: ['footer .space-y-6:first-child'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-brand' },
            ],
          },
          {
            id: 'footer-logo',
            name: 'Footer Logo',
            description: 'Art Medical Center logo image',
            cssTargets: ['footer img[alt="Art Medical Center"]'],
            tokenMappings: [
              { property: 'height', token: '--footer-logo-height', defaultValue: '3rem' },
            ],
          },
          {
            id: 'footer-description',
            name: 'Footer Description',
            description: 'Brand description paragraph',
            cssTargets: ['footer .space-y-6 > p'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-desc' },
              { property: 'line-height', token: '--typo-footer-desc-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-footer-desc-family', defaultValue: 'body' },
            ],
            editableText: { key: 'footer-description', defaultValue: 'Art Medical Center – medycyna estetyczna i chirurgia plastyczna na najwyższym poziomie w Szczecinie.', multiline: true },
          },
          {
            id: 'footer-social-links',
            name: 'Social Link Buttons',
            description: 'Facebook and Instagram icon buttons',
            cssTargets: ['footer .flex.gap-4 a'],
            tokenMappings: [
              { property: 'background', token: '--social-bg' },
              { property: 'color', token: '--social-icon' },
              { property: 'box-shadow', token: '--social-shadow' },
              { property: 'border-radius', token: '--social-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'footer-nav-title',
            name: 'Navigation Column Title',
            description: 'Uppercase tracking-widest heading for nav links',
            cssTargets: ['footer h3'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-heading' },
              { property: 'font-size', token: '--typo-footer-heading-size', defaultValue: '0.875rem' },
              { property: 'letter-spacing', token: '--typo-footer-heading-tracking' },
              { property: 'font-family', token: '--typo-footer-heading-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-footer-heading-transform', defaultValue: 'uppercase' },
            ],
          },
          {
            id: 'footer-nav-links',
            name: 'Navigation Links',
            description: '5 navigation links (About, Procedures, Patients, Pricing, Contact)',
            cssTargets: ['footer ul a', 'footer .space-y-4 a'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-link' },
              { property: 'font-weight', token: '--typo-footer-link-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-footer-link-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'footer-contact-icons',
            name: 'Contact Icons',
            description: 'MapPin, Phone, Mail icons in contact column',
            cssTargets: ['footer .text-primary svg'],
            tokenMappings: [
              { property: 'color', token: '--icon-footer-contact' },
            ],
          },
          {
            id: 'footer-contact-text',
            name: 'Contact Text',
            description: 'Address, phone, email text',
            cssTargets: ['footer .space-y-6 span'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-contact' },
              { property: 'font-size', token: '--typo-footer-contact-size' },
              { property: 'font-family', token: '--typo-footer-contact-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright text, Privacy Policy link, Terms link with border-t',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
              { property: 'padding-top', token: '--footer-bottom-pt', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'footer-copyright',
            name: 'Copyright Text',
            description: 'Copyright year text',
            cssTargets: ['footer .border-t p'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-copyright' },
              { property: 'font-size', token: '--typo-footer-copyright-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-footer-copyright-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'footer-legal-links',
            name: 'Legal Links',
            description: 'Privacy Policy and Terms links',
            cssTargets: ['footer .border-t a'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-legal' },
              { property: 'font-size', token: '--typo-footer-legal-size', defaultValue: '0.75rem' },
              { property: 'letter-spacing', token: '--typo-footer-legal-tracking' },
              { property: 'font-family', token: '--typo-footer-legal-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-footer-legal-transform', defaultValue: 'uppercase' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'our-center',
    name: 'Our Center',
    route: '/nasze-centrum',
    icon: 'Building2',
    description: 'Facility info, video, safety pillars, stats, technology, gallery, services carousel, testimonials, news',
    sections: [
      // ── 1a. Intro & Mission Section ─────────────────────────────────────────
      {
        id: 'center-intro',
        name: 'Intro & Mission',
        dataBp: 'center-intro',
        description: 'SectionIntroBackground + SectionHeader glass panel with intro title and mission subtitle',
        objects: [
          {
            id: 'center-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="our-center", absolute-positioned, opacity-95, rounded-[1.25rem]',
            cssTargets: ['[data-bp="center-intro"] .section-intro-bg', '[data-bp="center-intro"] img'],
            tokenMappings: [
              { property: 'opacity', token: '--intro-bg-opacity', defaultValue: '0.95' },
              { property: 'border-radius', token: '--intro-bg-radius', defaultValue: '1.25rem' },
              { property: 'object-fit', token: '--intro-bg-fit', defaultValue: 'cover' },
            ],
          },
          {
            id: 'center-intro-header-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur behind SectionHeader',
            cssTargets: ['[data-bp="center-intro"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--center-intro-glow-bg' },
              { property: 'filter', token: '--center-intro-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--center-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'center-intro-header-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent border',
            cssTargets: ['[data-bp="center-intro"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--center-intro-border-gradient' },
              { property: 'opacity', token: '--center-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'center-intro-header-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: surface-elevated → surface-glass with decorative lines',
            cssTargets: ['[data-bp="center-intro"] .surface-elevated', '[data-bp="center-intro"] .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--center-intro-panel-bg' },
              { property: 'backdrop-filter', token: '--center-intro-panel-blur' },
              { property: 'box-shadow', token: '--center-intro-panel-shadow' },
              { property: 'padding', token: '--center-intro-panel-padding' },
              { property: 'border-radius', token: '--center-intro-panel-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'center-intro-decorative-line-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px] divider',
            cssTargets: ['[data-bp="center-intro"] .surface-glass .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--center-intro-line-gradient' },
            ],
          },
          {
            id: 'center-intro-title',
            name: 'Intro Title',
            description: 'font-script h3, formatted intro title (split on . with line breaks)',
            cssTargets: ['[data-bp="center-intro"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-center-intro-title' },
              { property: 'font-size', token: '--typo-center-intro-title-size' },
              { property: 'font-weight', token: '--typo-center-intro-title-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-center-intro-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-center-intro-title-transform', defaultValue: 'none' },
              { property: 'line-height', token: '--typo-center-intro-title-lh', defaultValue: '1.2' },
              { property: 'letter-spacing', token: '--typo-center-intro-title-tracking', defaultValue: '-0.01em' },
              { property: 'text-shadow', token: '--center-intro-title-shadow' },
            ],
            editableText: { key: 'center-intro-title', defaultValue: 'Nasze Centrum', multiline: false },
          },
          {
            id: 'center-intro-subtitle',
            name: 'Mission Subtitle',
            description: 'Mission statement paragraph text',
            cssTargets: ['[data-bp="center-intro"] .surface-glass p'],
            tokenMappings: [
              { property: 'color', token: '--text-center-intro-subtitle' },
              { property: 'font-size', token: '--typo-center-intro-subtitle-size' },
              { property: 'font-family', token: '--typo-center-intro-subtitle-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-center-intro-subtitle-lh', defaultValue: '1.6' },
              { property: 'font-weight', token: '--typo-center-intro-subtitle-weight', defaultValue: '400' },
            ],
            editableText: { key: 'center-intro-subtitle', defaultValue: 'Nowoczesna medycyna estetyczna i chirurgia plastyczna', multiline: true },
          },
          {
            id: 'center-intro-decorative-line-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider below subtitle',
            cssTargets: ['[data-bp="center-intro"] .surface-glass .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--center-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'center-intro-shimmer',
            name: 'Header Shimmer',
            description: 'Animated sweep overlay inside glass panel',
            cssTargets: ['[data-bp="center-intro"] .surface-glass > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--center-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 1b. Video & Safety Pillars Section (12-col grid) ────────────────────
      {
        id: 'center-video-safety',
        name: 'Video & Safety Pillars',
        dataBp: 'video-safety',
        description: '12-column grid: video (7 cols) + safety pillars (5 cols)',
        objects: [
          {
            id: 'video-section-header',
            name: 'Video Section Header',
            description: 'SectionHeader glass panel: "RIGOROUS PROCEDURES THAT PROTECT YOUR HEALTH"',
            cssTargets: ['[data-bp="video-safety"] .surface-elevated', '[data-bp="video-safety"] .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--video-header-panel-bg' },
              { property: 'backdrop-filter', token: '--video-header-panel-blur' },
              { property: 'box-shadow', token: '--video-header-panel-shadow' },
              { property: 'padding', token: '--video-header-panel-padding' },
              { property: 'border-radius', token: '--video-header-panel-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'video-section-header-title',
            name: 'Video Header Title',
            description: 'h3 title text inside the SectionHeader',
            cssTargets: ['[data-bp="video-safety"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-video-header-title' },
              { property: 'font-size', token: '--typo-video-header-title-size' },
              { property: 'font-weight', token: '--typo-video-header-title-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-video-header-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-video-header-title-transform', defaultValue: 'uppercase' },
              { property: 'letter-spacing', token: '--typo-video-header-title-tracking', defaultValue: '0.05em' },
              { property: 'line-height', token: '--typo-video-header-title-lh', defaultValue: '1.3' },
            ],
            editableText: { key: 'video-header-title', defaultValue: 'RIGOROUS PROCEDURES THAT PROTECT YOUR HEALTH', multiline: false },
          },
          {
            id: 'video-bg-glow',
            name: 'Video Background Glow',
            description: 'bg-primary/20 blur-[80px] behind video iframe',
            cssTargets: ['[data-bp="video-safety"] .blur-\\[80px\\]'],
            tokenMappings: [
              { property: 'background', token: '--video-glow-bg' },
              { property: 'filter', token: '--video-glow-blur', defaultValue: 'blur(80px)' },
            ],
          },
          {
            id: 'video-iframe',
            name: 'YouTube Video',
            description: 'Embedded YouTube iframe, aspect-video, rounded-[2rem], border border-primary/10',
            cssTargets: ['[data-bp="video-safety"] iframe', '[data-bp="video-safety"] .aspect-video'],
            tokenMappings: [
              { property: 'border-radius', token: '--video-radius', defaultValue: '2rem' },
              { property: 'border-color', token: '--video-border', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'box-shadow', token: '--video-shadow' },
              { property: 'overflow', token: '--video-overflow', defaultValue: 'hidden' },
            ],
          },
          {
            id: 'safety-pillar-card',
            name: 'Safety Pillar Card',
            description: '5 pillar cards (Sanitary, Verification, Isolation, Staff, Diagnostics), rounded-2xl rows',
            cssTargets: ['[data-bp="video-safety"] .security-pillar-card', '[data-bp="video-safety"] .rounded-2xl'],
            tokenMappings: [
              { property: 'background', token: '--pillar-card-bg' },
              { property: 'border-color', token: '--pillar-card-ring', defaultValue: 'rgba(var(--primary-rgb),0.05)' },
              { property: 'border-radius', token: '--pillar-card-radius', defaultValue: '1rem' },
              { property: 'padding', token: '--pillar-card-padding', defaultValue: '1.25rem' },
              { property: 'gap', token: '--pillar-card-gap', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'safety-pillar-icon',
            name: 'Pillar Icon Container',
            description: 'w-12 h-12 rounded-xl icon with animated bounce and hover glow',
            cssTargets: ['[data-bp="video-safety"] .security-pillar-card .rounded-xl'],
            tokenMappings: [
              { property: 'background', token: '--pillar-icon-bg', defaultValue: 'rgb(241 245 249)' },
              { property: 'border-color', token: '--pillar-icon-ring' },
            ],
          },
          {
            id: 'safety-pillar-icon-glow',
            name: 'Pillar Icon Glow',
            description: 'bg-primary/40 blur-xl glow on hover',
            cssTargets: ['[data-bp="video-safety"] .security-pillar-card .blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--pillar-icon-glow' },
              { property: 'opacity', token: '--pillar-icon-glow-opacity', defaultValue: '0' },
            ],
          },
          {
            id: 'safety-pillar-title',
            name: 'Pillar Title',
            description: 'h4 uppercase tracking-wide title',
            cssTargets: ['[data-bp="video-safety"] .security-pillar-card h4'],
            tokenMappings: [
              { property: 'color', token: '--text-pillar-title' },
              { property: 'font-size', token: '--typo-pillar-title-size' },
              { property: 'font-weight', token: '--typo-pillar-title-weight', defaultValue: '400' },
              { property: 'letter-spacing', token: '--typo-pillar-title-tracking' },
              { property: 'font-family', token: '--typo-pillar-title-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-pillar-title-transform', defaultValue: 'uppercase' },
              { property: 'line-height', token: '--typo-pillar-title-lh', defaultValue: '1.4' },
            ],
          },
          {
            id: 'safety-pillar-desc',
            name: 'Pillar Description',
            description: 'Short description text',
            cssTargets: ['[data-bp="video-safety"] .security-pillar-card p'],
            tokenMappings: [
              { property: 'color', token: '--text-pillar-desc' },
              { property: 'font-size', token: '--typo-pillar-desc-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-pillar-desc-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-pillar-desc-lh', defaultValue: '1.4' },
              { property: 'font-weight', token: '--typo-pillar-desc-weight', defaultValue: '400' },
            ],
          },
          {
            id: 'safety-pillar-gradient-overlay',
            name: 'Pillar Gradient Overlay',
            description: 'Hover-reveal gradient from-primary/5 to-primary/10',
            cssTargets: ['[data-bp="video-safety"] .security-pillar-card .bg-gradient-to-br'],
            tokenMappings: [
              { property: 'background', token: '--pillar-overlay-gradient' },
            ],
          },
        ],
      },
      // ── 1c. Facility Stats Section ──────────────────────────────────────────
      {
        id: 'center-stats',
        name: 'Facility Stats',
        dataBp: 'facility-stats',
        description: 'Grid-cols-4 stat cards: 1400m², 2 theaters, 16 beds, ISO standards',
        objects: [
          {
            id: 'stat-card',
            name: 'Stat Card',
            description: 'rounded-3xl, bg-white, hover scale 1.05, ring-2 ring-primary/5',
            cssTargets: ['[data-bp="facility-stats"] .rounded-3xl'],
            tokenMappings: [
              { property: 'background', token: '--stat-card-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--stat-card-border', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'box-shadow', token: '--stat-card-shadow' },
              { property: 'border-radius', token: '--stat-card-radius', defaultValue: '1.5rem' },
              { property: 'padding', token: '--stat-card-padding', defaultValue: '2rem' },
            ],
          },
          {
            id: 'stat-value',
            name: 'Stat Value',
            description: 'text-4xl md:text-5xl font-black, gradient text from-primary to-accent',
            cssTargets: ['[data-bp="facility-stats"] .bg-clip-text'],
            tokenMappings: [
              { property: 'background-image', token: '--stat-value-gradient' },
              { property: 'font-size', token: '--typo-stat-value-size' },
              { property: 'font-weight', token: '--typo-stat-value-weight', defaultValue: '900' },
              { property: 'font-family', token: '--typo-stat-value-family', defaultValue: 'heading' },
              { property: 'line-height', token: '--typo-stat-value-lh', defaultValue: '1.1' },
            ],
          },
          {
            id: 'stat-unit',
            name: 'Stat Unit',
            description: 'text-2xl suffix (m², etc.)',
            cssTargets: ['[data-bp="facility-stats"] .bg-clip-text span'],
            tokenMappings: [
              { property: 'font-size', token: '--typo-stat-unit-size', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'stat-label',
            name: 'Stat Label',
            description: 'Uppercase tracking-wider label text',
            cssTargets: ['[data-bp="facility-stats"] .uppercase.tracking-wider'],
            tokenMappings: [
              { property: 'color', token: '--text-stat-label' },
              { property: 'font-size', token: '--typo-stat-label-size', defaultValue: '0.875rem' },
              { property: 'font-weight', token: '--typo-stat-label-weight', defaultValue: '400' },
              { property: 'letter-spacing', token: '--typo-stat-label-tracking' },
              { property: 'font-family', token: '--typo-stat-label-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-stat-label-transform', defaultValue: 'uppercase' },
              { property: 'line-height', token: '--typo-stat-label-lh', defaultValue: '1.4' },
            ],
          },
          {
            id: 'stat-gradient-overlay',
            name: 'Stat Gradient Overlay',
            description: 'Hover-reveal gradient from-primary/5 to-primary/10',
            cssTargets: ['[data-bp="facility-stats"] .bg-gradient-to-br'],
            tokenMappings: [
              { property: 'background', token: '--stat-overlay-gradient' },
            ],
          },
        ],
      },
      // ── 1d-L. Technology Features (left column) ─────────────────────────────
      {
        id: 'center-technology',
        name: 'Technology Features',
        dataBp: 'technology',
        description: 'Inline 4-layer glass header + 5 tech feature cards (Integra, Biocare, HVAC, Transmission, Apartment)',
        objects: [
          {
            id: 'tech-header-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur behind tech header',
            cssTargets: ['[data-bp="technology"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--tech-header-glow-bg' },
              { property: 'opacity', token: '--tech-header-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'tech-header-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['[data-bp="technology"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--tech-header-border-gradient' },
              { property: 'opacity', token: '--tech-header-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'tech-header-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: bg-gradient-medical + backdrop-blur-xl interior',
            cssTargets: ['[data-bp="technology"] .bg-gradient-medical', '[data-bp="technology"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--tech-header-panel-bg' },
              { property: 'backdrop-filter', token: '--tech-header-panel-blur' },
              { property: 'box-shadow', token: '--tech-header-panel-shadow' },
              { property: 'padding', token: '--tech-header-panel-padding' },
              { property: 'border-radius', token: '--tech-header-panel-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'tech-header-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient divider above tag',
            cssTargets: ['[data-bp="technology"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--tech-line-gradient' },
            ],
          },
          {
            id: 'tech-header-tag',
            name: 'Innovation Tag',
            description: 'h2 uppercase tracking-[0.3em] tag text',
            cssTargets: ['[data-bp="technology"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-tech-tag' },
              { property: 'font-size', token: '--typo-tech-tag-size', defaultValue: '0.75rem' },
              { property: 'font-weight', token: '--typo-tech-tag-weight', defaultValue: '400' },
              { property: 'letter-spacing', token: '--typo-tech-tag-tracking', defaultValue: '0.3em' },
              { property: 'font-family', token: '--typo-tech-tag-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-tech-tag-transform', defaultValue: 'uppercase' },
            ],
            editableText: { key: 'tech-tag', defaultValue: 'Innowacje', multiline: false },
          },
          {
            id: 'tech-header-title',
            name: 'Innovation Title',
            description: 'font-script h3 with line break',
            cssTargets: ['[data-bp="technology"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-tech-title' },
              { property: 'font-size', token: '--typo-tech-title-size' },
              { property: 'font-weight', token: '--typo-tech-title-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-tech-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-tech-title-transform', defaultValue: 'none' },
              { property: 'line-height', token: '--typo-tech-title-lh', defaultValue: '1.2' },
              { property: 'letter-spacing', token: '--typo-tech-title-tracking', defaultValue: '-0.01em' },
            ],
            editableText: { key: 'tech-title', defaultValue: 'Technologia i innowacje', multiline: false },
          },
          {
            id: 'tech-header-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider below title',
            cssTargets: ['[data-bp="technology"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--tech-line-bottom-gradient' },
            ],
          },
          {
            id: 'tech-header-shimmer',
            name: 'Header Shimmer',
            description: 'Animated sweep inside header panel',
            cssTargets: ['[data-bp="technology"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--tech-shimmer-gradient' },
            ],
          },
          {
            id: 'tech-feature-card',
            name: 'Tech Feature Card',
            description: 'rounded-2xl, bg-white, hover scale 1.05, 5 cards (Integra, Biocare, HVAC, Transmission, Apartment)',
            cssTargets: ['[data-bp="technology"] .space-y-4 > div'],
            tokenMappings: [
              { property: 'background', token: '--tech-card-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--tech-card-border', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'border-radius', token: '--tech-card-radius', defaultValue: '1rem' },
              { property: 'box-shadow', token: '--tech-card-shadow' },
              { property: 'padding', token: '--tech-card-padding', defaultValue: '1.25rem' },
              { property: 'gap', token: '--tech-card-gap', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'tech-feature-icon',
            name: 'Tech Icon Container',
            description: 'w-12 h-12 rounded-xl with animated bounce, hover rotate+scale, glow',
            cssTargets: ['[data-bp="technology"] .space-y-4 .rounded-xl'],
            tokenMappings: [
              { property: 'background', token: '--tech-icon-bg', defaultValue: 'rgb(241 245 249)' },
              { property: 'border-color', token: '--tech-icon-ring' },
            ],
          },
          {
            id: 'tech-feature-icon-glow',
            name: 'Tech Icon Glow',
            description: 'bg-primary/40 blur-xl glow on hover',
            cssTargets: ['[data-bp="technology"] .space-y-4 .blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--tech-icon-glow' },
            ],
          },
          {
            id: 'tech-feature-title',
            name: 'Tech Feature Title',
            description: 'h4 uppercase tracking-wide',
            cssTargets: ['[data-bp="technology"] .space-y-4 h4'],
            tokenMappings: [
              { property: 'color', token: '--text-tech-feature-title' },
              { property: 'font-size', token: '--typo-tech-feature-title-size' },
              { property: 'font-family', token: '--typo-tech-feature-title-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-tech-feature-title-transform', defaultValue: 'uppercase' },
              { property: 'font-weight', token: '--typo-tech-feature-title-weight', defaultValue: '400' },
              { property: 'line-height', token: '--typo-tech-feature-title-lh', defaultValue: '1.4' },
            ],
          },
          {
            id: 'tech-feature-desc',
            name: 'Tech Feature Description',
            description: 'Short description text',
            cssTargets: ['[data-bp="technology"] .space-y-4 p'],
            tokenMappings: [
              { property: 'color', token: '--text-tech-feature-desc' },
              { property: 'font-size', token: '--typo-tech-feature-desc-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-tech-feature-desc-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-tech-feature-desc-lh', defaultValue: '1.4' },
              { property: 'font-weight', token: '--typo-tech-feature-desc-weight', defaultValue: '400' },
            ],
          },
          {
            id: 'tech-feature-gradient-overlay',
            name: 'Tech Card Gradient Overlay',
            description: 'Hover-reveal gradient from-primary/5 to-primary/10',
            cssTargets: ['[data-bp="technology"] .space-y-4 .bg-gradient-to-br'],
            tokenMappings: [
              { property: 'background', token: '--tech-overlay-gradient' },
            ],
          },
        ],
      },
      // ── 1d-R. Center Gallery (right column) ─────────────────────────────────
      {
        id: 'center-gallery',
        name: 'Center Gallery',
        dataBp: 'center-gallery',
        description: '3-layer glass card with 4 auto-rotating images in grid-cols-2, luxury photo effects',
        objects: [
          {
            id: 'gallery-outer-glow',
            name: 'Gallery Outer Glow',
            description: 'Layer 1: gradient blur from-primary/20 to-accent/20',
            cssTargets: ['[data-bp="center-gallery"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--cgallery-glow-bg' },
              { property: 'opacity', token: '--cgallery-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'gallery-gradient-border',
            name: 'Gallery Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['[data-bp="center-gallery"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--cgallery-border-gradient' },
              { property: 'opacity', token: '--cgallery-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'gallery-main-panel',
            name: 'Gallery Main Panel',
            description: 'Layer 3: bg-gradient-medical + interior backdrop-blur-xl',
            cssTargets: ['[data-bp="center-gallery"] .bg-gradient-medical', '[data-bp="center-gallery"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--cgallery-panel-bg' },
              { property: 'backdrop-filter', token: '--cgallery-panel-blur' },
              { property: 'box-shadow', token: '--cgallery-panel-shadow' },
              { property: 'padding', token: '--cgallery-panel-padding' },
              { property: 'border-radius', token: '--cgallery-panel-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'gallery-bg-blur',
            name: 'Background Blur',
            description: 'from-primary/20 to-accent/20 blur-[100px] behind grid',
            cssTargets: ['[data-bp="center-gallery"] .blur-\\[100px\\]'],
            tokenMappings: [
              { property: 'background', token: '--cgallery-bg-blur-gradient' },
              { property: 'filter', token: '--cgallery-bg-blur', defaultValue: 'blur(100px)' },
            ],
          },
          {
            id: 'gallery-large-top-image',
            name: 'Large Top Image',
            description: 'col-span-2, h-80, rounded-[2.5rem], blur-in/out transition, diamond shimmer, warm vignette, inner glow on hover',
            cssTargets: ['[data-bp="center-gallery"] .col-span-2:first-child img'],
            tokenMappings: [
              { property: 'border-radius', token: '--cgallery-large-radius', defaultValue: '2.5rem' },
              { property: 'box-shadow', token: '--cgallery-image-shadow' },
              { property: 'height', token: '--cgallery-large-height', defaultValue: '20rem' },
            ],
          },
          {
            id: 'gallery-small-left-image',
            name: 'Small Left Image',
            description: 'h-48, rounded-[2rem], slide-in from left, warm vignette, shimmer sweep on hover',
            cssTargets: ['[data-bp="center-gallery"] .grid > div:nth-child(2) img'],
            tokenMappings: [
              { property: 'border-radius', token: '--cgallery-small-radius', defaultValue: '2rem' },
              { property: 'height', token: '--cgallery-small-height', defaultValue: '12rem' },
            ],
          },
          {
            id: 'gallery-small-right-image',
            name: 'Small Right Image',
            description: 'h-48, rounded-[2rem], slide-in from right, warm vignette, shimmer sweep on hover',
            cssTargets: ['[data-bp="center-gallery"] .grid > div:nth-child(3) img'],
            tokenMappings: [
              { property: 'border-radius', token: '--cgallery-small-right-radius', defaultValue: '2rem' },
              { property: 'height', token: '--cgallery-small-right-height', defaultValue: '12rem' },
            ],
          },
          {
            id: 'gallery-large-bottom-image',
            name: 'Large Bottom Image',
            description: 'col-span-2, h-64, rounded-[2rem], blur-in/out, diamond shimmer, vignette, inner glow, sparkle particles on hover',
            cssTargets: ['[data-bp="center-gallery"] .col-span-2:last-child img'],
            tokenMappings: [
              { property: 'border-radius', token: '--cgallery-bottom-radius', defaultValue: '2rem' },
              { property: 'height', token: '--cgallery-bottom-height', defaultValue: '16rem' },
            ],
          },
          {
            id: 'gallery-vignette',
            name: 'Warm Cinematic Vignette',
            description: 'Radial gradient vignette overlay on all images',
            cssTargets: ['[data-bp="center-gallery"] .grid [style*="radial-gradient"]'],
            tokenMappings: [
              { property: 'background', token: '--cgallery-vignette-gradient' },
            ],
          },
          {
            id: 'gallery-inner-glow',
            name: 'Image Inner Glow',
            description: 'Inset box-shadow glow on hover for large images',
            cssTargets: ['[data-bp="center-gallery"] .group\\/img > div[style*="box-shadow"]'],
            tokenMappings: [
              { property: 'box-shadow', token: '--cgallery-inner-glow' },
            ],
          },
        ],
      },
      // ── 2. Services Section (3D Carousel) ───────────────────────────────────
      {
        id: 'center-services',
        name: 'Services (3D Carousel)',
        dataBp: 'services',
        description: '4-layer glass header + 3D perspective carousel with 6 service cards, drag/swipe/wheel/keyboard nav',
        objects: [
          {
            id: 'services-header-glow',
            name: 'Header Glow Layer',
            description: 'Outer glow behind services header panel',
            cssTargets: ['[data-bp="services"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--services-glow-bg' },
              { property: 'opacity', token: '--services-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'services-header-border',
            name: 'Header Gradient Border',
            description: 'from-primary to-accent',
            cssTargets: ['[data-bp="services"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--services-border-gradient' },
              { property: 'opacity', token: '--services-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'services-header-panel',
            name: 'Header Glass Panel',
            description: '4-layer glass card with tag, title, 3 CTA buttons',
            cssTargets: ['[data-bp="services"] .bg-gradient-medical', '[data-bp="services"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--services-panel-bg' },
              { property: 'backdrop-filter', token: '--services-panel-blur' },
              { property: 'box-shadow', token: '--services-panel-shadow' },
              { property: 'padding', token: '--services-panel-padding' },
              { property: 'border-radius', token: '--services-panel-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'services-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['[data-bp="services"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--services-line-gradient' },
            ],
          },
          {
            id: 'services-tag',
            name: 'Services Tag',
            description: 'h2 uppercase tracking-[0.3em]',
            cssTargets: ['[data-bp="services"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-services-tag' },
              { property: 'font-size', token: '--typo-services-tag-size', defaultValue: '0.75rem' },
              { property: 'font-weight', token: '--typo-services-tag-weight', defaultValue: '400' },
              { property: 'letter-spacing', token: '--typo-services-tag-tracking', defaultValue: '0.3em' },
              { property: 'font-family', token: '--typo-services-tag-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-services-tag-transform', defaultValue: 'uppercase' },
            ],
            editableText: { key: 'services-tag', defaultValue: 'Usługi', multiline: false },
          },
          {
            id: 'services-title',
            name: 'Services Title',
            description: 'font-script h3 with text-gradient',
            cssTargets: ['[data-bp="services"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-services-title' },
              { property: 'font-size', token: '--typo-services-title-size' },
              { property: 'font-weight', token: '--typo-services-title-weight', defaultValue: '600' },
              { property: 'background-image', token: '--services-title-gradient' },
              { property: 'font-family', token: '--typo-services-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-services-title-transform', defaultValue: 'none' },
              { property: 'line-height', token: '--typo-services-title-lh', defaultValue: '1.2' },
            ],
            editableText: { key: 'services-title', defaultValue: 'Nasze specjalizacje', multiline: false },
          },
          {
            id: 'services-cta-buttons',
            name: 'CTA Buttons',
            description: '3 btn-premium links: Price List, Gallery, All Procedures',
            cssTargets: ['[data-bp="services"] .btn-premium'],
            tokenMappings: [
              { property: 'background', token: '--btn-services-bg' },
              { property: 'color', token: '--btn-services-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-services-radius', defaultValue: '9999px' },
              { property: 'box-shadow', token: '--btn-services-shadow' },
              { property: 'font-family', token: '--typo-services-btn-family', defaultValue: 'body' },
              { property: 'font-weight', token: '--typo-services-btn-weight', defaultValue: '500' },
              { property: 'font-size', token: '--typo-services-btn-size' },
              { property: 'padding', token: '--btn-services-padding' },
              { property: 'text-transform', token: '--typo-services-btn-transform', defaultValue: 'none' },
            ],
          },
          {
            id: 'services-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['[data-bp="services"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--services-line-bottom-gradient' },
            ],
          },
          {
            id: 'services-shimmer',
            name: 'Header Shimmer',
            description: 'Animated sweep inside header',
            cssTargets: ['[data-bp="services"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--services-shimmer-gradient' },
            ],
          },
          {
            id: 'services-carousel-container',
            name: '3D Carousel Container',
            description: 'perspective: 3000px, h-[390px], drag/swipe/wheel/keyboard navigation',
            cssTargets: ['[data-bp="services"] [style*="perspective"]'],
            tokenMappings: [
              { property: 'perspective', token: '--carousel-3d-perspective', defaultValue: '3000px' },
              { property: 'height', token: '--carousel-3d-height', defaultValue: '390px' },
            ],
          },
          {
            id: 'services-arrow-left',
            name: 'Left Arrow',
            description: 'ChevronLeft navigation button',
            cssTargets: ['[data-bp="services"] button[aria-label*="previous"], [data-bp="services"] button:first-of-type'],
            tokenMappings: [
              { property: 'color', token: '--carousel-arrow-color' },
              { property: 'background', token: '--carousel-arrow-hover-bg' },
            ],
          },
          {
            id: 'services-arrow-right',
            name: 'Right Arrow',
            description: 'ChevronRight navigation button',
            cssTargets: ['[data-bp="services"] button[aria-label*="next"], [data-bp="services"] button:last-of-type'],
            tokenMappings: [
              { property: 'color', token: '--carousel-arrow-color' },
              { property: 'background', token: '--carousel-arrow-hover-bg' },
            ],
          },
          {
            id: 'services-card',
            name: 'Service Card',
            description: '6 cards (Plastic Surgery, General Surgery, Aesthetic Medicine, Laryngology, Orthopedics, Aesthetic Gynecology), rounded-[2.5rem]',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\]'],
            tokenMappings: [
              { property: 'background', token: '--service-card-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--service-card-ring', defaultValue: 'rgba(var(--primary-rgb),0.05)' },
              { property: 'border-radius', token: '--service-card-radius', defaultValue: '2.5rem' },
              { property: 'box-shadow', token: '--service-card-shadow' },
              { property: 'padding', token: '--service-card-padding' },
            ],
          },
          {
            id: 'services-card-icon',
            name: 'Service Card Icon',
            description: 'w-16 h-16 rounded-2xl icon with animated bounce (center only), hover rotate+scale, glow',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\] .rounded-2xl'],
            tokenMappings: [
              { property: 'background', token: '--service-icon-bg', defaultValue: 'rgb(241 245 249)' },
              { property: 'border-color', token: '--service-icon-ring' },
            ],
          },
          {
            id: 'services-card-icon-glow',
            name: 'Service Icon Glow',
            description: 'bg-primary/40 blur-2xl glow on hover',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\] .blur-2xl'],
            tokenMappings: [
              { property: 'background', token: '--service-icon-glow' },
            ],
          },
          {
            id: 'services-card-title',
            name: 'Service Card Title',
            description: 'h4 text-2xl font-medium',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\] h4'],
            tokenMappings: [
              { property: 'color', token: '--text-service-title' },
              { property: 'font-size', token: '--typo-service-title-size', defaultValue: '1.5rem' },
              { property: 'font-weight', token: '--typo-service-title-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-service-title-family', defaultValue: 'heading' },
              { property: 'line-height', token: '--typo-service-title-lh', defaultValue: '1.3' },
            ],
          },
          {
            id: 'services-card-desc',
            name: 'Service Card Description',
            description: 'Description paragraph',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\] p'],
            tokenMappings: [
              { property: 'color', token: '--text-service-desc' },
              { property: 'font-size', token: '--typo-service-desc-size' },
              { property: 'font-family', token: '--typo-service-desc-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-service-desc-lh', defaultValue: '1.5' },
            ],
          },
          {
            id: 'services-card-link',
            name: 'Learn More Link',
            description: '"Learn More" with → arrow, links to /zabiegi#key',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\] a.text-primary'],
            tokenMappings: [
              { property: 'color', token: '--text-service-link' },
              { property: 'font-family', token: '--typo-service-link-family', defaultValue: 'body' },
              { property: 'font-weight', token: '--typo-service-link-weight', defaultValue: '500' },
            ],
          },
          {
            id: 'services-card-gradient-overlay',
            name: 'Card Gradient Overlay',
            description: 'Hover-reveal gradient from-primary/5 to-primary/10',
            cssTargets: ['[data-bp="services"] .rounded-\\[2\\.5rem\\] .bg-gradient-to-br'],
            tokenMappings: [
              { property: 'background', token: '--service-overlay-gradient' },
            ],
          },
        ],
      },
      // ── 3. Testimonials Section ─────────────────────────────────────────────
      {
        id: 'center-testimonials',
        name: 'Testimonials',
        dataBp: 'testimonials',
        description: '4-layer glass header with star rating + horizontal scroll carousel + external CTA',
        objects: [
          {
            id: 'testimonials-header-glow',
            name: 'Header Glow Layer',
            description: 'Outer glow behind testimonials header',
            cssTargets: ['[data-bp="testimonials"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--testimonials-glow-bg' },
              { property: 'opacity', token: '--testimonials-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'testimonials-header-border',
            name: 'Header Gradient Border',
            description: 'from-primary to-accent',
            cssTargets: ['[data-bp="testimonials"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--testimonials-border-gradient' },
              { property: 'opacity', token: '--testimonials-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'testimonials-header-panel',
            name: 'Header Glass Panel',
            description: '4-layer glass card with tag, title (dangerouslySetInnerHTML), description, star rating',
            cssTargets: ['[data-bp="testimonials"] .surface-elevated', '[data-bp="testimonials"] .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--testimonials-panel-bg' },
              { property: 'backdrop-filter', token: '--testimonials-panel-blur' },
              { property: 'box-shadow', token: '--testimonials-panel-shadow' },
              { property: 'padding', token: '--testimonials-panel-padding' },
              { property: 'border-radius', token: '--testimonials-panel-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'testimonials-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['[data-bp="testimonials"] .surface-glass .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--testimonials-line-gradient' },
            ],
          },
          {
            id: 'testimonials-tag',
            name: 'Testimonials Tag',
            description: 'h2 "Testimonials" uppercase',
            cssTargets: ['[data-bp="testimonials"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonials-tag' },
              { property: 'font-family', token: '--typo-testimonials-tag-family', defaultValue: 'body' },
              { property: 'font-weight', token: '--typo-testimonials-tag-weight', defaultValue: '400' },
              { property: 'font-size', token: '--typo-testimonials-tag-size', defaultValue: '0.75rem' },
              { property: 'letter-spacing', token: '--typo-testimonials-tag-tracking', defaultValue: '0.3em' },
              { property: 'text-transform', token: '--typo-testimonials-tag-transform', defaultValue: 'uppercase' },
            ],
            editableText: { key: 'testimonials-tag', defaultValue: 'Opinie', multiline: false },
          },
          {
            id: 'testimonials-title',
            name: 'Testimonials Title',
            description: 'font-script h3 rendered via dangerouslySetInnerHTML',
            cssTargets: ['[data-bp="testimonials"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonials-title' },
              { property: 'font-size', token: '--typo-testimonials-title-size' },
              { property: 'font-family', token: '--typo-testimonials-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-testimonials-title-transform', defaultValue: 'none' },
              { property: 'font-weight', token: '--typo-testimonials-title-weight', defaultValue: '600' },
              { property: 'line-height', token: '--typo-testimonials-title-lh', defaultValue: '1.2' },
            ],
            editableText: { key: 'testimonials-title', defaultValue: 'Co mówią nasi pacjenci', multiline: false },
          },
          {
            id: 'testimonials-description',
            name: 'Description',
            description: 'Subtitle paragraph',
            cssTargets: ['[data-bp="testimonials"] .surface-glass p'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonials-desc' },
              { property: 'font-size', token: '--typo-testimonials-desc-size' },
              { property: 'font-family', token: '--typo-testimonials-desc-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-testimonials-desc-lh', defaultValue: '1.6' },
              { property: 'font-weight', token: '--typo-testimonials-desc-weight', defaultValue: '400' },
            ],
            editableText: { key: 'testimonials-desc', defaultValue: 'Poznaj opinie naszych zadowolonych pacjentów', multiline: true },
          },
          {
            id: 'testimonials-star-rating',
            name: 'Star Rating Row',
            description: '5 filled Star icons (yellow), rating label, review count (182)',
            cssTargets: ['[data-bp="testimonials"] .fill-yellow-400'],
            tokenMappings: [
              { property: 'color', token: '--star-fill-color', defaultValue: '#facc15' },
              { property: 'fill', token: '--star-fill', defaultValue: '#facc15' },
            ],
          },
          {
            id: 'testimonials-rating-label',
            name: 'Rating Label',
            description: 'Rating text and review count',
            cssTargets: ['[data-bp="testimonials"] .flex.items-center.justify-center span'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonials-rating' },
              { property: 'font-family', token: '--typo-testimonials-rating-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'testimonials-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['[data-bp="testimonials"] .surface-glass .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--testimonials-line-bottom-gradient' },
            ],
          },
          {
            id: 'testimonials-shimmer',
            name: 'Header Shimmer',
            description: 'Animated sweep inside header',
            cssTargets: ['[data-bp="testimonials"] .surface-glass > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--testimonials-shimmer-gradient' },
            ],
          },
          {
            id: 'testimonials-card',
            name: 'Testimonial Card',
            description: 'rounded-xl, bg-white, shadow-lg, responsive 1/2/3/4 per slide',
            cssTargets: ['[data-bp="testimonials"] .bg-white.rounded-xl'],
            tokenMappings: [
              { property: 'background', token: '--testimonial-card-bg', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--testimonial-card-shadow' },
              { property: 'border-color', token: '--testimonial-card-border', defaultValue: 'rgb(243 244 246)' },
              { property: 'border-radius', token: '--testimonial-card-radius', defaultValue: '0.75rem' },
              { property: 'padding', token: '--testimonial-card-padding' },
            ],
          },
          {
            id: 'testimonials-card-stars',
            name: 'Card Star Rating',
            description: 'Filled yellow stars per testimonial rating',
            cssTargets: ['[data-bp="testimonials"] .bg-white .fill-yellow-400'],
            tokenMappings: [
              { property: 'fill', token: '--testimonial-star-fill', defaultValue: '#facc15' },
            ],
          },
          {
            id: 'testimonials-card-quote',
            name: 'Card Quote',
            description: 'blockquote text, line-clamp-6',
            cssTargets: ['[data-bp="testimonials"] blockquote p'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonial-quote' },
              { property: 'font-size', token: '--typo-testimonial-quote-size' },
              { property: 'font-family', token: '--typo-testimonial-quote-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-testimonial-quote-lh', defaultValue: '1.6' },
              { property: 'font-style', token: '--typo-testimonial-quote-style', defaultValue: 'normal' },
            ],
          },
          {
            id: 'testimonials-card-author',
            name: 'Card Author',
            description: 'Author name text',
            cssTargets: ['[data-bp="testimonials"] .border-t .font-normal'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonial-author' },
              { property: 'font-family', token: '--typo-testimonial-author-family', defaultValue: 'body' },
              { property: 'font-weight', token: '--typo-testimonial-author-weight', defaultValue: '400' },
              { property: 'font-size', token: '--typo-testimonial-author-size' },
            ],
          },
          {
            id: 'testimonials-card-procedure',
            name: 'Card Procedure',
            description: 'Procedure name in text-primary',
            cssTargets: ['[data-bp="testimonials"] .border-t .text-primary'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonial-procedure' },
              { property: 'font-family', token: '--typo-testimonial-procedure-family', defaultValue: 'body' },
              { property: 'font-size', token: '--typo-testimonial-procedure-size' },
            ],
          },
          {
            id: 'testimonials-card-date',
            name: 'Card Date',
            description: 'Date text',
            cssTargets: ['[data-bp="testimonials"] .border-t .text-xs'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonial-date' },
              { property: 'font-family', token: '--typo-testimonial-date-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'testimonials-external-cta',
            name: 'External CTA Link',
            description: '"See all reviews" link to znanylekarz.pl with external link SVG icon',
            cssTargets: ['[data-bp="testimonials"] a[target="_blank"]'],
            tokenMappings: [
              { property: 'color', token: '--text-testimonials-cta' },
              { property: 'font-family', token: '--typo-testimonials-cta-family', defaultValue: 'body' },
              { property: 'font-weight', token: '--typo-testimonials-cta-weight', defaultValue: '500' },
              { property: 'font-size', token: '--typo-testimonials-cta-size' },
            ],
            editableText: { key: 'testimonials-cta', defaultValue: 'Zobacz wszystkie opinie', multiline: false },
          },
        ],
      },
      // ── 4. News Section (same as home) ──────────────────────────────────────
      {
        id: 'center-news',
        name: 'News Section',
        dataBp: 'news',
        description: 'Same News component as home page: 4-layer glass header + grid-cols-3 news cards + modal',
        objects: [
          {
            id: 'center-news-header',
            name: 'News Header Panel',
            description: '4-layer glass card with title, "See All" button, shimmer',
            cssTargets: ['#aktualnosci .surface-elevated', '#aktualnosci .surface-glass'],
            tokenMappings: [
              { property: 'background', token: '--news-panel-bg' },
              { property: 'backdrop-filter', token: '--news-panel-blur' },
              { property: 'box-shadow', token: '--news-panel-shadow' },
              { property: 'padding', token: '--news-panel-padding' },
              { property: 'border-radius', token: '--news-panel-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'center-news-header-title',
            name: 'News Header Title',
            description: 'h3 title text inside the SectionHeader',
            cssTargets: ['#aktualnosci h3'],
            tokenMappings: [
              { property: 'color', token: '--text-news-title' },
              { property: 'font-size', token: '--typo-news-title-size' },
              { property: 'font-weight', token: '--typo-news-title-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-news-title-family', defaultValue: 'heading' },
              { property: 'line-height', token: '--typo-news-title-lh', defaultValue: '1.2' },
            ],
          },
          {
            id: 'center-news-card',
            name: 'News Card',
            description: 'Clickable card with rounded-3xl, bg-card',
            cssTargets: ['#aktualnosci .bg-card'],
            tokenMappings: [
              { property: 'background', token: '--card-bg' },
              { property: 'border-color', token: '--card-border' },
              { property: 'box-shadow', token: '--card-shadow' },
              { property: 'border-radius', token: '--card-radius-news', defaultValue: '1.5rem' },
              { property: 'padding', token: '--card-padding-news' },
            ],
          },
          {
            id: 'center-news-card-title',
            name: 'News Card Title',
            description: 'h4 card title text',
            cssTargets: ['#aktualnosci .bg-card h4'],
            tokenMappings: [
              { property: 'color', token: '--text-news-card-title' },
              { property: 'font-size', token: '--typo-news-card-title-size' },
              { property: 'font-weight', token: '--typo-news-card-title-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-news-card-title-family', defaultValue: 'heading' },
              { property: 'line-height', token: '--typo-news-card-title-lh', defaultValue: '1.3' },
            ],
          },
          {
            id: 'center-news-card-excerpt',
            name: 'News Card Excerpt',
            description: 'Card excerpt paragraph text',
            cssTargets: ['#aktualnosci .bg-card p'],
            tokenMappings: [
              { property: 'color', token: '--text-news-card-excerpt' },
              { property: 'font-size', token: '--typo-news-card-excerpt-size' },
              { property: 'font-family', token: '--typo-news-card-excerpt-family', defaultValue: 'body' },
              { property: 'line-height', token: '--typo-news-card-excerpt-lh', defaultValue: '1.5' },
            ],
          },
          {
            id: 'center-news-date-badge',
            name: 'Date Badge',
            description: 'Calendar icon + date pill',
            cssTargets: ['#aktualnosci .backdrop-blur-md'],
            tokenMappings: [
              { property: 'background', token: '--badge-date-bg' },
              { property: 'color', token: '--badge-date-text' },
              { property: 'font-size', token: '--typo-badge-date-size', defaultValue: '0.75rem' },
              { property: 'font-family', token: '--typo-badge-date-family', defaultValue: 'body' },
              { property: 'border-radius', token: '--badge-date-radius' },
            ],
          },
        ],
      },
      // ── 5. Partners Section (shell, same as home) ───────────────────────────
      {
        id: 'center-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component as home page: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'center-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'center-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 6. Footer (shell, same as home) ─────────────────────────────────────
      {
        id: 'center-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component as home page: 4-column grid, bottom bar',
        objects: [
          {
            id: 'center-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'center-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'team',
    name: 'Team',
    route: '/zespol',
    icon: 'Users',
    description: 'Staff intro, portrait carousel grid, staff modal, partners, footer',
    sections: [
      // ── 1. Intro Section ────────────────────────────────────────────────────
      {
        id: 'team-intro',
        name: 'Intro Section',
        dataBp: 'team-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel with title and subtitle',
        objects: [
          {
            id: 'team-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="staff", centered max-w-2xl aspect-square max-h-[300px]',
            cssTargets: ['[data-bp="team-intro"] .section-intro-bg', '[data-bp="team-intro"] img'],
            tokenMappings: [
              { property: 'opacity', token: '--team-intro-bg-opacity', defaultValue: '0.95' },
              { property: 'border-radius', token: '--team-intro-bg-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'team-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur from-primary/20 to-accent/20',
            cssTargets: ['[data-bp="team-intro"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--team-intro-glow-bg' },
              { property: 'filter', token: '--team-intro-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--team-intro-glow-opacity', defaultValue: '0.75' },
              { property: 'border-radius', token: '--team-intro-glow-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'team-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent border ring (implicit in bg-gradient-medical border)',
            cssTargets: ['[data-bp="team-intro"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'border-color', token: '--team-intro-border-color' },
              { property: 'border-radius', token: '--team-intro-border-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'team-intro-panel',
            name: 'Main Panel',
            description: 'Layer 3: bg-gradient-medical shadow-xl with border-primary/10',
            cssTargets: ['[data-bp="team-intro"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--team-intro-panel-bg' },
              { property: 'box-shadow', token: '--team-intro-panel-shadow' },
              { property: 'border-color', token: '--team-intro-panel-border' },
              { property: 'border-radius', token: '--team-intro-panel-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'team-intro-glass',
            name: 'Interior Glass Panel',
            description: 'Layer 4: backdrop-blur-xl, bg-white/40, rounded-[1rem], inner content container',
            cssTargets: ['[data-bp="team-intro"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--team-intro-glass-bg' },
              { property: 'backdrop-filter', token: '--team-intro-glass-blur', defaultValue: 'blur(24px)' },
              { property: 'box-shadow', token: '--team-intro-glass-shadow' },
              { property: 'border-color', token: '--team-intro-glass-border' },
              { property: 'border-radius', token: '--team-intro-glass-radius', defaultValue: '1rem' },
              { property: 'padding', token: '--team-intro-glass-padding', defaultValue: '1rem 1.25rem' },
            ],
          },
          {
            id: 'team-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px] w-20 divider above title',
            cssTargets: ['[data-bp="team-intro"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--team-intro-line-gradient' },
              { property: 'height', token: '--team-intro-line-height', defaultValue: '2px' },
            ],
          },
          {
            id: 'team-intro-title',
            name: 'Title',
            description: 'h1 font-script text-gradient "Our Team", split into word spans',
            cssTargets: ['[data-bp="team-intro"] h1', '[data-bp="team-intro"] .text-gradient'],
            tokenMappings: [
              { property: 'color', token: '--text-team-intro-title' },
              { property: 'font-size', token: '--typo-team-intro-title-size' },
              { property: 'font-weight', token: '--typo-team-intro-title-weight', defaultValue: '600' },
              { property: 'line-height', token: '--typo-team-intro-title-lh', defaultValue: '1.25' },
              { property: 'letter-spacing', token: '--typo-team-intro-title-tracking', defaultValue: '-0.025em' },
              { property: 'font-family', token: '--typo-team-intro-title-family', defaultValue: 'heading' },
              { property: 'text-transform', token: '--typo-team-intro-title-transform', defaultValue: 'none' },
              { property: 'background-image', token: '--team-intro-title-gradient' },
              { property: 'text-shadow', token: '--shadow-team-intro-title' },
            ],
            editableText: { key: 'team-intro-title', defaultValue: 'Our Team', multiline: false },
          },
          {
            id: 'team-intro-subtitle',
            name: 'Subtitle',
            description: 'Staff subtitle paragraph, text-slate-800 dark:text-slate-200, font-medium',
            cssTargets: ['[data-bp="team-intro"] p'],
            tokenMappings: [
              { property: 'color', token: '--text-team-intro-subtitle' },
              { property: 'font-size', token: '--typo-team-intro-subtitle-size' },
              { property: 'font-weight', token: '--typo-team-intro-subtitle-weight', defaultValue: '500' },
              { property: 'line-height', token: '--typo-team-intro-subtitle-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-team-intro-subtitle-family', defaultValue: 'body' },
              { property: 'text-shadow', token: '--shadow-team-intro-subtitle' },
            ],
            editableText: { key: 'team-intro-subtitle', defaultValue: 'Poznaj naszych ekspertów', multiline: false },
          },
          {
            id: 'team-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient h-[2px] w-20 divider below subtitle',
            cssTargets: ['[data-bp="team-intro"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--team-intro-line-bottom-gradient' },
              { property: 'height', token: '--team-intro-line-bottom-height', defaultValue: '2px' },
            ],
          },
          {
            id: 'team-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel, 105deg gradient with white/15',
            cssTargets: ['[data-bp="team-intro"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--team-intro-shimmer-gradient' },
              { property: 'opacity', token: '--team-intro-shimmer-opacity', defaultValue: '1' },
            ],
          },
        ],
      },
      // ── 2. Staff Carousel (Portrait Grid) ───────────────────────────────────
      {
        id: 'team-carousel',
        name: 'Staff Carousel (Portrait Grid)',
        dataBp: 'team-carousel',
        description: 'Grid-cols-4 portrait cards with conic gradient border animation, wave entrance, hover effects',
        objects: [
          {
            id: 'team-carousel-container',
            name: 'Carousel Container',
            description: 'max-w-[1280px] wrapper with py-12 padding',
            cssTargets: ['[data-bp="team-carousel"]'],
            tokenMappings: [
              { property: 'padding-top', token: '--team-carousel-pt', defaultValue: '3rem' },
              { property: 'padding-bottom', token: '--team-carousel-pb', defaultValue: '3rem' },
              { property: 'background', token: '--team-carousel-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'team-css-styles',
            name: 'CSS Styles Block',
            description: '@property --staff-gradient-angle, @keyframes staffBorderSpin (6.2s/3.1s hover), .premium-staff-card hover scale 1.02, prefers-reduced-motion override',
            cssTargets: ['.premium-staff-card', '.staff-card-border'],
            tokenMappings: [
              { property: 'animation-duration', token: '--staff-border-spin-duration', defaultValue: '6.2s' },
              { property: 'transform', token: '--staff-card-hover-scale', defaultValue: 'scale(1.02)' },
            ],
          },
          {
            id: 'team-portrait-grid',
            name: 'Portrait Grid',
            description: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4, dynamic staff from API sorted by order_index',
            cssTargets: ['[data-bp="team-carousel"] .grid'],
            tokenMappings: [
              { property: 'gap', token: '--team-grid-gap', defaultValue: '3rem' },
              { property: 'grid-template-columns', token: '--team-grid-cols' },
            ],
          },
          {
            id: 'team-portrait-card',
            name: 'Portrait Card',
            description: '18rem × 27rem, rounded-[1.5rem], premium-staff-card with conic gradient border, bg hsl(--background)',
            cssTargets: ['.premium-staff-card'],
            tokenMappings: [
              { property: 'width', token: '--portrait-card-width', defaultValue: '18rem' },
              { property: 'height', token: '--portrait-card-height', defaultValue: '27rem' },
              { property: 'border-radius', token: '--portrait-card-radius', defaultValue: '1.5rem' },
              { property: 'padding', token: '--portrait-card-padding', defaultValue: '0.4rem' },
              { property: 'background', token: '--portrait-card-bg' },
            ],
          },
          {
            id: 'team-card-conic-border',
            name: 'Animated Conic Gradient Border',
            description: '.staff-card-border, spinning conic gradient (primary/white), rounded-[1.6rem], accelerates on hover (3.1s)',
            cssTargets: ['.staff-card-border'],
            tokenMappings: [
              { property: 'background', token: '--staff-conic-gradient' },
              { property: 'opacity', token: '--staff-border-opacity', defaultValue: '0.9' },
              { property: 'border-radius', token: '--staff-border-radius', defaultValue: '1.6rem' },
            ],
          },
          {
            id: 'team-card-inner',
            name: 'Card Inner',
            description: 'rounded-[1.25rem] inner content container, bg hsl(--background), overflow hidden',
            cssTargets: ['.premium-staff-card > .relative.rounded-\\[1\\.25rem\\]'],
            tokenMappings: [
              { property: 'background', token: '--portrait-inner-bg' },
              { property: 'border-radius', token: '--portrait-inner-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'team-card-backdrop-blur',
            name: 'Backdrop Blur Panel',
            description: 'Bottom 30% of card, blur(0.8rem), mask-image gradient, slides down on hover',
            cssTargets: ['.premium-staff-card [style*="backdropFilter"]'],
            tokenMappings: [
              { property: 'backdrop-filter', token: '--portrait-blur', defaultValue: 'blur(0.8rem)' },
              { property: 'border-radius', token: '--portrait-blur-radius', defaultValue: '0 0 1rem 1rem' },
              { property: 'height', token: '--portrait-blur-height', defaultValue: '30%' },
            ],
          },
          {
            id: 'team-card-portrait-image',
            name: 'Portrait Image',
            description: 'Aspect ratio 2/3 → 1/1 on hover, object-position shifts from 50% 5% to 50% 10%',
            cssTargets: ['.premium-staff-card img'],
            tokenMappings: [
              { property: 'border-radius', token: '--portrait-image-radius', defaultValue: '1.1rem' },
              { property: 'object-fit', token: '--portrait-image-fit', defaultValue: 'cover' },
              { property: 'object-position', token: '--portrait-image-position', defaultValue: '50% 5%' },
            ],
          },
          {
            id: 'team-card-info-section',
            name: 'Info Section',
            description: 'Hover-revealed section with name, role, tag, and button. px-4 pt-3 pb-4, height 33.3%',
            cssTargets: ['.premium-staff-card section'],
            tokenMappings: [
              { property: 'padding', token: '--portrait-info-padding', defaultValue: '0 1rem 1rem 1rem' },
            ],
          },
          {
            id: 'team-card-hover-name',
            name: 'Hover Name',
            description: 'h2 font-script text-xl font-semibold, slides in from above on hover, color hsl(--foreground)',
            cssTargets: ['.premium-staff-card section h2'],
            tokenMappings: [
              { property: 'color', token: '--text-portrait-name' },
              { property: 'font-size', token: '--typo-portrait-name-size', defaultValue: '1.25rem' },
              { property: 'font-weight', token: '--typo-portrait-name-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-portrait-name-family', defaultValue: 'heading' },
              { property: 'letter-spacing', token: '--typo-portrait-name-tracking' },
            ],
          },
          {
            id: 'team-card-hover-role',
            name: 'Hover Role',
            description: 'Role text, text-sm leading-snug, slides in from below with 0.1s delay, color hsl(--muted-foreground)',
            cssTargets: ['.premium-staff-card section p'],
            tokenMappings: [
              { property: 'color', token: '--text-portrait-role' },
              { property: 'font-size', token: '--typo-portrait-role-size', defaultValue: '0.875rem' },
              { property: 'line-height', token: '--typo-portrait-role-lh', defaultValue: '1.375' },
              { property: 'font-family', token: '--typo-portrait-role-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-card-specialty-tag',
            name: 'Specialty Tag',
            description: '"Dyrektor" or "Specjalista" text-xs font-medium, color hsl(--primary)',
            cssTargets: ['.premium-staff-card section span'],
            tokenMappings: [
              { property: 'color', token: '--text-portrait-tag' },
              { property: 'font-size', token: '--typo-portrait-tag-size', defaultValue: '0.75rem' },
              { property: 'font-weight', token: '--typo-portrait-tag-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-portrait-tag-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-portrait-tag-transform', defaultValue: 'none' },
            ],
          },
          {
            id: 'team-card-view-button',
            name: 'Zobacz Button',
            description: 'Rounded-full view profile button with chevron SVG, bg hsl(--accent), text hsl(--foreground)',
            cssTargets: ['.premium-staff-card section button'],
            tokenMappings: [
              { property: 'background', token: '--btn-portrait-bg' },
              { property: 'color', token: '--btn-portrait-text' },
              { property: 'border-radius', token: '--btn-portrait-radius', defaultValue: '9999px' },
              { property: 'padding', token: '--btn-portrait-padding', defaultValue: '0.5rem 1rem' },
              { property: 'font-size', token: '--typo-portrait-btn-size', defaultValue: '0.875rem' },
              { property: 'font-weight', token: '--typo-portrait-btn-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-portrait-btn-family', defaultValue: 'body' },
            ],
            editableText: { key: 'team-card-view-button', defaultValue: 'Zobacz', multiline: false },
          },
          {
            id: 'team-card-vignette',
            name: 'Vignette Overlay',
            description: 'Radial gradient from transparent center to muted-foreground-rgb/38, visible when not hovered, fades on hover',
            cssTargets: ['.premium-staff-card .rounded-\\[1\\.1rem\\][style*="radial-gradient"]'],
            tokenMappings: [
              { property: 'background', token: '--portrait-vignette-gradient' },
              { property: 'opacity', token: '--portrait-vignette-opacity', defaultValue: '1' },
            ],
          },
          {
            id: 'team-card-name-overlay',
            name: 'Name Overlay (Default State)',
            description: 'Bottom gradient with name h3 and role p (gradient text), visible when not hovered, linear-gradient to top from muted-foreground-rgb/80',
            cssTargets: ['.premium-staff-card .text-center[style*="linear-gradient"]'],
            tokenMappings: [
              { property: 'background', token: '--portrait-name-overlay-gradient' },
              { property: 'padding', token: '--portrait-name-overlay-padding', defaultValue: '1rem' },
            ],
          },
          {
            id: 'team-card-name-overlay-title',
            name: 'Overlay Name Text',
            description: 'h3 font-script text-lg font-semibold, white text on gradient overlay',
            cssTargets: ['.premium-staff-card .text-center h3'],
            tokenMappings: [
              { property: 'color', token: '--text-portrait-overlay-name', defaultValue: '#fff' },
              { property: 'font-size', token: '--typo-portrait-overlay-name-size', defaultValue: '1.125rem' },
              { property: 'font-weight', token: '--typo-portrait-overlay-name-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-portrait-overlay-name-family', defaultValue: 'heading' },
            ],
          },
          {
            id: 'team-card-name-overlay-role',
            name: 'Overlay Role Text',
            description: 'Gradient text from hsl(--accent) to hsl(--primary), background-clip text',
            cssTargets: ['.premium-staff-card .text-center p'],
            tokenMappings: [
              { property: 'background-image', token: '--portrait-overlay-role-gradient' },
              { property: 'font-size', token: '--typo-portrait-overlay-role-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-portrait-overlay-role-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-card-external-glow',
            name: 'External Glow Shadow',
            description: 'Box-shadow with primary-rgb/50 + accent-rgb/40, intensifies on hover, rounded-[1.5rem] -z-10',
            cssTargets: ['.premium-staff-card > .-z-10'],
            tokenMappings: [
              { property: 'box-shadow', token: '--portrait-glow-shadow' },
              { property: 'border-radius', token: '--portrait-glow-radius', defaultValue: '1.5rem' },
            ],
          },
        ],
      },
      // ── 3. Staff Modal (Portal) ─────────────────────────────────────────────
      {
        id: 'team-modal',
        name: 'Staff Modal',
        dataBp: 'team-modal',
        description: 'Portal to document.body, fixed inset-0 z-[9999], scale-in animation, AnimatePresence',
        objects: [
          {
            id: 'modal-backdrop',
            name: 'Backdrop',
            description: 'bg-black/60 backdrop-blur-sm, click-to-close, flex items-center justify-center',
            cssTargets: ['.fixed.inset-0.z-\\[9999\\]'],
            tokenMappings: [
              { property: 'background', token: '--modal-backdrop-bg', defaultValue: 'rgba(0,0,0,0.6)' },
              { property: 'backdrop-filter', token: '--modal-backdrop-blur', defaultValue: 'blur(4px)' },
            ],
          },
          {
            id: 'modal-card',
            name: 'Modal Card',
            description: 'max-w-5xl, rounded-[2.5rem], bg-white dark:bg-[#201526], border-primary/20, scale-in animation',
            cssTargets: ['.fixed.inset-0 > div'],
            tokenMappings: [
              { property: 'background', token: '--modal-card-bg', defaultValue: '#fff' },
              { property: 'border-radius', token: '--modal-card-radius', defaultValue: '2.5rem' },
              { property: 'border-color', token: '--modal-card-border' },
              { property: 'box-shadow', token: '--modal-card-shadow' },
              { property: 'padding', token: '--modal-card-padding', defaultValue: '1.5rem 2.5rem' },
              { property: 'max-width', token: '--modal-card-max-width', defaultValue: '64rem' },
            ],
          },
          {
            id: 'modal-close-top',
            name: 'Close Button (Top)',
            description: 'X icon 24px, rounded-full, absolute top-6 right-6, bg-slate-100 dark:bg-white/10, border-primary/10',
            cssTargets: ['.fixed.inset-0 button:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--modal-close-bg' },
              { property: 'color', token: '--modal-close-color' },
              { property: 'border-color', token: '--modal-close-border' },
              { property: 'border-radius', token: '--modal-close-radius', defaultValue: '9999px' },
              { property: 'padding', token: '--modal-close-padding', defaultValue: '0.5rem' },
            ],
          },
          {
            id: 'modal-content-area',
            name: 'Content Area',
            description: 'Inner padding container p-6 sm:p-10',
            cssTargets: ['.fixed.inset-0 > div > div'],
            tokenMappings: [
              { property: 'padding', token: '--modal-content-padding', defaultValue: '1.5rem 2.5rem' },
            ],
          },
          {
            id: 'modal-name',
            name: 'Staff Name',
            description: 'h2 font-script text-2xl sm:text-3xl font-semibold, text-slate-900 dark:text-white, tracking-wide',
            cssTargets: ['.fixed.inset-0 h2'],
            tokenMappings: [
              { property: 'color', token: '--text-modal-name' },
              { property: 'font-size', token: '--typo-modal-name-size' },
              { property: 'font-weight', token: '--typo-modal-name-weight', defaultValue: '600' },
              { property: 'line-height', token: '--typo-modal-name-lh', defaultValue: '1.25' },
              { property: 'letter-spacing', token: '--typo-modal-name-tracking', defaultValue: '0.025em' },
              { property: 'font-family', token: '--typo-modal-name-family', defaultValue: 'heading' },
            ],
          },
          {
            id: 'modal-role',
            name: 'Staff Role',
            description: 'h3 font-script-italic text-xl sm:text-2xl font-medium, text-primary',
            cssTargets: ['.fixed.inset-0 h3'],
            tokenMappings: [
              { property: 'color', token: '--text-modal-role' },
              { property: 'font-size', token: '--typo-modal-role-size' },
              { property: 'font-weight', token: '--typo-modal-role-weight', defaultValue: '500' },
              { property: 'line-height', token: '--typo-modal-role-lh', defaultValue: '1.25' },
              { property: 'font-family', token: '--typo-modal-role-family', defaultValue: 'accent' },
            ],
          },
          {
            id: 'modal-divider',
            name: 'Divider',
            description: 'h-1 w-20 bg-primary/40 rounded-full, mb-6',
            cssTargets: ['.fixed.inset-0 .bg-primary\\/40'],
            tokenMappings: [
              { property: 'background', token: '--modal-divider-bg' },
              { property: 'height', token: '--modal-divider-height', defaultValue: '0.25rem' },
              { property: 'width', token: '--modal-divider-width', defaultValue: '5rem' },
              { property: 'border-radius', token: '--modal-divider-radius', defaultValue: '9999px' },
            ],
          },
          {
            id: 'modal-image-container',
            name: 'Image Container',
            description: 'rounded-3xl overflow-hidden, border-primary/10, max-w-2xl mx-auto, aspect-[4/3]',
            cssTargets: ['.fixed.inset-0 .rounded-3xl'],
            tokenMappings: [
              { property: 'border-radius', token: '--modal-image-radius', defaultValue: '1.5rem' },
              { property: 'border-color', token: '--modal-image-border' },
              { property: 'background', token: '--modal-image-container-bg' },
            ],
          },
          {
            id: 'modal-image',
            name: 'Image',
            description: 'Static img or RotatingImages (Artur: 6 portraits rotating every 3s with AnimatePresence crossfade)',
            cssTargets: ['.fixed.inset-0 .rounded-3xl img'],
            tokenMappings: [
              { property: 'object-fit', token: '--modal-image-fit', defaultValue: 'cover' },
            ],
          },
          {
            id: 'modal-bio',
            name: 'Bio Text',
            description: 'prose prose-lg prose-slate dark:prose-invert, whitespace-pre-line, text-base sm:text-lg',
            cssTargets: ['.fixed.inset-0 .prose'],
            tokenMappings: [
              { property: 'color', token: '--text-modal-bio' },
              { property: 'font-size', token: '--typo-modal-bio-size' },
              { property: 'line-height', token: '--typo-modal-bio-leading', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-modal-bio-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'modal-close-bottom',
            name: 'Close Button (Bottom)',
            description: 'px-8 py-3, bg-primary/80, text-white, rounded-full, border-primary/10, mt-8 flex justify-end',
            cssTargets: ['.fixed.inset-0 .flex.justify-end button'],
            tokenMappings: [
              { property: 'background', token: '--btn-modal-close-bg' },
              { property: 'color', token: '--btn-modal-close-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-modal-close-radius', defaultValue: '9999px' },
              { property: 'border-color', token: '--btn-modal-close-border' },
              { property: 'padding', token: '--btn-modal-close-padding', defaultValue: '0.75rem 2rem' },
              { property: 'font-size', token: '--typo-modal-close-size' },
              { property: 'font-weight', token: '--typo-modal-close-weight', defaultValue: '400' },
              { property: 'font-family', token: '--typo-modal-close-family', defaultValue: 'body' },
            ],
            editableText: { key: 'modal-close-button', defaultValue: 'Zamknij', multiline: false },
          },
        ],
      },
      // ── 4. Partners Section (shared component, full tokens) ─────────────────
      {
        id: 'team-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: bg glows, glass header panel, 4-col partner logo grid, bottom accent line',
        objects: [
          {
            id: 'team-partners-bg-glow-left',
            name: 'Background Glow Left',
            description: 'Radial gradient blurred circle at left (blur 80px)',
            cssTargets: ['[data-bp="partners"] .pointer-events-none div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--partners-glow-left' },
              { property: 'filter', token: '--partners-glow-blur', defaultValue: 'blur(80px)' },
            ],
          },
          {
            id: 'team-partners-bg-glow-right',
            name: 'Background Glow Right',
            description: 'Radial gradient blurred circle at right (blur 80px)',
            cssTargets: ['[data-bp="partners"] .pointer-events-none div:last-child'],
            tokenMappings: [
              { property: 'background', token: '--partners-glow-right' },
              { property: 'filter', token: '--partners-glow-right-blur', defaultValue: 'blur(80px)' },
            ],
          },
          {
            id: 'team-partners-header-glow',
            name: 'Header Glow Layer',
            description: 'Outer glow behind header panel',
            cssTargets: ['[data-bp="partners"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--partners-header-glow' },
              { property: 'opacity', token: '--partners-header-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'team-partners-header-border',
            name: 'Header Gradient Border',
            description: 'Gradient border from-primary to-accent',
            cssTargets: ['[data-bp="partners"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--partners-header-border' },
              { property: 'opacity', token: '--partners-header-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'team-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical', '[data-bp="partners"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'backdrop-filter', token: '--partners-panel-blur' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'team-partners-decorative-top',
            name: 'Top Decorative Line',
            description: 'Gradient divider above title',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--partners-line-gradient' },
            ],
          },
          {
            id: 'team-partners-title',
            name: 'Section Title',
            description: '"Nasi partnerzy" h2 heading',
            cssTargets: ['[data-bp="partners"] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-partners-title' },
              { property: 'font-size', token: '--typo-partners-title-size' },
              { property: 'font-weight', token: '--typo-partners-title-weight', defaultValue: '900' },
              { property: 'font-family', token: '--typo-partners-title-family', defaultValue: 'heading' },
            ],
            editableText: { key: 'partners-title', defaultValue: 'Nasi partnerzy', multiline: false },
          },
          {
            id: 'team-partners-subtitle',
            name: 'Subtitle',
            description: 'Collaboration description paragraph',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl p'],
            tokenMappings: [
              { property: 'color', token: '--text-partners-subtitle' },
              { property: 'font-size', token: '--typo-partners-subtitle-size' },
              { property: 'font-family', token: '--typo-partners-subtitle-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-partners-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Gradient divider below subtitle',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--partners-line-bottom-gradient' },
            ],
          },
          {
            id: 'team-partners-shimmer',
            name: 'Header Shimmer',
            description: 'Animated sweep inside header panel',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--partners-shimmer-gradient' },
            ],
          },
          {
            id: 'team-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'Individual partner card with backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .grid > div', '[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'backdrop-filter', token: '--partner-card-blur', defaultValue: 'blur(4px)' },
              { property: 'border-color', token: '--partner-card-border', defaultValue: 'rgba(255,255,255,0.4)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
              { property: 'border-radius', token: '--partner-card-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'team-partners-logo-image',
            name: 'Partner Logo Image',
            description: 'Logo image with grayscale filter, color on hover',
            cssTargets: ['[data-bp="partners"] .grid img'],
            tokenMappings: [
              { property: 'filter', token: '--partner-logo-filter', defaultValue: 'grayscale(100%)' },
              { property: 'max-height', token: '--partner-logo-max-height', defaultValue: '4rem' },
            ],
          },
          {
            id: 'team-partners-accent-line',
            name: 'Bottom Accent Line',
            description: 'Gradient divider with infinite shimmer animation',
            cssTargets: ['[data-bp="partners"] .h-\\[1px\\]'],
            tokenMappings: [
              { property: 'background', token: '--partners-accent-gradient' },
            ],
          },
        ],
      },
      // ── 5. Footer (shared component, full tokens) ──────────────────────────
      {
        id: 'team-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: '4-column grid footer with brand, navigation, procedures, contact, and bottom bar',
        objects: [
          {
            id: 'team-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper, pt-6 pb-4',
            cssTargets: ['footer.theme-footer', '[data-bp="footer"]'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
              { property: 'padding-top', token: '--footer-pt', defaultValue: '1.5rem' },
              { property: 'padding-bottom', token: '--footer-pb', defaultValue: '1rem' },
            ],
          },
          {
            id: 'team-footer-brand',
            name: 'Brand Column',
            description: 'Logo, description text, and social links (Facebook, Instagram)',
            cssTargets: ['footer .space-y-6:first-child'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-brand' },
            ],
          },
          {
            id: 'team-footer-logo',
            name: 'Footer Logo',
            description: 'Art Medical Center logo image',
            cssTargets: ['footer img[alt="Art Medical Center"]'],
            tokenMappings: [
              { property: 'height', token: '--footer-logo-height', defaultValue: '3rem' },
            ],
          },
          {
            id: 'team-footer-description',
            name: 'Footer Description',
            description: 'Brand description paragraph',
            cssTargets: ['footer .space-y-6 > p'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-desc' },
              { property: 'line-height', token: '--typo-footer-desc-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-footer-desc-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-footer-social-links',
            name: 'Social Link Buttons',
            description: 'Facebook and Instagram icon buttons',
            cssTargets: ['footer .flex.gap-4 a'],
            tokenMappings: [
              { property: 'background', token: '--social-bg' },
              { property: 'color', token: '--social-icon' },
              { property: 'box-shadow', token: '--social-shadow' },
              { property: 'border-radius', token: '--social-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'team-footer-nav-title',
            name: 'Navigation Column Title',
            description: 'Uppercase tracking-widest heading for nav links',
            cssTargets: ['footer h3'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-heading' },
              { property: 'font-size', token: '--typo-footer-heading-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-footer-heading-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-footer-heading-transform', defaultValue: 'uppercase' },
            ],
          },
          {
            id: 'team-footer-nav-links',
            name: 'Navigation Links',
            description: '5 navigation links (About, Procedures, Patients, Pricing, Contact)',
            cssTargets: ['footer ul a', 'footer .space-y-4 a'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-link' },
              { property: 'font-weight', token: '--typo-footer-link-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-footer-link-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-footer-contact-icons',
            name: 'Contact Icons',
            description: 'MapPin, Phone, Mail icons in contact column',
            cssTargets: ['footer .text-primary svg'],
            tokenMappings: [
              { property: 'color', token: '--icon-footer-contact' },
            ],
          },
          {
            id: 'team-footer-contact-text',
            name: 'Contact Text',
            description: 'Address, phone, email text',
            cssTargets: ['footer .space-y-6 span'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-contact' },
              { property: 'font-size', token: '--typo-footer-contact-size' },
              { property: 'font-family', token: '--typo-footer-contact-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright text, Privacy Policy link, Terms link with border-t',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
              { property: 'padding-top', token: '--footer-bottom-pt', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'team-footer-copyright',
            name: 'Copyright Text',
            description: 'Copyright year text',
            cssTargets: ['footer .border-t p'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-copyright' },
              { property: 'font-size', token: '--typo-footer-copyright-size', defaultValue: '0.875rem' },
              { property: 'font-family', token: '--typo-footer-copyright-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'team-footer-legal-links',
            name: 'Legal Links',
            description: 'Privacy Policy and Terms links',
            cssTargets: ['footer .border-t a'],
            tokenMappings: [
              { property: 'color', token: '--text-footer-legal' },
              { property: 'font-size', token: '--typo-footer-legal-size', defaultValue: '0.75rem' },
              { property: 'font-family', token: '--typo-footer-legal-family', defaultValue: 'body' },
              { property: 'text-transform', token: '--typo-footer-legal-transform', defaultValue: 'uppercase' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'procedures',
    name: 'Procedures',
    route: '/zabiegi',
    icon: 'Sparkles',
    description: 'Procedures intro, category accordion filters, procedure cards, modal, pricing, download CTA',
    sections: [
      // ── 1a. Procedures Intro Header ─────────────────────────────────────────
      {
        id: 'procedures-intro',
        name: 'Procedures Intro',
        dataBp: 'procedures-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel with title and subtitle',
        objects: [
          {
            id: 'proc-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="procedures"',
            cssTargets: ['[data-bp="procedures-intro"] .section-intro-bg', '[data-bp="procedures-intro"] img'],
            tokenMappings: [
              { property: 'opacity', token: '--proc-intro-bg-opacity', defaultValue: '0.95' },
              { property: 'border-radius', token: '--proc-intro-bg-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'proc-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur from-primary/20 to-accent/20',
            cssTargets: ['[data-bp="procedures-intro"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-glow-bg' },
              { property: 'filter', token: '--proc-intro-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--proc-intro-glow-opacity', defaultValue: '0.75' },
              { property: 'border-radius', token: '--proc-intro-glow-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'proc-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['[data-bp="procedures-intro"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-border-gradient' },
              { property: 'opacity', token: '--proc-intro-border-opacity', defaultValue: '0.3' },
              { property: 'border-radius', token: '--proc-intro-border-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'proc-intro-panel',
            name: 'Main Panel',
            description: 'Layer 3: bg-gradient-medical shadow-xl with border-primary/10',
            cssTargets: ['[data-bp="procedures-intro"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-panel-bg' },
              { property: 'box-shadow', token: '--proc-intro-panel-shadow' },
              { property: 'border-color', token: '--proc-intro-panel-border' },
              { property: 'border-radius', token: '--proc-intro-panel-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'proc-intro-glass',
            name: 'Interior Glass Panel',
            description: 'Layer 4: backdrop-blur-xl, bg-white/40, rounded-[1rem]',
            cssTargets: ['[data-bp="procedures-intro"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-glass-bg' },
              { property: 'backdrop-filter', token: '--proc-intro-glass-blur', defaultValue: 'blur(24px)' },
              { property: 'box-shadow', token: '--proc-intro-glass-shadow' },
              { property: 'border-color', token: '--proc-intro-glass-border' },
              { property: 'border-radius', token: '--proc-intro-glass-radius', defaultValue: '1rem' },
              { property: 'padding', token: '--proc-intro-glass-padding', defaultValue: '1rem 1.25rem' },
            ],
          },
          {
            id: 'proc-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px] w-20 divider above title',
            cssTargets: ['[data-bp="procedures-intro"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-line-gradient' },
              { property: 'height', token: '--proc-intro-line-height', defaultValue: '2px' },
            ],
          },
          {
            id: 'proc-intro-title',
            name: 'Title',
            description: 'h1 font-script text-gradient, rendered via dangerouslySetInnerHTML',
            cssTargets: ['[data-bp="procedures-intro"] h1', '[data-bp="procedures-intro"] .text-gradient'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-intro-title' },
              { property: 'font-size', token: '--typo-proc-intro-title-size' },
              { property: 'font-weight', token: '--typo-proc-intro-title-weight', defaultValue: '600' },
              { property: 'line-height', token: '--typo-proc-intro-title-lh', defaultValue: '1.25' },
              { property: 'letter-spacing', token: '--typo-proc-intro-title-tracking', defaultValue: '-0.025em' },
              { property: 'font-family', token: '--typo-proc-intro-title-family', defaultValue: 'heading' },
              { property: 'background-image', token: '--proc-intro-title-gradient' },
              { property: 'text-shadow', token: '--shadow-proc-intro-title' },
            ],
          },
          {
            id: 'proc-intro-subtitle',
            name: 'Subtitle',
            description: 'Description paragraph, text-slate-800 dark:text-slate-200, font-medium',
            cssTargets: ['[data-bp="procedures-intro"] p'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-intro-subtitle' },
              { property: 'font-size', token: '--typo-proc-intro-subtitle-size' },
              { property: 'font-weight', token: '--typo-proc-intro-subtitle-weight', defaultValue: '500' },
              { property: 'line-height', token: '--typo-proc-intro-subtitle-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-proc-intro-subtitle-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient h-[2px] w-20 divider below subtitle',
            cssTargets: ['[data-bp="procedures-intro"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-line-bottom-gradient' },
              { property: 'height', token: '--proc-intro-line-bottom-height', defaultValue: '2px' },
            ],
          },
          {
            id: 'proc-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel, 105deg gradient',
            cssTargets: ['[data-bp="procedures-intro"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--proc-intro-shimmer-gradient' },
              { property: 'opacity', token: '--proc-intro-shimmer-opacity', defaultValue: '1' },
            ],
          },
        ],
      },
      // ── 1b. Procedure Filters (Accordion) ───────────────────────────────────
      {
        id: 'procedures-filters',
        name: 'Procedure Filters (Accordion)',
        dataBp: 'procedure-filters',
        description: 'Dynamic categories from API, each as accordion with subcategories and procedure card grids',
        objects: [
          {
            id: 'proc-filters-container',
            name: 'Filters Container',
            description: 'space-y-6 wrapper for all category accordions',
            cssTargets: ['[data-bp="procedure-filters"]', '[data-bp="procedure-filters"] > .space-y-6'],
            tokenMappings: [
              { property: 'gap', token: '--proc-filters-gap', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'proc-category-header',
            name: 'Category Header Button',
            description: 'p-6 bg-white dark:bg-[#201526] rounded-2xl border-primary/10, with ProcedureIcon + name + ChevronDown',
            cssTargets: ['[data-bp="procedure-filters"] .rounded-2xl', '[data-bp="procedure-filters"] button > div'],
            tokenMappings: [
              { property: 'background', token: '--proc-cat-header-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--proc-cat-header-border', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'border-radius', token: '--proc-cat-header-radius', defaultValue: '1rem' },
              { property: 'box-shadow', token: '--proc-cat-header-shadow' },
              { property: 'padding', token: '--proc-cat-header-padding', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'proc-category-icon',
            name: 'Category Icon',
            description: 'ProcedureIcon (Lucide) in p-3 bg-primary/10 rounded-xl container',
            cssTargets: ['[data-bp="procedure-filters"] .rounded-xl.bg-primary\\/10'],
            tokenMappings: [
              { property: 'background', token: '--proc-icon-bg', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'border-radius', token: '--proc-icon-radius', defaultValue: '0.75rem' },
              { property: 'padding', token: '--proc-icon-padding', defaultValue: '0.75rem' },
            ],
          },
          {
            id: 'proc-category-name',
            name: 'Category Name',
            description: 'h3 text-2xl md:text-3xl font-normal text-slate-900 dark:text-white uppercase tracking-wide',
            cssTargets: ['[data-bp="procedure-filters"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-cat-name' },
              { property: 'font-size', token: '--typo-proc-cat-name-size' },
              { property: 'font-weight', token: '--typo-proc-cat-name-weight', defaultValue: '400' },
              { property: 'letter-spacing', token: '--typo-proc-cat-tracking', defaultValue: '0.025em' },
              { property: 'text-transform', token: '--typo-proc-cat-transform', defaultValue: 'uppercase' },
              { property: 'font-family', token: '--typo-proc-cat-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-category-chevron',
            name: 'Category Chevron',
            description: 'ChevronDown w-6 h-6 text-primary, animated 180° rotation on expand',
            cssTargets: ['[data-bp="procedure-filters"] .text-primary.w-6'],
            tokenMappings: [
              { property: 'color', token: '--proc-chevron-color' },
            ],
          },
          {
            id: 'proc-category-description',
            name: 'Category Description',
            description: 'Expanded content text-lg text-slate-700 dark:text-slate-300 mb-6',
            cssTargets: ['[data-bp="procedure-filters"] .overflow-hidden p'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-cat-desc' },
              { property: 'font-size', token: '--typo-proc-cat-desc-size', defaultValue: '1.125rem' },
              { property: 'line-height', token: '--typo-proc-cat-desc-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-proc-cat-desc-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-subcategory-header',
            name: 'Subcategory Header Button',
            description: 'p-4 bg-gradient-to-l from-primary/5, rounded-xl, hover from-primary/10',
            cssTargets: ['[data-bp="procedure-filters"] .from-primary\\/5'],
            tokenMappings: [
              { property: 'background', token: '--proc-subcat-header-bg' },
              { property: 'border-radius', token: '--proc-subcat-header-radius', defaultValue: '0.75rem' },
              { property: 'padding', token: '--proc-subcat-header-padding', defaultValue: '1rem' },
            ],
          },
          {
            id: 'proc-subcategory-name',
            name: 'Subcategory Name',
            description: 'h4 text-xl font-normal text-primary uppercase tracking-widest',
            cssTargets: ['[data-bp="procedure-filters"] h4'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-subcat-name' },
              { property: 'font-size', token: '--typo-proc-subcat-name-size', defaultValue: '1.25rem' },
              { property: 'font-weight', token: '--typo-proc-subcat-name-weight', defaultValue: '400' },
              { property: 'letter-spacing', token: '--typo-proc-subcat-tracking', defaultValue: '0.1em' },
              { property: 'text-transform', token: '--typo-proc-subcat-transform', defaultValue: 'uppercase' },
              { property: 'font-family', token: '--typo-proc-subcat-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-subcategory-chevron',
            name: 'Subcategory Chevron',
            description: 'ChevronDown w-5 h-5 text-primary',
            cssTargets: ['[data-bp="procedure-filters"] .text-primary.w-5'],
            tokenMappings: [
              { property: 'color', token: '--proc-subchevron-color' },
            ],
          },
          {
            id: 'proc-card-grid',
            name: 'Procedure Card Grid',
            description: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3',
            cssTargets: ['[data-bp="procedure-filters"] .grid'],
            tokenMappings: [
              { property: 'gap', token: '--proc-card-grid-gap', defaultValue: '0.75rem' },
              { property: 'grid-template-columns', token: '--proc-card-grid-cols' },
            ],
          },
          {
            id: 'proc-card',
            name: 'Procedure Card',
            description: 'aspect-square rounded-xl, spring scale 1.05 on hover, border-primary/10, overflow hidden',
            cssTargets: ['[data-bp="procedure-filters"] .aspect-square.rounded-xl'],
            tokenMappings: [
              { property: 'border-color', token: '--proc-card-border', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'border-radius', token: '--proc-card-radius', defaultValue: '0.75rem' },
              { property: 'box-shadow', token: '--proc-card-shadow' },
            ],
          },
          {
            id: 'proc-card-image',
            name: 'Card Image',
            description: 'object-cover w-full h-full, scale 1.1 on hover transition',
            cssTargets: ['[data-bp="procedure-filters"] .aspect-square img'],
            tokenMappings: [
              { property: 'border-radius', token: '--proc-card-image-radius' },
              { property: 'object-fit', token: '--proc-card-image-fit', defaultValue: 'cover' },
            ],
          },
          {
            id: 'proc-card-gradient-overlay',
            name: 'Card Gradient Overlay',
            description: 'from-black/70 via-black/30 to-transparent, opacity 60→90 on hover',
            cssTargets: ['[data-bp="procedure-filters"] .aspect-square .bg-gradient-to-t'],
            tokenMappings: [
              { property: 'background', token: '--proc-card-overlay-gradient' },
              { property: 'opacity', token: '--proc-card-overlay-opacity', defaultValue: '0.6' },
            ],
          },
          {
            id: 'proc-card-name',
            name: 'Card Name',
            description: 'White text, line-clamp-2, bottom-positioned, text-sm font-medium',
            cssTargets: ['[data-bp="procedure-filters"] .aspect-square .text-white p'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-card-name', defaultValue: '#fff' },
              { property: 'font-size', token: '--typo-proc-card-name-size', defaultValue: '0.875rem' },
              { property: 'font-weight', token: '--typo-proc-card-name-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-proc-card-name-family', defaultValue: 'body' },
            ],
          },
        ],
      },
      // ── 1c. Procedure Modal (Portal) ────────────────────────────────────────
      {
        id: 'procedures-modal',
        name: 'Procedure Modal',
        dataBp: 'procedure-modal',
        description: 'Portal to document.body, fixed inset-0 z-[9999], role="dialog", aria-modal, focus trap, AnimatePresence',
        objects: [
          {
            id: 'proc-modal-backdrop',
            name: 'Backdrop',
            description: 'bg-black/60 backdrop-blur-sm, click-to-close, flex items-center justify-center',
            cssTargets: ['[data-bp="procedure-modal"]'],
            tokenMappings: [
              { property: 'background', token: '--proc-modal-backdrop-bg', defaultValue: 'rgba(0,0,0,0.6)' },
              { property: 'backdrop-filter', token: '--proc-modal-backdrop-blur', defaultValue: 'blur(4px)' },
            ],
          },
          {
            id: 'proc-modal-card',
            name: 'Modal Card',
            description: 'max-w-5xl, rounded-[2.5rem], bg-white dark:bg-[#201526], border-primary/20, scale-in animation',
            cssTargets: ['[data-bp="procedure-modal"] > div'],
            tokenMappings: [
              { property: 'background', token: '--proc-modal-card-bg', defaultValue: '#fff' },
              { property: 'border-radius', token: '--proc-modal-card-radius', defaultValue: '2.5rem' },
              { property: 'border-color', token: '--proc-modal-card-border' },
              { property: 'box-shadow', token: '--proc-modal-card-shadow' },
              { property: 'max-width', token: '--proc-modal-card-max-width', defaultValue: '64rem' },
            ],
          },
          {
            id: 'proc-modal-close',
            name: 'Close Button (Top)',
            description: 'X icon 24px, rounded-full, absolute top-6 right-6, bg-slate-100 dark:bg-white/10, border-primary/10',
            cssTargets: ['[data-bp="procedure-modal"] button[aria-label="Close modal"]'],
            tokenMappings: [
              { property: 'background', token: '--proc-modal-close-bg' },
              { property: 'color', token: '--proc-modal-close-color' },
              { property: 'border-color', token: '--proc-modal-close-border' },
              { property: 'border-radius', token: '--proc-modal-close-radius', defaultValue: '9999px' },
              { property: 'padding', token: '--proc-modal-close-padding', defaultValue: '0.5rem' },
            ],
          },
          {
            id: 'proc-modal-subcategory-badge',
            name: 'Subcategory Badge',
            description: 'text-primary/60 text-sm font-medium uppercase tracking-widest (conditional)',
            cssTargets: ['[data-bp="procedure-modal"] .tracking-widest'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-modal-subcategory' },
              { property: 'font-size', token: '--typo-proc-modal-subcat-size', defaultValue: '0.875rem' },
              { property: 'font-weight', token: '--typo-proc-modal-subcat-weight', defaultValue: '500' },
              { property: 'text-transform', token: '--typo-proc-modal-subcat-transform', defaultValue: 'uppercase' },
              { property: 'letter-spacing', token: '--typo-proc-modal-subcat-tracking', defaultValue: '0.1em' },
            ],
          },
          {
            id: 'proc-modal-title',
            name: 'Title',
            description: 'h2 font-script text-2xl sm:text-3xl font-semibold, id="procedure-modal-title", tracking-wide',
            cssTargets: ['#procedure-modal-title'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-modal-title' },
              { property: 'font-size', token: '--typo-proc-modal-title-size' },
              { property: 'font-weight', token: '--typo-proc-modal-title-weight', defaultValue: '600' },
              { property: 'line-height', token: '--typo-proc-modal-title-lh', defaultValue: '1.25' },
              { property: 'letter-spacing', token: '--typo-proc-modal-title-tracking', defaultValue: '0.025em' },
              { property: 'font-family', token: '--typo-proc-modal-title-family', defaultValue: 'heading' },
            ],
          },
          {
            id: 'proc-modal-duration-badge',
            name: 'Duration Badge',
            description: 'Clock icon + minutes, bg-primary/10, rounded-full, border-primary/20',
            cssTargets: ['[data-bp="procedure-modal"] .bg-primary\\/10.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--badge-duration-bg', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
              { property: 'color', token: '--badge-duration-text' },
              { property: 'border-color', token: '--badge-duration-border' },
              { property: 'border-radius', token: '--badge-duration-radius', defaultValue: '9999px' },
            ],
          },
          {
            id: 'proc-modal-price-badge',
            name: 'Price Badge',
            description: 'Banknote icon + PLN amount, bg-green-50, rounded-full, border-green-100',
            cssTargets: ['[data-bp="procedure-modal"] .bg-green-50.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--badge-price-bg', defaultValue: 'rgb(240 253 244)' },
              { property: 'color', token: '--badge-price-text', defaultValue: 'rgb(21 128 61)' },
              { property: 'border-color', token: '--badge-price-border' },
              { property: 'border-radius', token: '--badge-price-radius', defaultValue: '9999px' },
            ],
          },
          {
            id: 'proc-modal-divider',
            name: 'Divider',
            description: 'h-1 w-20 bg-primary/40 rounded-full mb-8',
            cssTargets: ['[data-bp="procedure-modal"] .bg-primary\\/40'],
            tokenMappings: [
              { property: 'background', token: '--proc-modal-divider-bg' },
              { property: 'height', token: '--proc-modal-divider-height', defaultValue: '0.25rem' },
              { property: 'width', token: '--proc-modal-divider-width', defaultValue: '5rem' },
              { property: 'border-radius', token: '--proc-modal-divider-radius', defaultValue: '9999px' },
            ],
          },
          {
            id: 'proc-modal-hero-image',
            name: 'Hero Image',
            description: 'aspect-video md:aspect-[21/9], rounded-3xl overflow-hidden, border-primary/10',
            cssTargets: ['[data-bp="procedure-modal"] .rounded-3xl img'],
            tokenMappings: [
              { property: 'border-radius', token: '--proc-modal-image-radius', defaultValue: '1.5rem' },
              { property: 'border-color', token: '--proc-modal-image-border' },
              { property: 'object-fit', token: '--proc-modal-image-fit', defaultValue: 'cover' },
            ],
          },
          {
            id: 'proc-modal-section-heading',
            name: 'Section Heading ("O zabiegu" / "Przebieg")',
            description: 'flex items-center gap-2 text-primary font-semibold text-lg with icon',
            cssTargets: ['[data-bp="procedure-modal"] section > .flex.items-center'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-modal-section-heading' },
              { property: 'font-size', token: '--typo-proc-modal-section-heading-size', defaultValue: '1.125rem' },
              { property: 'font-weight', token: '--typo-proc-modal-section-heading-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-proc-modal-section-heading-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-modal-about-section',
            name: 'About Description',
            description: 'prose prose-lg prose-slate dark:prose-invert, text-lg text-primary leading-relaxed',
            cssTargets: ['[data-bp="procedure-modal"] .prose'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-modal-description' },
              { property: 'font-size', token: '--typo-proc-modal-desc-size' },
              { property: 'line-height', token: '--typo-proc-modal-desc-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-proc-modal-desc-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-modal-step-card',
            name: 'Step Card',
            description: 'bg-slate-50 dark:bg-white/5 rounded-3xl p-6, border-slate-100 dark:border-white/10, flex row',
            cssTargets: ['[data-bp="procedure-modal"] .bg-slate-50.rounded-3xl'],
            tokenMappings: [
              { property: 'background', token: '--proc-step-card-bg', defaultValue: 'rgb(248 250 252)' },
              { property: 'border-color', token: '--proc-step-card-border' },
              { property: 'border-radius', token: '--proc-step-card-radius', defaultValue: '1.5rem' },
              { property: 'padding', token: '--proc-step-card-padding', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'proc-modal-step-image',
            name: 'Step Image',
            description: 'w-1/3 aspect-square rounded-2xl overflow-hidden, border-primary/10',
            cssTargets: ['[data-bp="procedure-modal"] .bg-slate-50 .rounded-2xl img'],
            tokenMappings: [
              { property: 'border-radius', token: '--proc-step-image-radius', defaultValue: '1rem' },
              { property: 'border-color', token: '--proc-step-image-border' },
            ],
          },
          {
            id: 'proc-modal-step-number',
            name: 'Step Number',
            description: 'w-8 h-8 rounded-full bg-primary/20 text-primary flex center font-bold text-sm',
            cssTargets: ['[data-bp="procedure-modal"] .bg-primary\\/20.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--proc-step-number-bg', defaultValue: 'rgba(var(--primary-rgb),0.2)' },
              { property: 'color', token: '--proc-step-number-text' },
              { property: 'font-weight', token: '--typo-proc-step-number-weight', defaultValue: '700' },
            ],
          },
          {
            id: 'proc-modal-step-title',
            name: 'Step Title',
            description: 'h4 text-xl font-semibold text-slate-900 dark:text-white',
            cssTargets: ['[data-bp="procedure-modal"] .bg-slate-50 h4'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-step-title' },
              { property: 'font-size', token: '--typo-proc-step-title-size', defaultValue: '1.25rem' },
              { property: 'font-weight', token: '--typo-proc-step-title-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-proc-step-title-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-modal-step-instructions',
            name: 'Step Instructions',
            description: 'text-slate-600 dark:text-slate-300 text-base leading-relaxed pl-12',
            cssTargets: ['[data-bp="procedure-modal"] .bg-slate-50 p'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-step-instructions' },
              { property: 'font-size', token: '--typo-proc-step-instructions-size', defaultValue: '1rem' },
              { property: 'line-height', token: '--typo-proc-step-instructions-lh', defaultValue: '1.625' },
              { property: 'font-family', token: '--typo-proc-step-instructions-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'proc-modal-requirements',
            name: 'Requirements Card',
            description: 'ClipboardList icon, bg-primary/5 dark:bg-primary/10, rounded-2xl p-6, border-primary/10',
            cssTargets: ['[data-bp="procedure-modal"] .bg-primary\\/5.rounded-2xl'],
            tokenMappings: [
              { property: 'background', token: '--proc-requirements-bg', defaultValue: 'rgba(var(--primary-rgb),0.05)' },
              { property: 'border-color', token: '--proc-requirements-border' },
              { property: 'border-radius', token: '--proc-requirements-radius', defaultValue: '1rem' },
              { property: 'padding', token: '--proc-requirements-padding', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'proc-modal-requirements-text',
            name: 'Requirements Text',
            description: 'text-slate-700 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-line',
            cssTargets: ['[data-bp="procedure-modal"] .bg-primary\\/5 p'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-requirements' },
              { property: 'font-size', token: '--typo-proc-requirements-size', defaultValue: '0.875rem' },
              { property: 'line-height', token: '--typo-proc-requirements-lh', defaultValue: '1.625' },
            ],
          },
          {
            id: 'proc-modal-staff-card',
            name: 'Assigned Staff Card',
            description: 'Users icon, rounded-2xl p-6, bg-slate-50/50 dark:bg-white/5, border-slate-100',
            cssTargets: ['[data-bp="procedure-modal"] .bg-slate-50\\/50.rounded-2xl'],
            tokenMappings: [
              { property: 'background', token: '--proc-staff-card-bg' },
              { property: 'border-color', token: '--proc-staff-card-border' },
              { property: 'border-radius', token: '--proc-staff-card-radius', defaultValue: '1rem' },
              { property: 'padding', token: '--proc-staff-card-padding', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'proc-modal-staff-avatar',
            name: 'Staff Avatar',
            description: 'w-12 h-12 rounded-full, border-primary/20, grayscale→color on hover',
            cssTargets: ['[data-bp="procedure-modal"] .w-12.h-12.rounded-full img'],
            tokenMappings: [
              { property: 'border-color', token: '--proc-staff-avatar-border' },
              { property: 'filter', token: '--proc-staff-avatar-filter', defaultValue: 'grayscale(100%)' },
            ],
          },
          {
            id: 'proc-modal-staff-name',
            name: 'Staff Name',
            description: 'text-sm font-semibold text-slate-900 dark:text-white',
            cssTargets: ['[data-bp="procedure-modal"] .w-12 + div p:first-child'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-staff-name' },
              { property: 'font-size', token: '--typo-proc-staff-name-size', defaultValue: '0.875rem' },
              { property: 'font-weight', token: '--typo-proc-staff-name-weight', defaultValue: '600' },
            ],
          },
          {
            id: 'proc-modal-staff-title',
            name: 'Staff Title',
            description: 'text-xs text-slate-500 dark:text-slate-400',
            cssTargets: ['[data-bp="procedure-modal"] .w-12 + div p:last-child'],
            tokenMappings: [
              { property: 'color', token: '--text-proc-staff-title' },
              { property: 'font-size', token: '--typo-proc-staff-title-size', defaultValue: '0.75rem' },
            ],
          },
          {
            id: 'proc-modal-footer',
            name: 'Modal Footer',
            description: 'mt-12 pt-8 border-t border-slate-100 dark:border-white/10 flex justify-end',
            cssTargets: ['[data-bp="procedure-modal"] .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--proc-modal-footer-border' },
              { property: 'padding-top', token: '--proc-modal-footer-pt', defaultValue: '2rem' },
            ],
          },
          {
            id: 'proc-modal-close-bottom',
            name: 'Close Button (Bottom)',
            description: 'px-8 py-3 bg-primary/80 text-white rounded-full shadow-lg hover:shadow-primary/20',
            cssTargets: ['[data-bp="procedure-modal"] .border-t button'],
            tokenMappings: [
              { property: 'background', token: '--btn-proc-modal-close-bg' },
              { property: 'color', token: '--btn-proc-modal-close-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-proc-modal-close-radius', defaultValue: '9999px' },
              { property: 'box-shadow', token: '--btn-proc-modal-close-shadow' },
              { property: 'padding', token: '--btn-proc-modal-close-padding', defaultValue: '0.75rem 2rem' },
              { property: 'font-weight', token: '--typo-proc-modal-close-weight', defaultValue: '400' },
              { property: 'font-family', token: '--typo-proc-modal-close-family', defaultValue: 'body' },
            ],
            editableText: { key: 'proc-modal-close-button', defaultValue: 'Zamknij', multiline: false },
          },
        ],
      },
      // ── 2a. Pricing Intro Header ────────────────────────────────────────────
      {
        id: 'pricing-intro',
        name: 'Pricing Intro',
        dataBp: 'pricing-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel for pricing section',
        objects: [
          {
            id: 'pricing-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="price-list"',
            cssTargets: ['[data-bp="pricing-intro"] .section-intro-bg', '[data-bp="pricing-intro"] img'],
            tokenMappings: [
              { property: 'opacity', token: '--pricing-intro-bg-opacity', defaultValue: '0.95' },
              { property: 'border-radius', token: '--pricing-intro-bg-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'pricing-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur from-primary/20 to-accent/20',
            cssTargets: ['[data-bp="pricing-intro"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-glow-bg' },
              { property: 'filter', token: '--pricing-intro-glow-blur', defaultValue: 'blur(16px)' },
              { property: 'opacity', token: '--pricing-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'pricing-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['[data-bp="pricing-intro"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-border-gradient' },
              { property: 'opacity', token: '--pricing-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'pricing-intro-panel',
            name: 'Main Panel',
            description: 'Layer 3: bg-gradient-medical shadow-xl with border-primary/10',
            cssTargets: ['[data-bp="pricing-intro"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-panel-bg' },
              { property: 'box-shadow', token: '--pricing-intro-panel-shadow' },
              { property: 'border-color', token: '--pricing-intro-panel-border' },
              { property: 'border-radius', token: '--pricing-intro-panel-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'pricing-intro-glass',
            name: 'Interior Glass Panel',
            description: 'Layer 4: backdrop-blur-xl, bg-white/40, rounded-[1rem]',
            cssTargets: ['[data-bp="pricing-intro"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-glass-bg' },
              { property: 'backdrop-filter', token: '--pricing-intro-glass-blur', defaultValue: 'blur(24px)' },
              { property: 'box-shadow', token: '--pricing-intro-glass-shadow' },
              { property: 'border-color', token: '--pricing-intro-glass-border' },
              { property: 'border-radius', token: '--pricing-intro-glass-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'pricing-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px] w-20',
            cssTargets: ['[data-bp="pricing-intro"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-line-gradient' },
            ],
          },
          {
            id: 'pricing-intro-title',
            name: 'Title',
            description: 'h1 font-script text-gradient, pricing title + highlight',
            cssTargets: ['[data-bp="pricing-intro"] h1', '[data-bp="pricing-intro"] .text-gradient'],
            tokenMappings: [
              { property: 'color', token: '--text-pricing-intro-title' },
              { property: 'font-size', token: '--typo-pricing-intro-title-size' },
              { property: 'font-weight', token: '--typo-pricing-intro-title-weight', defaultValue: '600' },
              { property: 'font-family', token: '--typo-pricing-intro-title-family', defaultValue: 'heading' },
              { property: 'background-image', token: '--pricing-intro-title-gradient' },
            ],
          },
          {
            id: 'pricing-intro-subtitle',
            name: 'Subtitle',
            description: 'Pricing description paragraph, text-slate-800 dark:text-slate-200',
            cssTargets: ['[data-bp="pricing-intro"] .backdrop-blur-xl p'],
            tokenMappings: [
              { property: 'color', token: '--text-pricing-intro-subtitle' },
              { property: 'font-size', token: '--typo-pricing-intro-subtitle-size' },
              { property: 'font-weight', token: '--typo-pricing-intro-subtitle-weight', defaultValue: '500' },
              { property: 'font-family', token: '--typo-pricing-intro-subtitle-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'pricing-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient h-[2px] w-20',
            cssTargets: ['[data-bp="pricing-intro"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'pricing-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel',
            cssTargets: ['[data-bp="pricing-intro"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--pricing-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 2b. Price List ──────────────────────────────────────────────────────
      {
        id: 'pricing-list',
        name: 'Price List',
        dataBp: 'pricing-list',
        description: 'Price categories from API with items (name, dotted separator, price)',
        objects: [
          {
            id: 'pricing-list-container',
            name: 'Price List Container',
            description: 'space-y-12 wrapper for all price categories',
            cssTargets: ['[data-bp="pricing-list"]'],
            tokenMappings: [
              { property: 'gap', token: '--pricing-list-gap', defaultValue: '3rem' },
            ],
          },
          {
            id: 'pricing-category-header',
            name: 'Category Header',
            description: 'h3 text-2xl font-normal text-primary, border-b border-primary/10 pb-2 mb-6',
            cssTargets: ['[data-bp="pricing-list"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-pricing-cat-header' },
              { property: 'font-size', token: '--typo-pricing-cat-header-size', defaultValue: '1.5rem' },
              { property: 'font-weight', token: '--typo-pricing-cat-header-weight', defaultValue: '400' },
              { property: 'border-color', token: '--pricing-cat-header-border' },
              { property: 'font-family', token: '--typo-pricing-cat-header-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'pricing-item-row',
            name: 'Price Item Row',
            description: 'flex justify-between items-center group, hover transition',
            cssTargets: ['[data-bp="pricing-list"] .space-y-4 .flex'],
            tokenMappings: [
              { property: 'padding', token: '--pricing-item-padding' },
            ],
          },
          {
            id: 'pricing-item-name',
            name: 'Item Name',
            description: 'text-[#5a4565], hover→text-primary transition',
            cssTargets: ['[data-bp="pricing-list"] .space-y-4 .flex span:first-child'],
            tokenMappings: [
              { property: 'color', token: '--text-pricing-item-name', defaultValue: '#5a4565' },
              { property: 'font-size', token: '--typo-pricing-item-name-size' },
              { property: 'font-family', token: '--typo-pricing-item-name-family', defaultValue: 'body' },
            ],
          },
          {
            id: 'pricing-item-separator',
            name: 'Dotted Separator',
            description: 'flex-grow mx-4 border-b border-dotted border-primary/10',
            cssTargets: ['[data-bp="pricing-list"] .border-dotted'],
            tokenMappings: [
              { property: 'border-color', token: '--pricing-separator-color', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
            ],
          },
          {
            id: 'pricing-item-price',
            name: 'Price',
            description: 'font-normal text-primary',
            cssTargets: ['[data-bp="pricing-list"] .space-y-4 .flex span:last-child'],
            tokenMappings: [
              { property: 'color', token: '--text-pricing-item-price' },
              { property: 'font-weight', token: '--typo-pricing-item-price-weight', defaultValue: '400' },
              { property: 'font-family', token: '--typo-pricing-item-price-family', defaultValue: 'body' },
            ],
          },
        ],
      },
      // ── 2c. Download CTA ────────────────────────────────────────────────────
      {
        id: 'pricing-cta',
        name: 'Download CTA',
        dataBp: 'pricing-cta',
        description: 'Download button: bg-primary, rounded-full, shadow-lg, hover scale 1.05',
        objects: [
          {
            id: 'pricing-cta-container',
            name: 'CTA Container',
            description: 'mt-16 text-center wrapper',
            cssTargets: ['[data-bp="pricing-cta"]'],
            tokenMappings: [
              { property: 'margin-top', token: '--pricing-cta-mt', defaultValue: '4rem' },
            ],
          },
          {
            id: 'pricing-download-button',
            name: 'Download Button',
            description: 'bg-primary text-primary-foreground px-10 py-4, rounded-full, shadow-lg shadow-primary/20, hover scale 1.05',
            cssTargets: ['[data-bp="pricing-cta"] button'],
            tokenMappings: [
              { property: 'background', token: '--btn-pricing-download-bg' },
              { property: 'color', token: '--btn-pricing-download-text' },
              { property: 'border-radius', token: '--btn-pricing-download-radius', defaultValue: '9999px' },
              { property: 'box-shadow', token: '--btn-pricing-download-shadow' },
              { property: 'padding', token: '--btn-pricing-download-padding', defaultValue: '1rem 2.5rem' },
              { property: 'font-weight', token: '--typo-pricing-download-weight', defaultValue: '400' },
              { property: 'font-family', token: '--typo-pricing-download-family', defaultValue: 'body' },
            ],
            editableText: { key: 'pricing-download-button', defaultValue: 'Pobierz cennik', multiline: false },
          },
        ],
      },
      // ── 3. Partners Section (shell) ─────────────────────────────────────────
      {
        id: 'procedures-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'proc-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'proc-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 4. Footer (shell) ───────────────────────────────────────────────────
      {
        id: 'procedures-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component: 4-column grid, bottom bar',
        objects: [
          {
            id: 'proc-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'proc-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'for-patients',
    name: 'For Patients',
    route: '/dla-pacjentow',
    icon: 'Heart',
    description: 'Patient information and resources',
    sections: [
      {
        id: 'patient-info',
        name: 'Information Cards',
        dataBp: 'info-cards',
        description: 'Patient information cards',
        objects: [
          {
            id: 'info-card',
            name: 'Info Card',
            description: 'Patient information card',
            cssTargets: ['[data-bp="info-cards"] .info-card'],
            tokenMappings: [
              { property: 'background', token: '--card-bg-soft' },
              { property: 'border-color', token: '--card-border-soft' },
            ],
          },
        ],
      },
      {
        id: 'patient-faq',
        name: 'FAQ Section',
        dataBp: 'faq',
        description: 'Frequently asked questions',
        objects: [
          {
            id: 'faq-item',
            name: 'FAQ Item',
            description: 'FAQ accordion item',
            cssTargets: ['[data-bp="faq"] .faq-item'],
            tokenMappings: [
              { property: 'background', token: '--accordion-bg' },
              { property: 'border-color', token: '--accordion-border' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'price-list',
    name: 'Price List',
    route: '/cennik',
    icon: 'Receipt',
    description: 'Price list intro header, API-driven category list, download button, partners, footer',
    sections: [
      // ── 1. Page Wrapper ─────────────────────────────────────────────────────
      {
        id: 'pricelist-wrapper',
        name: 'Page Wrapper',
        dataBp: 'pricelist-wrapper',
        description: 'pt-32 pb-24 bg-transparent min-h-screen container from PriceList.tsx',
        objects: [
          {
            id: 'pricelist-container',
            name: 'Page Container',
            description: 'Outer wrapper div',
            cssTargets: ['.pt-32.pb-24.min-h-screen'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-container-bg', defaultValue: 'transparent' },
            ],
          },
        ],
      },
      // ── 2. Intro Header Section ─────────────────────────────────────────────
      {
        id: 'pricelist-intro',
        name: 'Intro Header',
        dataBp: 'pricelist-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel, centered, max-w-[1200px]',
        objects: [
          {
            id: 'pricelist-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="price-list"',
            cssTargets: ['#cennik .section-intro-bg', '#cennik > div > section img'],
            tokenMappings: [
              { property: 'opacity', token: '--pricelist-intro-bg-opacity', defaultValue: '0.95' },
            ],
          },
          {
            id: 'pricelist-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: from-primary/20 to-accent/20, blur-lg, opacity 75→100 on hover',
            cssTargets: ['#cennik .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-intro-glow-bg' },
              { property: 'opacity', token: '--pricelist-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'pricelist-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent, opacity-30→60 on hover',
            cssTargets: ['#cennik .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-intro-border-gradient' },
              { property: 'opacity', token: '--pricelist-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'pricelist-intro-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: bg-gradient-medical rounded-[1.25rem] + backdrop-blur-xl border-white/40 bg-white/40',
            cssTargets: ['#cennik .bg-gradient-medical', '#cennik .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-intro-panel-bg' },
              { property: 'backdrop-filter', token: '--pricelist-intro-panel-blur' },
              { property: 'box-shadow', token: '--pricelist-intro-panel-shadow' },
            ],
          },
          {
            id: 'pricelist-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px] w-20, expands from 0→80px',
            cssTargets: ['#cennik .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-intro-line-gradient' },
            ],
          },
          {
            id: 'pricelist-intro-title',
            name: 'Title',
            description: 'h1 font-script text-2xl sm:text-3xl md:text-4xl, text-gradient, pricing.title + pricing.titleHighlight',
            cssTargets: ['#cennik h1'],
            tokenMappings: [
              { property: 'color', token: '--text-pricelist-intro-title' },
              { property: 'font-size', token: '--typo-pricelist-intro-title-size' },
              { property: 'background-image', token: '--pricelist-intro-title-gradient' },
            ],
          },
          {
            id: 'pricelist-intro-subtitle',
            name: 'Subtitle',
            description: 'text-slate-800 dark:text-slate-200, font-medium',
            cssTargets: ['#cennik .backdrop-blur-xl p'],
            tokenMappings: [
              { property: 'color', token: '--text-pricelist-intro-subtitle' },
              { property: 'font-size', token: '--typo-pricelist-intro-subtitle-size' },
            ],
          },
          {
            id: 'pricelist-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['#cennik .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'pricelist-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Diagonal sweep overlay, rgba(255,255,255,0.15), animates x from -100% to 200%',
            cssTargets: ['#cennik .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--pricelist-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 3. Price Categories List ────────────────────────────────────────────
      {
        id: 'pricelist-categories',
        name: 'Price Categories',
        dataBp: 'pricelist-categories',
        description: 'API-driven categories with price item rows (space-y-12)',
        objects: [
          {
            id: 'pricelist-loading-spinner',
            name: 'Loading Spinner',
            description: 'w-8 h-8, border-2 border-primary border-t-transparent, animate-spin (conditional)',
            cssTargets: ['#cennik .animate-spin'],
            tokenMappings: [
              { property: 'border-color', token: '--pricelist-spinner-color' },
            ],
          },
          {
            id: 'pricelist-error-message',
            name: 'Error Message',
            description: 'text-red-500, centered (conditional)',
            cssTargets: ['#cennik .text-red-500'],
            tokenMappings: [
              { property: 'color', token: '--pricelist-error-text', defaultValue: 'rgb(239 68 68)' },
            ],
          },
          {
            id: 'pricelist-category-title',
            name: 'Category Title',
            description: 'h3 text-2xl font-normal text-primary, border-b border-primary/10 pb-2',
            cssTargets: ['#cennik .space-y-12 h3'],
            tokenMappings: [
              { property: 'color', token: '--text-pricelist-cat-title' },
              { property: 'font-size', token: '--typo-pricelist-cat-title-size', defaultValue: '1.5rem' },
              { property: 'border-color', token: '--pricelist-cat-title-border' },
            ],
          },
          {
            id: 'pricelist-item-name',
            name: 'Item Name',
            description: 'text-[#5a4565], hover→text-primary transition',
            cssTargets: ['#cennik .space-y-4 .flex span:first-child'],
            tokenMappings: [
              { property: 'color', token: '--text-pricelist-item-name', defaultValue: '#5a4565' },
            ],
          },
          {
            id: 'pricelist-item-separator',
            name: 'Dotted Separator',
            description: 'flex-grow mx-4 border-b border-dotted border-primary/10',
            cssTargets: ['#cennik .border-dotted'],
            tokenMappings: [
              { property: 'border-color', token: '--pricelist-separator-color', defaultValue: 'rgba(var(--primary-rgb),0.1)' },
            ],
          },
          {
            id: 'pricelist-item-price',
            name: 'Item Price',
            description: 'font-normal text-primary',
            cssTargets: ['#cennik .space-y-4 .flex span:last-child'],
            tokenMappings: [
              { property: 'color', token: '--text-pricelist-item-price' },
            ],
          },
        ],
      },
      // ── 4. Download Button ──────────────────────────────────────────────────
      {
        id: 'pricelist-download',
        name: 'Download Button',
        dataBp: 'pricelist-download',
        description: 'bg-primary text-primary-foreground, rounded-full, shadow-lg, hover scale 1.05',
        objects: [
          {
            id: 'pricelist-download-button',
            name: 'Download Button',
            description: 'bg-primary text-primary-foreground, px-10 py-4, rounded-full, shadow-lg shadow-primary/20, hover→shadow-primary/40 + scale-105',
            cssTargets: ['#cennik .bg-primary.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--btn-pricelist-download-bg' },
              { property: 'color', token: '--btn-pricelist-download-text' },
              { property: 'border-radius', token: '--btn-pricelist-download-radius', defaultValue: '9999px' },
              { property: 'box-shadow', token: '--btn-pricelist-download-shadow' },
            ],
          },
        ],
      },
      // ── 5. Partners Section (shell) ─────────────────────────────────────────
      {
        id: 'pricelist-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'pricelist-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'pricelist-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 6. Footer (shell) ───────────────────────────────────────────────────
      {
        id: 'pricelist-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component: 4-column grid, bottom bar',
        objects: [
          {
            id: 'pricelist-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'pricelist-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'news',
    name: 'News',
    route: '/aktualnosci',
    icon: 'Newspaper',
    description: 'News intro header, article grid, news modal, pagination, partners, footer',
    sections: [
      // ── 1. Intro Header Section ─────────────────────────────────────────────
      {
        id: 'news-intro',
        name: 'Intro Header',
        dataBp: 'news-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel with title and subtitle',
        objects: [
          {
            id: 'news-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="news"',
            cssTargets: ['[data-bp="news-intro"] .section-intro-bg', '[data-bp="news-intro"] img'],
            tokenMappings: [
              { property: 'opacity', token: '--news-intro-bg-opacity', defaultValue: '0.95' },
              { property: 'border-radius', token: '--news-intro-bg-radius', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'news-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: from-primary/20 to-accent/20, blur-lg',
            cssTargets: ['[data-bp="news-intro"] .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--news-intro-glow-bg' },
              { property: 'opacity', token: '--news-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'news-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent, opacity-30',
            cssTargets: ['[data-bp="news-intro"] .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--news-intro-border-gradient' },
              { property: 'opacity', token: '--news-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'news-intro-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: bg-gradient-medical + backdrop-blur-xl interior',
            cssTargets: ['[data-bp="news-intro"] .bg-gradient-medical', '[data-bp="news-intro"] .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--news-intro-panel-bg' },
              { property: 'backdrop-filter', token: '--news-intro-panel-blur' },
              { property: 'box-shadow', token: '--news-intro-panel-shadow' },
            ],
          },
          {
            id: 'news-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px]',
            cssTargets: ['[data-bp="news-intro"] .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--news-intro-line-gradient' },
            ],
          },
          {
            id: 'news-intro-title',
            name: 'Title',
            description: 'h1 font-black, text-gradient, rendered via dangerouslySetInnerHTML',
            cssTargets: ['[data-bp="news-intro"] h1'],
            tokenMappings: [
              { property: 'color', token: '--text-news-intro-title' },
              { property: 'font-size', token: '--typo-news-intro-title-size' },
              { property: 'background-image', token: '--news-intro-title-gradient' },
            ],
          },
          {
            id: 'news-intro-subtitle',
            name: 'Subtitle',
            description: 'text-slate-800 dark:text-slate-200, font-medium',
            cssTargets: ['[data-bp="news-intro"] .backdrop-blur-xl p'],
            tokenMappings: [
              { property: 'color', token: '--text-news-intro-subtitle' },
              { property: 'font-size', token: '--typo-news-intro-subtitle-size' },
            ],
          },
          {
            id: 'news-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['[data-bp="news-intro"] .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--news-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'news-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel',
            cssTargets: ['[data-bp="news-intro"] .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--news-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 2. News Grid ────────────────────────────────────────────────────────
      {
        id: 'news-grid',
        name: 'News Grid',
        dataBp: 'news-grid',
        description: 'grid-cols-3 on lg:, AnimatePresence staggered article cards',
        objects: [
          {
            id: 'news-article-card',
            name: 'Article Card',
            description: 'rounded-[2rem], bg-white dark:bg-slate-900, border-slate-100, cursor-pointer, hover shadow-primary/20',
            cssTargets: ['[data-bp="news-grid"] article'],
            tokenMappings: [
              { property: 'background', token: '--news-card-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--news-card-border' },
              { property: 'border-radius', token: '--news-card-radius', defaultValue: '2rem' },
              { property: 'box-shadow', token: '--news-card-shadow' },
            ],
          },
          {
            id: 'news-card-image',
            name: 'Article Image',
            description: 'aspect-[4/3], object-cover, scale 1.1 on hover',
            cssTargets: ['[data-bp="news-grid"] article .aspect-\\[4\\/3\\] img'],
            tokenMappings: [
              { property: 'border-radius', token: '--news-card-image-radius' },
            ],
          },
          {
            id: 'news-card-gradient-overlay',
            name: 'Image Gradient Overlay',
            description: 'from-black/60 to-transparent, opacity-60',
            cssTargets: ['[data-bp="news-grid"] article .bg-gradient-to-t'],
            tokenMappings: [
              { property: 'background', token: '--news-card-overlay-gradient' },
            ],
          },
          {
            id: 'news-card-date-badge',
            name: 'Date Badge',
            description: 'bg-white/95 backdrop-blur-md, rounded-full, Calendar icon + date text',
            cssTargets: ['[data-bp="news-grid"] article .rounded-full.backdrop-blur-md'],
            tokenMappings: [
              { property: 'background', token: '--news-date-badge-bg', defaultValue: 'rgba(255,255,255,0.95)' },
              { property: 'color', token: '--news-date-badge-text' },
              { property: 'border-color', token: '--news-date-badge-border' },
            ],
          },
          {
            id: 'news-card-title',
            name: 'Article Title',
            description: 'h3 text-xl, line-clamp-2, hover→text-primary',
            cssTargets: ['[data-bp="news-grid"] article h3'],
            tokenMappings: [
              { property: 'color', token: '--text-news-card-title' },
              { property: 'font-size', token: '--typo-news-card-title-size', defaultValue: '1.25rem' },
            ],
          },
          {
            id: 'news-card-excerpt',
            name: 'Excerpt',
            description: 'text-slate-600, line-clamp-3',
            cssTargets: ['[data-bp="news-grid"] article p'],
            tokenMappings: [
              { property: 'color', token: '--text-news-card-excerpt' },
              { property: 'font-size', token: '--typo-news-card-excerpt-size' },
            ],
          },
          {
            id: 'news-card-read-more',
            name: 'Read More Button',
            description: 'ArrowRight icon, text-primary, uppercase tracking-wider, gap widens on hover',
            cssTargets: ['[data-bp="news-grid"] article button'],
            tokenMappings: [
              { property: 'color', token: '--text-news-read-more' },
              { property: 'letter-spacing', token: '--typo-news-read-more-tracking' },
            ],
          },
        ],
      },
      // ── 3. News Modal ───────────────────────────────────────────────────────
      {
        id: 'news-modal',
        name: 'News Modal',
        dataBp: 'news-modal',
        description: 'fixed inset-0 z-[100], bg-black/60 backdrop-blur-sm, scale-in animation',
        objects: [
          {
            id: 'news-modal-backdrop',
            name: 'Backdrop',
            description: 'bg-black/60 backdrop-blur-sm (no click-to-close on backdrop)',
            cssTargets: ['.fixed.inset-0.z-\\[100\\]'],
            tokenMappings: [
              { property: 'background', token: '--news-modal-backdrop-bg', defaultValue: 'rgba(0,0,0,0.6)' },
              { property: 'backdrop-filter', token: '--news-modal-backdrop-blur', defaultValue: 'blur(4px)' },
            ],
          },
          {
            id: 'news-modal-card',
            name: 'Modal Card',
            description: 'max-w-4xl, rounded-[2.5rem], bg-background, scale-in animation',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] > div'],
            tokenMappings: [
              { property: 'background', token: '--news-modal-card-bg' },
              { property: 'border-radius', token: '--news-modal-card-radius', defaultValue: '2.5rem' },
              { property: 'box-shadow', token: '--news-modal-card-shadow' },
            ],
          },
          {
            id: 'news-modal-close-top',
            name: 'Close Button (Top)',
            description: 'X icon, rounded-full, bg-white/10 backdrop-blur-md',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] button:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--news-modal-close-bg' },
              { property: 'color', token: '--news-modal-close-color' },
              { property: 'border-color', token: '--news-modal-close-border' },
            ],
          },
          {
            id: 'news-modal-hero-image',
            name: 'Hero Image',
            description: 'h-64 sm:h-80 md:h-96, rounded-t-[2.5rem], gradient overlay',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] .rounded-t-\\[2\\.5rem\\] img'],
            tokenMappings: [
              { property: 'border-radius', token: '--news-modal-image-radius' },
            ],
          },
          {
            id: 'news-modal-date',
            name: 'Date Badge',
            description: 'Calendar icon, text-primary, uppercase tracking-widest',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] .tracking-widest'],
            tokenMappings: [
              { property: 'color', token: '--text-news-modal-date' },
            ],
          },
          {
            id: 'news-modal-title',
            name: 'Title',
            description: 'h2 font-script text-3xl',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] h2'],
            tokenMappings: [
              { property: 'color', token: '--text-news-modal-title' },
              { property: 'font-size', token: '--typo-news-modal-title-size', defaultValue: '1.875rem' },
            ],
          },
          {
            id: 'news-modal-excerpt',
            name: 'Excerpt',
            description: 'text-lg text-[#5a4565]',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] .prose > p'],
            tokenMappings: [
              { property: 'color', token: '--text-news-modal-excerpt', defaultValue: '#5a4565' },
              { property: 'font-size', token: '--typo-news-modal-excerpt-size', defaultValue: '1.125rem' },
            ],
          },
          {
            id: 'news-modal-extended-content',
            name: 'Extended Content',
            description: 'border-t border-primary/10, text-slate-600',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--news-modal-content-border' },
              { property: 'color', token: '--text-news-modal-content' },
            ],
          },
          {
            id: 'news-modal-close-bottom',
            name: 'Close Button (Bottom)',
            description: 'bg-primary, rounded-full, shadow-lg shadow-primary/20',
            cssTargets: ['.fixed.inset-0.z-\\[100\\] .bg-primary.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--btn-news-modal-close-bg' },
              { property: 'color', token: '--btn-news-modal-close-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-news-modal-close-radius', defaultValue: '9999px' },
              { property: 'box-shadow', token: '--btn-news-modal-close-shadow' },
            ],
          },
        ],
      },
      // ── 4. Pagination ───────────────────────────────────────────────────────
      {
        id: 'news-pagination',
        name: 'Pagination',
        dataBp: 'news-pagination',
        description: 'Page number buttons, ellipsis, last page button',
        objects: [
          {
            id: 'news-page-button-active',
            name: 'Active Page Button',
            description: 'w-12 h-12 rounded-full, bg-[#7a598a] text-white, shadow-[#7a598a]/30, scale-110',
            cssTargets: ['[data-bp="news-pagination"] .bg-\\[\\#7a598a\\]'],
            tokenMappings: [
              { property: 'background', token: '--news-page-btn-active-bg', defaultValue: '#7a598a' },
              { property: 'color', token: '--news-page-btn-active-text', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--news-page-btn-active-shadow' },
            ],
          },
          {
            id: 'news-page-button-inactive',
            name: 'Inactive Page Button',
            description: 'w-12 h-12 rounded-full, bg-white dark:bg-slate-800, text-slate-500',
            cssTargets: ['[data-bp="news-pagination"] button:not(.bg-\\[\\#7a598a\\])'],
            tokenMappings: [
              { property: 'background', token: '--news-page-btn-inactive-bg', defaultValue: '#fff' },
              { property: 'color', token: '--news-page-btn-inactive-text' },
            ],
          },
          {
            id: 'news-page-ellipsis',
            name: 'Ellipsis',
            description: 'text-slate-400 (conditional, if >5 pages)',
            cssTargets: ['[data-bp="news-pagination"] span'],
            tokenMappings: [
              { property: 'color', token: '--news-page-ellipsis-color', defaultValue: 'rgb(148 163 184)' },
            ],
          },
        ],
      },
      // ── 5. Partners Section (shell) ─────────────────────────────────────────
      {
        id: 'news-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'news-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'news-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 6. Footer (shell) ───────────────────────────────────────────────────
      {
        id: 'news-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component: 4-column grid, bottom bar',
        objects: [
          {
            id: 'news-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'news-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'gallery',
    name: 'Gallery',
    route: '/galeria',
    icon: 'Image',
    description: 'Gallery intro with blobs, dynamic photo sections with SilkReveal effects, lightbox modal, partners, footer',
    sections: [
      // ── 1. Intro Header Section ─────────────────────────────────────────────
      {
        id: 'gallery-intro',
        name: 'Intro Header',
        dataBp: 'gallery-intro',
        description: 'SectionIntroBackground + BackgroundDecoration (3 blobs + 3 radial overlays) + right-aligned 4-layer glass panel',
        objects: [
          {
            id: 'gallery-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="gallery"',
            cssTargets: ['#galeria .section-intro-bg', '#galeria > div > section img'],
            tokenMappings: [
              { property: 'opacity', token: '--gallery-intro-bg-opacity', defaultValue: '0.95' },
            ],
          },
          {
            id: 'gallery-intro-blob-primary',
            name: 'Primary Blob',
            description: 'BackgroundDecoration: absolute, blur(60px), primary color, animated pulse',
            cssTargets: ['#galeria .pointer-events-none > div:nth-child(1)'],
            tokenMappings: [
              { property: 'background', token: '--gallery-blob-primary-bg' },
              { property: 'filter', token: '--gallery-blob-primary-blur', defaultValue: 'blur(60px)' },
            ],
          },
          {
            id: 'gallery-intro-blob-secondary',
            name: 'Secondary Blob',
            description: 'BackgroundDecoration: absolute, blur(60px), accent color, animated pulse with delay',
            cssTargets: ['#galeria .pointer-events-none > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--gallery-blob-secondary-bg' },
              { property: 'filter', token: '--gallery-blob-secondary-blur', defaultValue: 'blur(60px)' },
            ],
          },
          {
            id: 'gallery-intro-blob-warm',
            name: 'Warm Accent Blob',
            description: 'BackgroundDecoration: absolute, blur(80px), warm color',
            cssTargets: ['#galeria .pointer-events-none > div:nth-child(3)'],
            tokenMappings: [
              { property: 'background', token: '--gallery-blob-warm-bg' },
              { property: 'filter', token: '--gallery-blob-warm-blur', defaultValue: 'blur(80px)' },
            ],
          },
          {
            id: 'gallery-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur',
            cssTargets: ['#galeria .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--gallery-intro-glow-bg' },
              { property: 'opacity', token: '--gallery-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'gallery-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['#galeria .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--gallery-intro-border-gradient' },
              { property: 'opacity', token: '--gallery-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'gallery-intro-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: bg-gradient-medical + backdrop-blur-xl, w-[32.5%] right-aligned',
            cssTargets: ['#galeria .bg-gradient-medical', '#galeria .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--gallery-intro-panel-bg' },
              { property: 'backdrop-filter', token: '--gallery-intro-panel-blur' },
              { property: 'box-shadow', token: '--gallery-intro-panel-shadow' },
            ],
          },
          {
            id: 'gallery-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px]',
            cssTargets: ['#galeria .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--gallery-intro-line-gradient' },
            ],
          },
          {
            id: 'gallery-intro-title',
            name: 'Title',
            description: 'h2 font-script, text-gradient, gallery title + highlight on two lines',
            cssTargets: ['#galeria h2'],
            tokenMappings: [
              { property: 'color', token: '--text-gallery-intro-title' },
              { property: 'font-size', token: '--typo-gallery-intro-title-size' },
              { property: 'background-image', token: '--gallery-intro-title-gradient' },
            ],
          },
          {
            id: 'gallery-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['#galeria .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--gallery-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'gallery-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel',
            cssTargets: ['#galeria .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--gallery-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 2. Gallery Sections (Dynamic) ───────────────────────────────────────
      {
        id: 'gallery-sections',
        name: 'Gallery Sections',
        dataBp: 'gallery-sections',
        description: 'Dynamic GallerySectionBlock ×N, each with header, photo grid (SilkReveal), expand/collapse button',
        objects: [
          {
            id: 'gallery-section-decorative-line',
            name: 'Section Decorative Line',
            description: 'Animated gradient h-[2px] w-16 above section title',
            cssTargets: ['[data-bp="gallery-sections"] .h-\\[2px\\]'],
            tokenMappings: [
              { property: 'background', token: '--gallery-section-line-gradient' },
            ],
          },
          {
            id: 'gallery-section-title',
            name: 'Section Title',
            description: 'h3 font-script text-2xl sm:text-3xl, text-gradient',
            cssTargets: ['[data-bp="gallery-sections"] h3'],
            tokenMappings: [
              { property: 'color', token: '--text-gallery-section-title' },
              { property: 'font-size', token: '--typo-gallery-section-title-size' },
              { property: 'background-image', token: '--gallery-section-title-gradient' },
            ],
          },
          {
            id: 'gallery-section-description',
            name: 'Section Description',
            description: 'Optional text-muted-foreground paragraph',
            cssTargets: ['[data-bp="gallery-sections"] .text-muted-foreground'],
            tokenMappings: [
              { property: 'color', token: '--text-gallery-section-desc' },
            ],
          },
          {
            id: 'gallery-photo-card',
            name: 'Photo Card (SilkReveal)',
            description: 'photo-fx-silk, rounded-3xl, scroll-triggered silk curtain reveal with clip-path circle',
            cssTargets: ['.photo-fx-silk'],
            tokenMappings: [
              { property: 'border-radius', token: '--gallery-photo-radius', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'gallery-photo-blurred-teaser',
            name: 'Blurred Teaser Image',
            description: 'blur-xl opacity-40, behind silk curtain',
            cssTargets: ['.photo-fx-silk > img[aria-hidden]'],
            tokenMappings: [
              { property: 'filter', token: '--gallery-teaser-blur', defaultValue: 'blur(24px)' },
              { property: 'opacity', token: '--gallery-teaser-opacity', defaultValue: '0.4' },
            ],
          },
          {
            id: 'gallery-photo-main-image',
            name: 'Main Image',
            description: 'object-cover, scale 1.1 on hover, inside clip-path reveal',
            cssTargets: ['.photo-fx-silk img:not([aria-hidden])'],
            tokenMappings: [
              { property: 'border-radius', token: '--gallery-image-radius' },
            ],
          },
          {
            id: 'gallery-photo-prismatic-overlay',
            name: 'Prismatic Rose-Gold Overlay',
            description: 'Gradient overlay on hover (roseGold/teal/gold)',
            cssTargets: ['.photo-fx-silk .group-hover\\:opacity-100:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--gallery-prismatic-gradient' },
            ],
          },
          {
            id: 'gallery-photo-ring-border',
            name: 'Elegant Ring Border',
            description: 'Animated scale + opacity ring, 2px solid primary/30',
            cssTargets: ['.photo-fx-silk .rounded-3xl[style*="border"]'],
            tokenMappings: [
              { property: 'border-color', token: '--gallery-ring-border-color' },
            ],
          },
          {
            id: 'gallery-photo-glow',
            name: 'Glowing Border',
            description: 'Multi-layer boxShadow (roseGold + primary), enhanced on hover',
            cssTargets: ['.photo-fx-silk .rounded-3xl[style*="boxShadow"]'],
            tokenMappings: [
              { property: 'box-shadow', token: '--gallery-photo-glow-shadow' },
            ],
          },
          {
            id: 'gallery-photo-shimmer',
            name: 'Shimmer Sweep',
            description: 'photo-fx-shimmer-sweep CSS animation on hover',
            cssTargets: ['.photo-fx-shimmer-sweep'],
            tokenMappings: [
              { property: 'background', token: '--gallery-shimmer-gradient' },
            ],
          },
          {
            id: 'gallery-expand-button',
            name: 'Expand/Collapse Button',
            description: 'rounded-full, backdrop-blur-sm, ChevronDown rotates 180° (conditional if >8 photos)',
            cssTargets: ['[data-bp="gallery-sections"] .rounded-full.backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--gallery-expand-btn-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'color', token: '--gallery-expand-btn-text' },
              { property: 'border-color', token: '--gallery-expand-btn-border' },
            ],
          },
        ],
      },
      // ── 3. Gallery Lightbox Modal (Portal) ──────────────────────────────────
      {
        id: 'gallery-lightbox',
        name: 'Gallery Lightbox Modal',
        dataBp: 'gallery-lightbox',
        description: 'Portal to document.body, fixed inset-0 z-[10000], drag-to-navigate, spring animation',
        objects: [
          {
            id: 'lightbox-backdrop',
            name: 'Backdrop',
            description: 'Radial gradient dark bg, backdropFilter: blur(30px) saturate(1.2)',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\]'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-backdrop-bg' },
              { property: 'backdrop-filter', token: '--lightbox-backdrop-blur', defaultValue: 'blur(30px) saturate(1.2)' },
            ],
          },
          {
            id: 'lightbox-ambient-glow',
            name: 'Ambient Rose-Gold Glow',
            description: 'Radial gradient behind image, opacity: 0.4',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] > .pointer-events-none:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-ambient-glow-gradient' },
              { property: 'opacity', token: '--lightbox-ambient-glow-opacity', defaultValue: '0.4' },
            ],
          },
          {
            id: 'lightbox-sparkles',
            name: 'Sparkle Particle Field',
            description: 'photo-fx-sparkles, opacity-30',
            cssTargets: ['.photo-fx-sparkles'],
            tokenMappings: [
              { property: 'opacity', token: '--lightbox-sparkles-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'lightbox-close-button',
            name: 'Close Button',
            description: 'rounded-full, glass morphism (blur(12px)), X icon rotates 90° on hover',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] button[aria-label="Close gallery"]'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-close-bg', defaultValue: 'rgba(178,155,137,0.15)' },
              { property: 'border-color', token: '--lightbox-close-border', defaultValue: 'rgba(178,155,137,0.25)' },
              { property: 'backdrop-filter', token: '--lightbox-close-blur', defaultValue: 'blur(12px)' },
            ],
          },
          {
            id: 'lightbox-nav-prev',
            name: 'Navigation Button (Left)',
            description: 'Glass morphism (blur(16px)), ChevronLeft, scale 1.1 on hover, hidden on mobile',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] button:nth-of-type(2)'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-nav-bg', defaultValue: 'rgba(178,155,137,0.12)' },
              { property: 'border-color', token: '--lightbox-nav-border', defaultValue: 'rgba(178,155,137,0.2)' },
              { property: 'backdrop-filter', token: '--lightbox-nav-blur', defaultValue: 'blur(16px)' },
              { property: 'box-shadow', token: '--lightbox-nav-shadow', defaultValue: '0 8px 32px rgba(0,0,0,0.3)' },
            ],
          },
          {
            id: 'lightbox-nav-next',
            name: 'Navigation Button (Right)',
            description: 'Glass morphism (blur(16px)), ChevronRight, scale 1.1 on hover, hidden on mobile',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] button:nth-of-type(3)'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-nav-next-bg' },
              { property: 'border-color', token: '--lightbox-nav-next-border' },
            ],
          },
          {
            id: 'lightbox-conic-border',
            name: 'Conic Border Frame',
            description: 'photo-fx-conic-border around image, opacity: 0.6',
            cssTargets: ['.photo-fx-conic-border'],
            tokenMappings: [
              { property: 'opacity', token: '--lightbox-conic-border-opacity', defaultValue: '0.6' },
            ],
          },
          {
            id: 'lightbox-image',
            name: 'Main Image',
            description: 'max-h-[85vh], rounded-xl, luxury box-shadow, drag-to-navigate',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] img'],
            tokenMappings: [
              { property: 'border-radius', token: '--lightbox-image-radius', defaultValue: '0.75rem' },
              { property: 'box-shadow', token: '--lightbox-image-shadow' },
            ],
          },
          {
            id: 'lightbox-vignette',
            name: 'Warm Cinematic Vignette',
            description: 'Radial gradient overlay on image',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] .rounded-xl.pointer-events-none[style*="radial-gradient"]'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-vignette-gradient' },
            ],
          },
          {
            id: 'lightbox-diamond-shimmer',
            name: 'Diamond Shimmer',
            description: 'photoFxDiamondSweep animation on image change',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] .overflow-hidden [style*="photoFxDiamondSweep"]'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-diamond-shimmer-gradient' },
            ],
          },
          {
            id: 'lightbox-counter-pill',
            name: 'Counter Pill',
            description: 'Bottom-center, glass morphism, "Gallery" label + currentIndex / total',
            cssTargets: ['.fixed.inset-0.z-\\[10000\\] .rounded-full.-translate-x-1\\/2'],
            tokenMappings: [
              { property: 'background', token: '--lightbox-counter-bg', defaultValue: 'rgba(178,155,137,0.12)' },
              { property: 'border-color', token: '--lightbox-counter-border', defaultValue: 'rgba(178,155,137,0.25)' },
              { property: 'backdrop-filter', token: '--lightbox-counter-blur', defaultValue: 'blur(16px)' },
            ],
          },
        ],
      },
      // ── 4. Partners Section (shell) ─────────────────────────────────────────
      {
        id: 'gallery-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'gallery-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'gallery-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 5. Footer (shell) ───────────────────────────────────────────────────
      {
        id: 'gallery-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component: 4-column grid, bottom bar',
        objects: [
          {
            id: 'gallery-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'gallery-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'contact',
    name: 'Contact',
    route: '/kontakt',
    icon: 'Mail',
    description: 'Contact intro header, contact info card, contact form with HCaptcha, partners, footer',
    sections: [
      // ── 1. Intro Header Section ─────────────────────────────────────────────
      {
        id: 'contact-intro',
        name: 'Intro Header',
        dataBp: 'contact-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel, w-1/2 right-aligned',
        objects: [
          {
            id: 'contact-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="contact"',
            cssTargets: ['#kontakt .section-intro-bg', '#kontakt > div > section img'],
            tokenMappings: [
              { property: 'opacity', token: '--contact-intro-bg-opacity', defaultValue: '0.95' },
            ],
          },
          {
            id: 'contact-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur from-primary/20 to-accent/20',
            cssTargets: ['#kontakt .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--contact-intro-glow-bg' },
              { property: 'opacity', token: '--contact-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'contact-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['#kontakt .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--contact-intro-border-gradient' },
              { property: 'opacity', token: '--contact-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'contact-intro-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: bg-gradient-medical + backdrop-blur-xl interior',
            cssTargets: ['#kontakt .bg-gradient-medical', '#kontakt .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--contact-intro-panel-bg' },
              { property: 'backdrop-filter', token: '--contact-intro-panel-blur' },
              { property: 'box-shadow', token: '--contact-intro-panel-shadow' },
            ],
          },
          {
            id: 'contact-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px]',
            cssTargets: ['#kontakt .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--contact-intro-line-gradient' },
            ],
          },
          {
            id: 'contact-intro-title',
            name: 'Title',
            description: 'h1 font-script, text-gradient, contact title + highlight',
            cssTargets: ['#kontakt h1'],
            tokenMappings: [
              { property: 'color', token: '--text-contact-intro-title' },
              { property: 'font-size', token: '--typo-contact-intro-title-size' },
              { property: 'background-image', token: '--contact-intro-title-gradient' },
            ],
          },
          {
            id: 'contact-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['#kontakt .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--contact-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'contact-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel',
            cssTargets: ['#kontakt .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--contact-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 2a. Contact Info ────────────────────────────────────────────────────
      {
        id: 'contact-info',
        name: 'Contact Info',
        dataBp: 'contact-info',
        description: 'surface-elevated p-12 rounded-3xl card with 4 info items (address, phone, email, hours)',
        objects: [
          {
            id: 'contact-info-card',
            name: 'Info Card',
            description: 'surface-elevated p-12 rounded-3xl shadow-xl container',
            cssTargets: ['#kontakt .surface-elevated'],
            tokenMappings: [
              { property: 'background', token: '--contact-info-card-bg' },
              { property: 'border-radius', token: '--contact-info-card-radius', defaultValue: '1.5rem' },
              { property: 'box-shadow', token: '--contact-info-card-shadow' },
            ],
          },
          {
            id: 'contact-info-title',
            name: 'Info Title',
            description: 'h3 text-2xl, text-primary',
            cssTargets: ['#kontakt .surface-elevated h3'],
            tokenMappings: [
              { property: 'color', token: '--text-contact-info-title' },
              { property: 'font-size', token: '--typo-contact-info-title-size', defaultValue: '1.5rem' },
            ],
          },
          {
            id: 'contact-info-icon-container',
            name: 'Icon Container',
            description: 'w-12 h-12 surface-glass rounded-xl shadow-lg (MapPin/Phone/Mail/Clock)',
            cssTargets: ['#kontakt .surface-glass.rounded-xl'],
            tokenMappings: [
              { property: 'background', token: '--contact-icon-container-bg' },
              { property: 'border-radius', token: '--contact-icon-container-radius', defaultValue: '0.75rem' },
              { property: 'box-shadow', token: '--contact-icon-container-shadow' },
            ],
          },
          {
            id: 'contact-info-label',
            name: 'Info Label',
            description: 'Label text (Address/Phone/Email/Hours), text-primary',
            cssTargets: ['#kontakt .surface-elevated .text-primary:not(h3)'],
            tokenMappings: [
              { property: 'color', token: '--text-contact-info-label' },
            ],
          },
          {
            id: 'contact-info-value',
            name: 'Info Value',
            description: 'Value text, text-[#5a4565]',
            cssTargets: ['#kontakt .surface-elevated .text-\\[\\#5a4565\\]'],
            tokenMappings: [
              { property: 'color', token: '--text-contact-info-value', defaultValue: '#5a4565' },
            ],
          },
        ],
      },
      // ── 2b. Contact Form ────────────────────────────────────────────────────
      {
        id: 'contact-form',
        name: 'Contact Form',
        dataBp: 'contact-form',
        description: 'bg-card/80 rounded-3xl form with inputs, textarea, HCaptcha, submit button, status alerts',
        objects: [
          {
            id: 'contact-form-card',
            name: 'Form Card',
            description: 'bg-card/80 p-12 rounded-3xl shadow-xl border border-primary/10',
            cssTargets: ['#kontakt .bg-card\\/80'],
            tokenMappings: [
              { property: 'background', token: '--contact-form-card-bg' },
              { property: 'border-color', token: '--contact-form-card-border' },
              { property: 'border-radius', token: '--contact-form-card-radius', defaultValue: '1.5rem' },
              { property: 'box-shadow', token: '--contact-form-card-shadow' },
            ],
          },
          {
            id: 'contact-form-input',
            name: 'Form Input',
            description: 'rounded-2xl bg-card border-primary/10, focus:border-primary',
            cssTargets: ['#kontakt form input', '#kontakt form textarea'],
            tokenMappings: [
              { property: 'background', token: '--contact-input-bg' },
              { property: 'border-color', token: '--contact-input-border' },
              { property: 'color', token: '--contact-input-text' },
              { property: 'border-radius', token: '--contact-input-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'contact-form-input-focus',
            name: 'Input Focus State',
            description: 'focus:border-primary ring',
            cssTargets: ['#kontakt form input:focus', '#kontakt form textarea:focus'],
            tokenMappings: [
              { property: 'border-color', token: '--contact-input-border-focus' },
              { property: 'box-shadow', token: '--contact-input-glow-focus' },
            ],
          },
          {
            id: 'contact-form-error',
            name: 'Field Error',
            description: 'AlertCircle icon + red text, role="alert"',
            cssTargets: ['#kontakt form [role="alert"].text-red-600'],
            tokenMappings: [
              { property: 'color', token: '--contact-error-text', defaultValue: 'rgb(220 38 38)' },
            ],
          },
          {
            id: 'contact-form-submit',
            name: 'Submit Button',
            description: 'bg-primary text-primary-foreground, rounded-2xl, shadow-lg shadow-primary/20, hover scale 1.02',
            cssTargets: ['#kontakt form button[type="submit"]'],
            tokenMappings: [
              { property: 'background', token: '--btn-contact-submit-bg' },
              { property: 'color', token: '--btn-contact-submit-text' },
              { property: 'border-radius', token: '--btn-contact-submit-radius', defaultValue: '1rem' },
              { property: 'box-shadow', token: '--btn-contact-submit-shadow' },
            ],
          },
          {
            id: 'contact-form-success-alert',
            name: 'Success Alert',
            description: 'bg-green-50, CheckCircle icon, green text (conditional)',
            cssTargets: ['#kontakt .bg-green-50'],
            tokenMappings: [
              { property: 'background', token: '--contact-success-bg', defaultValue: 'rgb(240 253 244)' },
              { property: 'color', token: '--contact-success-text', defaultValue: 'rgb(22 101 52)' },
              { property: 'border-color', token: '--contact-success-border' },
            ],
          },
          {
            id: 'contact-form-error-alert',
            name: 'Error Alert',
            description: 'bg-red-50, AlertCircle icon, red text (conditional)',
            cssTargets: ['#kontakt .bg-red-50'],
            tokenMappings: [
              { property: 'background', token: '--contact-error-alert-bg', defaultValue: 'rgb(254 242 242)' },
              { property: 'color', token: '--contact-error-alert-text', defaultValue: 'rgb(153 27 27)' },
              { property: 'border-color', token: '--contact-error-alert-border' },
            ],
          },
        ],
      },
      // ── 3. Partners Section (shell) ─────────────────────────────────────────
      {
        id: 'contact-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'contact-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'contact-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 4. Footer (shell) ───────────────────────────────────────────────────
      {
        id: 'contact-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component: 4-column grid, bottom bar',
        objects: [
          {
            id: 'contact-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'contact-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'consultation',
    name: 'Consultation',
    route: '/konsultacja',
    icon: 'CalendarCheck',
    description: 'Multi-step consultation wizard: specialist, calendar, time, form, confirmation',
    sections: [
      // ── 1. Intro Header Section ─────────────────────────────────────────────
      {
        id: 'consultation-intro',
        name: 'Intro Header',
        dataBp: 'consultation-intro',
        description: 'SectionIntroBackground + inline 4-layer glass panel, full-width',
        objects: [
          {
            id: 'consult-intro-bg',
            name: 'Section Intro Background',
            description: 'Dynamic background image for pageKey="consultation"',
            cssTargets: ['.min-h-screen.pt-32 .section-intro-bg', '.min-h-screen.pt-32 section img'],
            tokenMappings: [
              { property: 'opacity', token: '--consult-intro-bg-opacity', defaultValue: '0.95' },
            ],
          },
          {
            id: 'consult-intro-glow',
            name: 'Header Glow Layer',
            description: 'Layer 1: gradient blur from-primary/20 to-accent/20',
            cssTargets: ['.min-h-screen.pt-32 .group > div:first-child'],
            tokenMappings: [
              { property: 'background', token: '--consult-intro-glow-bg' },
              { property: 'opacity', token: '--consult-intro-glow-opacity', defaultValue: '0.75' },
            ],
          },
          {
            id: 'consult-intro-border',
            name: 'Header Gradient Border',
            description: 'Layer 2: from-primary to-accent',
            cssTargets: ['.min-h-screen.pt-32 .group > div:nth-child(2)'],
            tokenMappings: [
              { property: 'background', token: '--consult-intro-border-gradient' },
              { property: 'opacity', token: '--consult-intro-border-opacity', defaultValue: '0.3' },
            ],
          },
          {
            id: 'consult-intro-panel',
            name: 'Header Glass Panel',
            description: 'Layers 3+4: bg-gradient-medical + backdrop-blur-xl interior',
            cssTargets: ['.min-h-screen.pt-32 .bg-gradient-medical', '.min-h-screen.pt-32 .backdrop-blur-xl'],
            tokenMappings: [
              { property: 'background', token: '--consult-intro-panel-bg' },
              { property: 'backdrop-filter', token: '--consult-intro-panel-blur' },
              { property: 'box-shadow', token: '--consult-intro-panel-shadow' },
            ],
          },
          {
            id: 'consult-intro-decorative-top',
            name: 'Top Decorative Line',
            description: 'Animated gradient h-[2px]',
            cssTargets: ['.min-h-screen.pt-32 .backdrop-blur-xl .h-\\[2px\\]:first-of-type'],
            tokenMappings: [
              { property: 'background', token: '--consult-intro-line-gradient' },
            ],
          },
          {
            id: 'consult-intro-title',
            name: 'Title',
            description: 'h1 font-script, text-gradient',
            cssTargets: ['.min-h-screen.pt-32 h1'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-intro-title' },
              { property: 'font-size', token: '--typo-consult-intro-title-size' },
              { property: 'background-image', token: '--consult-intro-title-gradient' },
            ],
          },
          {
            id: 'consult-intro-subtitle',
            name: 'Subtitle',
            description: 'text-slate-800 dark:text-slate-200, font-medium',
            cssTargets: ['.min-h-screen.pt-32 .backdrop-blur-xl p'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-intro-subtitle' },
              { property: 'font-size', token: '--typo-consult-intro-subtitle-size' },
            ],
          },
          {
            id: 'consult-intro-decorative-bottom',
            name: 'Bottom Decorative Line',
            description: 'Animated gradient divider',
            cssTargets: ['.min-h-screen.pt-32 .backdrop-blur-xl .h-\\[2px\\]:last-of-type'],
            tokenMappings: [
              { property: 'background', token: '--consult-intro-line-bottom-gradient' },
            ],
          },
          {
            id: 'consult-intro-shimmer',
            name: 'Shimmer Effect',
            description: 'Animated sweep overlay inside glass panel',
            cssTargets: ['.min-h-screen.pt-32 .backdrop-blur-xl > .pointer-events-none'],
            tokenMappings: [
              { property: 'background', token: '--consult-intro-shimmer-gradient' },
            ],
          },
        ],
      },
      // ── 2. Progress Steps Bar ───────────────────────────────────────────────
      {
        id: 'consultation-progress',
        name: 'Progress Steps Bar',
        dataBp: 'consultation-progress',
        description: '5 step indicators (Specjalista, Data, Godzina, Dane, Potwierdzenie) with connector lines',
        objects: [
          {
            id: 'consult-step-active',
            name: 'Active Step Circle',
            description: 'w-8/10 h-8/10 rounded-full, bg-gradient-to-r from-primary to-accent text-white shadow-lg shadow-primary/30',
            cssTargets: ['.from-primary.to-accent.rounded-full.shadow-lg'],
            tokenMappings: [
              { property: 'background', token: '--consult-step-active-bg' },
              { property: 'color', token: '--consult-step-active-text', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--consult-step-active-shadow' },
            ],
          },
          {
            id: 'consult-step-completed',
            name: 'Completed Step Circle',
            description: 'bg-primary/20 text-primary, Check icon',
            cssTargets: ['.bg-primary\\/20.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--consult-step-completed-bg' },
              { property: 'color', token: '--consult-step-completed-text' },
            ],
          },
          {
            id: 'consult-step-pending',
            name: 'Pending Step Circle',
            description: 'bg-muted text-gray-500, number',
            cssTargets: ['.bg-muted.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--consult-step-pending-bg' },
              { property: 'color', token: '--consult-step-pending-text' },
            ],
          },
          {
            id: 'consult-step-label',
            name: 'Step Label',
            description: 'hidden md:inline, font-medium text-sm',
            cssTargets: ['.hidden.md\\:inline.font-medium'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-step-label' },
            ],
          },
          {
            id: 'consult-step-connector',
            name: 'Connector Line',
            description: 'w-6 sm:w-12 h-0.5, completed→bg-primary/60, pending→bg-gray-200',
            cssTargets: ['.h-0\\.5.mx-1'],
            tokenMappings: [
              { property: 'background', token: '--consult-connector-bg' },
            ],
          },
        ],
      },
      // ── 3a. Step 1: Specialist Selection ────────────────────────────────────
      {
        id: 'consultation-specialist',
        name: 'Specialist Selection',
        dataBp: 'consultation-specialist',
        description: 'Glass card with gradient header, staff cards grid, continue button',
        objects: [
          {
            id: 'consult-wizard-card',
            name: 'Wizard Glass Card',
            description: 'bg-white/80 backdrop-blur-xl rounded-3xl shadow-2xl border-white/20 (shared across all steps)',
            cssTargets: ['.bg-white\\/80.backdrop-blur-xl.rounded-3xl'],
            tokenMappings: [
              { property: 'background', token: '--consult-wizard-card-bg', defaultValue: 'rgba(255,255,255,0.8)' },
              { property: 'backdrop-filter', token: '--consult-wizard-card-blur', defaultValue: 'blur(24px)' },
              { property: 'border-radius', token: '--consult-wizard-card-radius', defaultValue: '1.5rem' },
              { property: 'box-shadow', token: '--consult-wizard-card-shadow' },
              { property: 'border-color', token: '--consult-wizard-card-border', defaultValue: 'rgba(255,255,255,0.2)' },
            ],
          },
          {
            id: 'consult-header-bar',
            name: 'Step Header Bar',
            description: 'bg-gradient-to-r from-primary via-warm to-accent text-white (shared across steps)',
            cssTargets: ['.from-primary.via-warm.to-accent'],
            tokenMappings: [
              { property: 'background', token: '--consult-header-bar-bg' },
              { property: 'color', token: '--consult-header-bar-text', defaultValue: '#fff' },
            ],
          },
          {
            id: 'consult-header-title',
            name: 'Step Header Title',
            description: 'h2 font-bold font-display',
            cssTargets: ['.from-primary.via-warm.to-accent h2'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-header-title', defaultValue: '#fff' },
              { property: 'font-size', token: '--typo-consult-header-title-size' },
            ],
          },
          {
            id: 'consult-header-subtitle',
            name: 'Step Header Subtitle',
            description: 'text-white/80 paragraph',
            cssTargets: ['.from-primary.via-warm.to-accent p'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-header-subtitle', defaultValue: 'rgba(255,255,255,0.8)' },
            ],
          },
          {
            id: 'consult-back-button',
            name: 'Back Button',
            description: 'ChevronLeft + text, text-white/80 hover:text-white',
            cssTargets: ['.from-primary.via-warm.to-accent button'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-back-btn', defaultValue: 'rgba(255,255,255,0.8)' },
            ],
          },
          {
            id: 'consult-staff-card',
            name: 'Staff Card Button',
            description: 'rounded-xl border-2, selected→gradient bg + primary border + shadow',
            cssTargets: ['.rounded-xl.border-2[class*="text-left"]'],
            tokenMappings: [
              { property: 'background', token: '--consult-staff-card-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--consult-staff-card-border' },
            ],
          },
          {
            id: 'consult-staff-card-selected',
            name: 'Staff Card (Selected)',
            description: 'bg-gradient from-primary/10 to-accent/10, border-primary, shadow-lg',
            cssTargets: ['.from-primary\\/10.to-accent\\/10'],
            tokenMappings: [
              { property: 'background', token: '--consult-staff-card-selected-bg' },
              { property: 'border-color', token: '--consult-staff-card-selected-border' },
              { property: 'box-shadow', token: '--consult-staff-card-selected-shadow' },
            ],
          },
          {
            id: 'consult-staff-avatar',
            name: 'Staff Avatar Circle',
            description: 'w-16 h-16 rounded-full bg-gradient from-primary to-accent, initial letter',
            cssTargets: ['.w-16.h-16.rounded-full.from-primary'],
            tokenMappings: [
              { property: 'background', token: '--consult-staff-avatar-bg' },
              { property: 'color', token: '--consult-staff-avatar-text', defaultValue: '#fff' },
            ],
          },
          {
            id: 'consult-continue-button',
            name: 'Continue Button',
            description: 'bg-gradient from-primary to-accent, rounded-xl, ArrowRight icon (shared across steps)',
            cssTargets: ['.from-primary.to-accent.rounded-xl.font-semibold'],
            tokenMappings: [
              { property: 'background', token: '--btn-consult-continue-bg' },
              { property: 'color', token: '--btn-consult-continue-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-consult-continue-radius', defaultValue: '0.75rem' },
              { property: 'box-shadow', token: '--btn-consult-continue-shadow' },
            ],
          },
        ],
      },
      // ── 3b. Step 2: Calendar ────────────────────────────────────────────────
      {
        id: 'consultation-calendar',
        name: 'Calendar (Date Selection)',
        dataBp: 'consultation-calendar',
        description: 'Month navigation, weekday headers, day grid with available/selected/unavailable states',
        objects: [
          {
            id: 'consult-month-nav',
            name: 'Month Navigation',
            description: 'ChevronLeft/Right buttons + month/year h3',
            cssTargets: ['.max-w-3xl h3.text-lg'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-month-title' },
              { property: 'font-size', token: '--typo-consult-month-title-size', defaultValue: '1.125rem' },
            ],
          },
          {
            id: 'consult-weekday-header',
            name: 'Weekday Headers',
            description: 'grid-cols-7, Mon–Sun labels, text-gray-500',
            cssTargets: ['.grid-cols-7 .text-gray-500'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-weekday' },
            ],
          },
          {
            id: 'consult-day-selected',
            name: 'Selected Day',
            description: 'bg-gradient from-primary to-accent text-white shadow-lg',
            cssTargets: ['.grid-cols-7 .from-primary.to-accent'],
            tokenMappings: [
              { property: 'background', token: '--consult-day-selected-bg' },
              { property: 'color', token: '--consult-day-selected-text', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--consult-day-selected-shadow' },
            ],
          },
          {
            id: 'consult-day-available',
            name: 'Available Day',
            description: 'bg-green-50 text-green-700 border-green-200',
            cssTargets: ['.grid-cols-7 .bg-green-50'],
            tokenMappings: [
              { property: 'background', token: '--consult-day-available-bg', defaultValue: 'rgb(240 253 244)' },
              { property: 'color', token: '--consult-day-available-text', defaultValue: 'rgb(21 128 61)' },
              { property: 'border-color', token: '--consult-day-available-border' },
            ],
          },
          {
            id: 'consult-day-unavailable',
            name: 'Unavailable Day',
            description: 'bg-gray-50 text-gray-300 cursor-not-allowed',
            cssTargets: ['.grid-cols-7 .bg-gray-50'],
            tokenMappings: [
              { property: 'background', token: '--consult-day-unavailable-bg' },
              { property: 'color', token: '--consult-day-unavailable-text' },
            ],
          },
          {
            id: 'consult-day-today-ring',
            name: 'Today Ring',
            description: 'ring-2 ring-primary/30 (conditional)',
            cssTargets: ['.grid-cols-7 .ring-primary\\/30'],
            tokenMappings: [
              { property: 'box-shadow', token: '--consult-day-today-ring' },
            ],
          },
        ],
      },
      // ── 3c. Step 3: Time Slot Selection ─────────────────────────────────────
      {
        id: 'consultation-time',
        name: 'Time Slot Selection',
        dataBp: 'consultation-time',
        description: 'Time slots grid (3–5 cols), selected/default states',
        objects: [
          {
            id: 'consult-time-slot',
            name: 'Time Slot Button',
            description: 'rounded-xl, bg-white border-2 border-gray-200',
            cssTargets: ['.grid-cols-3 .rounded-xl'],
            tokenMappings: [
              { property: 'background', token: '--consult-slot-bg', defaultValue: '#fff' },
              { property: 'border-color', token: '--consult-slot-border' },
              { property: 'border-radius', token: '--consult-slot-radius', defaultValue: '0.75rem' },
            ],
          },
          {
            id: 'consult-time-slot-selected',
            name: 'Selected Time Slot',
            description: 'gradient bg from-primary to-accent, text-white, shadow-lg, scale-105',
            cssTargets: ['.grid-cols-3 .from-primary.to-accent'],
            tokenMappings: [
              { property: 'background', token: '--consult-slot-selected-bg' },
              { property: 'color', token: '--consult-slot-selected-text', defaultValue: '#fff' },
              { property: 'box-shadow', token: '--consult-slot-selected-shadow' },
            ],
          },
          {
            id: 'consult-time-text',
            name: 'Time Text',
            description: 'text-lg font-semibold',
            cssTargets: ['.grid-cols-3 .text-lg.font-semibold'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-time' },
              { property: 'font-size', token: '--typo-consult-time-size', defaultValue: '1.125rem' },
            ],
          },
          {
            id: 'consult-end-time',
            name: 'End Time',
            description: 'text-xs opacity-70',
            cssTargets: ['.grid-cols-3 .text-xs.opacity-70'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-end-time' },
            ],
          },
        ],
      },
      // ── 3d. Step 4: Contact Form ────────────────────────────────────────────
      {
        id: 'consultation-form',
        name: 'Contact Form',
        dataBp: 'consultation-form',
        description: 'Name/email/phone inputs, notes textarea, submit button, error alert',
        objects: [
          {
            id: 'consult-form-input',
            name: 'Form Input',
            description: 'border-2 border-border rounded-xl, focus:ring-2 ring-primary/20',
            cssTargets: ['.max-w-xl form input', '.max-w-xl form textarea'],
            tokenMappings: [
              { property: 'background', token: '--consult-input-bg' },
              { property: 'border-color', token: '--consult-input-border' },
              { property: 'color', token: '--consult-input-text' },
              { property: 'border-radius', token: '--consult-input-radius', defaultValue: '0.75rem' },
            ],
          },
          {
            id: 'consult-form-input-focus',
            name: 'Input Focus State',
            description: 'focus:ring-2 ring-primary/20 focus:border-primary',
            cssTargets: ['.max-w-xl form input:focus', '.max-w-xl form textarea:focus'],
            tokenMappings: [
              { property: 'border-color', token: '--consult-input-border-focus' },
              { property: 'box-shadow', token: '--consult-input-glow-focus' },
            ],
          },
          {
            id: 'consult-form-label',
            name: 'Form Label',
            description: 'text-sm font-medium text-gray-700, with Lucide icon',
            cssTargets: ['.max-w-xl form label'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-form-label' },
            ],
          },
          {
            id: 'consult-form-error',
            name: 'Error Alert',
            description: 'bg-red-50 border-red-200 rounded-xl text-red-600',
            cssTargets: ['.max-w-xl .bg-red-50'],
            tokenMappings: [
              { property: 'background', token: '--consult-error-bg', defaultValue: 'rgb(254 242 242)' },
              { property: 'color', token: '--consult-error-text', defaultValue: 'rgb(220 38 38)' },
              { property: 'border-color', token: '--consult-error-border' },
            ],
          },
          {
            id: 'consult-form-submit',
            name: 'Submit Button',
            description: 'gradient from-primary to-accent, rounded-xl, Check icon, loading spinner',
            cssTargets: ['.max-w-xl form button[type="submit"]'],
            tokenMappings: [
              { property: 'background', token: '--btn-consult-submit-bg' },
              { property: 'color', token: '--btn-consult-submit-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-consult-submit-radius', defaultValue: '0.75rem' },
              { property: 'box-shadow', token: '--btn-consult-submit-shadow' },
            ],
          },
          {
            id: 'consult-form-hint',
            name: 'Validation Hint',
            description: 'text-sm text-gray-500 text-center (conditional)',
            cssTargets: ['.max-w-xl form .text-gray-500.text-center'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-form-hint' },
            ],
          },
        ],
      },
      // ── 3e. Step 5: Confirmation ────────────────────────────────────────────
      {
        id: 'consultation-confirmation',
        name: 'Confirmation',
        dataBp: 'consultation-confirmation',
        description: 'Success icon, title, message, booking summary card, back to home link',
        objects: [
          {
            id: 'consult-success-icon',
            name: 'Success Icon',
            description: 'w-20 h-20 rounded-full bg-gradient from-green-400 to-emerald-500, Check icon, spring scale-in',
            cssTargets: ['.from-green-400.to-emerald-500.rounded-full'],
            tokenMappings: [
              { property: 'background', token: '--consult-success-icon-bg' },
              { property: 'box-shadow', token: '--consult-success-icon-shadow' },
            ],
          },
          {
            id: 'consult-confirm-title',
            name: 'Confirmation Title',
            description: 'h2 text-3xl font-bold font-display',
            cssTargets: ['.max-w-lg h2'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-confirm-title' },
              { property: 'font-size', token: '--typo-consult-confirm-title-size', defaultValue: '1.875rem' },
            ],
          },
          {
            id: 'consult-confirm-message',
            name: 'Confirmation Message',
            description: 'text-gray-600 paragraph',
            cssTargets: ['.max-w-lg > p'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-confirm-message' },
            ],
          },
          {
            id: 'consult-summary-card',
            name: 'Booking Summary Card',
            description: 'bg-gradient from-secondary/50 to-primary/5, rounded-2xl p-6',
            cssTargets: ['.from-secondary\\/50.to-primary\\/5'],
            tokenMappings: [
              { property: 'background', token: '--consult-summary-card-bg' },
              { property: 'border-radius', token: '--consult-summary-card-radius', defaultValue: '1rem' },
            ],
          },
          {
            id: 'consult-summary-label',
            name: 'Summary Label',
            description: 'text-sm text-gray-500',
            cssTargets: ['.from-secondary\\/50 .text-gray-500'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-summary-label' },
            ],
          },
          {
            id: 'consult-summary-value',
            name: 'Summary Value',
            description: 'font-semibold text-gray-900',
            cssTargets: ['.from-secondary\\/50 .font-semibold'],
            tokenMappings: [
              { property: 'color', token: '--text-consult-summary-value' },
            ],
          },
          {
            id: 'consult-home-link',
            name: 'Back to Home Link',
            description: 'bg-gradient from-primary to-accent, rounded-xl',
            cssTargets: ['.max-w-lg a.from-primary'],
            tokenMappings: [
              { property: 'background', token: '--btn-consult-home-bg' },
              { property: 'color', token: '--btn-consult-home-text', defaultValue: '#fff' },
              { property: 'border-radius', token: '--btn-consult-home-radius', defaultValue: '0.75rem' },
            ],
          },
        ],
      },
      // ── 4. Partners Section (shell) ─────────────────────────────────────────
      {
        id: 'consultation-partners',
        name: 'Partners Section',
        dataBp: 'partners',
        description: 'Same Partners component: header panel, 8 partner logo cards, bottom accent line',
        objects: [
          {
            id: 'consult-partners-header',
            name: 'Partners Header Panel',
            description: '4-layer glass card with title and subtitle',
            cssTargets: ['[data-bp="partners"] .bg-gradient-medical'],
            tokenMappings: [
              { property: 'background', token: '--partners-panel-bg' },
              { property: 'box-shadow', token: '--partners-panel-shadow' },
            ],
          },
          {
            id: 'consult-partners-logo-card',
            name: 'Partner Logo Card',
            description: 'backdrop-blur-sm, grayscale→color on hover',
            cssTargets: ['[data-bp="partners"] .backdrop-blur-sm'],
            tokenMappings: [
              { property: 'background', token: '--partner-card-bg', defaultValue: 'rgba(255,255,255,0.6)' },
              { property: 'box-shadow', token: '--partner-card-shadow' },
            ],
          },
        ],
      },
      // ── 5. Footer (shell) ───────────────────────────────────────────────────
      {
        id: 'consultation-footer',
        name: 'Footer',
        dataBp: 'footer',
        description: 'Same Footer component: 4-column grid, bottom bar',
        objects: [
          {
            id: 'consult-footer-container',
            name: 'Footer Container',
            description: 'theme-footer wrapper',
            cssTargets: ['footer.theme-footer'],
            tokenMappings: [
              { property: 'background', token: '--footer-bg', defaultValue: 'transparent' },
            ],
          },
          {
            id: 'consult-footer-bottom-bar',
            name: 'Bottom Bar',
            description: 'Copyright, privacy, terms',
            cssTargets: ['footer .border-t'],
            tokenMappings: [
              { property: 'border-color', token: '--footer-divider-color' },
            ],
          },
        ],
      },
    ],
  },
];

// ─── Global Navigation Definition ──────────────────────────────────────────────

export const NAVIGATION_ITEMS = SITE_PAGES.map(page => ({
  id: page.id,
  name: page.name,
  route: page.route,
  icon: page.icon,
}));

// ─── Helper Functions ──────────────────────────────────────────────────────────

export function getPageById(id: string): SitePage | undefined {
  return SITE_PAGES.find(page => page.id === id);
}

export function getSectionById(pageId: string, sectionId: string): PageSection | undefined {
  const page = getPageById(pageId);
  return page?.sections.find(section => section.id === sectionId);
}

export function getObjectById(pageId: string, sectionId: string, objectId: string): StyleableObject | undefined {
  const section = getSectionById(pageId, sectionId);
  return section?.objects.find(obj => obj.id === objectId);
}

export function getAllTokenMappings(): Map<string, { pageId: string; sectionId: string; objectId: string; property: string }[]> {
  const tokenMap = new Map<string, { pageId: string; sectionId: string; objectId: string; property: string }[]>();
  
  SITE_PAGES.forEach(page => {
    page.sections.forEach(section => {
      section.objects.forEach(obj => {
        obj.tokenMappings.forEach(mapping => {
          const existing = tokenMap.get(mapping.token) || [];
          existing.push({
            pageId: page.id,
            sectionId: section.id,
            objectId: obj.id,
            property: mapping.property,
          });
          tokenMap.set(mapping.token, existing);
        });
      });
    });
  });
  
  return tokenMap;
}

export function generateDataBpSelector(dataBp: string): string {
  return `[data-bp="${dataBp}"]`;
}

export interface CSSTargetLookupEntry {
  pageId: string;
  sectionId: string;
  objectId: string;
  cssTarget: string;
  pageName: string;
  sectionName: string;
  objectName: string;
  objectDescription: string;
  allCssTargets: string[];
  tokenMappings: { property: string; token: string }[];
}

/**
 * Build a flat lookup array mapping each CSS selector to its page/section/object.
 * Used to match clicked elements in the preview iframe back to orchestrator objects.
 */
export function buildCSSTargetLookup(): CSSTargetLookupEntry[] {
  const entries: CSSTargetLookupEntry[] = [];
  
  SITE_PAGES.forEach(page => {
    page.sections.forEach(section => {
      section.objects.forEach(obj => {
        obj.cssTargets.forEach(cssTarget => {
          entries.push({
            pageId: page.id,
            sectionId: section.id,
            objectId: obj.id,
            cssTarget,
            pageName: page.name,
            sectionName: section.name,
            objectName: obj.name,
            objectDescription: obj.description,
            allCssTargets: obj.cssTargets,
            tokenMappings: obj.tokenMappings.map(m => ({ property: m.property, token: m.token })),
          });
        });
      });
    });
  });
  
  return entries;
}

// ─── Luxury Tone Presets ───────────────────────────────────────────────────────

export type LuxuryTone = 'clinical' | 'holistic' | 'premium' | 'boutique';

export interface LuxuryToneConfig {
  id: LuxuryTone;
  name: string;
  description: string;
  colorAdjustments: {
    primaryHueShift: number;
    saturationMultiplier: number;
    lightnessOffset: number;
  };
  effectAdjustments: {
    glassBlurMultiplier: number;
    shadowIntensityMultiplier: number;
    glowIntensityMultiplier: number;
  };
}

export const LUXURY_TONES: LuxuryToneConfig[] = [
  {
    id: 'clinical',
    name: 'Clinical',
    description: 'Clean, professional medical aesthetic',
    colorAdjustments: {
      primaryHueShift: 0,
      saturationMultiplier: 0.8,
      lightnessOffset: 5,
    },
    effectAdjustments: {
      glassBlurMultiplier: 0.8,
      shadowIntensityMultiplier: 0.7,
      glowIntensityMultiplier: 0.5,
    },
  },
  {
    id: 'holistic',
    name: 'Holistic',
    description: 'Soft, calming wellness-focused atmosphere',
    colorAdjustments: {
      primaryHueShift: 15, // Shift toward warmer tones
      saturationMultiplier: 0.7,
      lightnessOffset: 8,
    },
    effectAdjustments: {
      glassBlurMultiplier: 1.5, // Increased blur for softness
      shadowIntensityMultiplier: 0.5,
      glowIntensityMultiplier: 0.8,
    },
  },
  {
    id: 'premium',
    name: 'Premium',
    description: 'Luxurious, high-end medical spa feel',
    colorAdjustments: {
      primaryHueShift: -10, // Shift toward cooler/purple tones
      saturationMultiplier: 1.1,
      lightnessOffset: -5,
    },
    effectAdjustments: {
      glassBlurMultiplier: 1.2,
      shadowIntensityMultiplier: 1.3,
      glowIntensityMultiplier: 1.5,
    },
  },
  {
    id: 'boutique',
    name: 'Boutique',
    description: 'Intimate, personalized aesthetic clinic',
    colorAdjustments: {
      primaryHueShift: 5,
      saturationMultiplier: 0.9,
      lightnessOffset: 3,
    },
    effectAdjustments: {
      glassBlurMultiplier: 1.0,
      shadowIntensityMultiplier: 0.9,
      glowIntensityMultiplier: 1.0,
    },
  },
];

export function getLuxuryTone(id: LuxuryTone): LuxuryToneConfig | undefined {
  return LUXURY_TONES.find(tone => tone.id === id);
}
