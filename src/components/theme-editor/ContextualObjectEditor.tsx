/**
 * Contextual Object Editor
 * 
 * Renders appropriate editing controls based on the selected object's token mappings.
 * Maps CSS properties (color, background, box-shadow, etc.) to real theme controls.
 */

import { useCallback, useMemo, useState, useEffect } from 'react';
import { useThemeConfig } from '@/contexts/ThemeConfigContext';
import ColorPickerField from './ColorPickerField';
import SliderField from './SliderField';
import EditorSection from './EditorSection';
import type { StyleableObject } from '@/data/siteMapHierarchy';
import type { HSLColor } from '@/types/theme';
import { Paintbrush, Layers, Type, Sparkles, Square, MousePointer, FileText } from 'lucide-react';
import { createThemeBroadcastChannel, broadcastTextUpdate } from '@/utils/oklchStyleResolver';

// ── Font & Text Constants ──────────────────────────────────────────────────────

const GOOGLE_FONTS = [
  'Open Sans', 'Inter', 'Playfair Display', 'PT Serif', 'Cormorant',
  'Roboto', 'Lato', 'Montserrat', 'Poppins', 'Raleway', 'Merriweather',
  'Source Sans 3', 'Nunito', 'Work Sans', 'DM Sans', 'Outfit',
  'Plus Jakarta Sans', 'Crimson Text', 'Libre Baskerville', 'EB Garamond',
  'Lora', 'Bitter', 'Josefin Sans', 'Quicksand', 'Cabin', 'Karla',
  'Rubik', 'Manrope', 'Space Grotesk', 'Sora',
];

const FONT_ROLE_OPTIONS = [
  { value: 'heading', label: 'Heading Font (var --font-heading)' },
  { value: 'body', label: 'Body Font (var --font-body)' },
  { value: 'accent', label: 'Accent Font (var --font-accent)' },
];

const TEXT_TRANSFORM_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'uppercase', label: 'UPPERCASE' },
  { value: 'capitalize', label: 'Capitalize' },
  { value: 'lowercase', label: 'lowercase' },
];

// Token → font-family role map (stores selected role or custom font name)
const FONT_STORAGE_PREFIX = 'amc-font-token--';
const TEXT_TRANSFORM_STORAGE_PREFIX = 'amc-transform-token--';
const TEXT_CONTENT_STORAGE_PREFIX = 'amc-text--';

function readFontToken(token: string, defaultValue?: string): string {
  return localStorage.getItem(FONT_STORAGE_PREFIX + token) || defaultValue || 'body';
}
function writeFontToken(token: string, value: string) {
  localStorage.setItem(FONT_STORAGE_PREFIX + token, value);
}
function readTransformToken(token: string, defaultValue?: string): string {
  return localStorage.getItem(TEXT_TRANSFORM_STORAGE_PREFIX + token) || defaultValue || 'none';
}
function writeTransformToken(token: string, value: string) {
  localStorage.setItem(TEXT_TRANSFORM_STORAGE_PREFIX + token, value);
}
function readTextContent(key: string, defaultValue: string): string {
  return localStorage.getItem(TEXT_CONTENT_STORAGE_PREFIX + key) || defaultValue;
}
function writeTextContent(key: string, value: string) {
  localStorage.setItem(TEXT_CONTENT_STORAGE_PREFIX + key, value);
}

interface ContextualObjectEditorProps {
  object: StyleableObject;
  pageId: string;
  sectionId: string;
}

// Map token names to theme paths for reading/writing
type ThemePath = {
  read: (theme: any) => HSLColor;
  write: (prev: any, value: HSLColor) => any;
};

type SliderPath = {
  read: (theme: any) => number;
  write: (prev: any, value: number) => any;
  min: number;
  max: number;
  step?: number;
  unit?: string;
};

// Token → theme color mapping
const COLOR_TOKEN_MAP: Record<string, ThemePath> = {
  '--text-hero-headline': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--bg-cta-primary': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-cta-primary': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--glass-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--glass-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--card-border': {
    read: (t) => t.components.cards.borderColor,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, borderColor: v } } }),
  },
  '--icon-primary': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--icon-glow': {
    read: (t) => t.components.cards.borderGlowColor,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, borderGlowColor: v } } }),
  },
  '--text-card-title': {
    read: (t) => t.colors.cardForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, cardForeground: v } }),
  },
  '--section-bg': {
    read: (t) => t.colors.background,
    write: (p, v) => ({ ...p, colors: { ...p.colors, background: v } }),
  },
  '--text-section-headline': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--card-bg-elevated': {
    read: (t) => t.surfaces.elevatedPanel.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, elevatedPanel: { ...p.surfaces.elevatedPanel, color: v } } }),
  },
  '--card-border-glow': {
    read: (t) => t.components.cards.borderGlowColor,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, borderGlowColor: v } } }),
  },
  '--icon-accent': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--badge-bg-success': {
    read: (t) => t.semantic.success,
    write: (p, v) => ({ ...p, semantic: { ...p.semantic, success: v } }),
  },
  '--badge-text-success': {
    read: (t) => t.semantic.successForeground,
    write: (p, v) => ({ ...p, semantic: { ...p.semantic, successForeground: v } }),
  },
  '--badge-border-success': {
    read: (t) => t.semantic.success,
    write: (p, v) => ({ ...p, semantic: { ...p.semantic, success: v } }),
  },
  '--border-accent': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--badge-bg-info': {
    read: (t) => t.semantic.info,
    write: (p, v) => ({ ...p, semantic: { ...p.semantic, info: v } }),
  },
  '--badge-text-info': {
    read: (t) => t.semantic.infoForeground,
    write: (p, v) => ({ ...p, semantic: { ...p.semantic, infoForeground: v } }),
  },
  '--btn-filter-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--btn-filter-text': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--btn-filter-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--btn-filter-bg-active': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--btn-filter-text-active': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--card-bg-soft': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--card-border-soft': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--accordion-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--accordion-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--table-header-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--table-header-text': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--table-row-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--table-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--table-row-bg-hover': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--text-price': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--badge-date-bg': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--badge-date-text': {
    read: (t) => t.colors.accentForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accentForeground: v } }),
  },
  '--text-news-title': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--tab-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--tab-text': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--tab-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--overlay-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--input-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--input-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--input-text': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--input-border-focus': {
    read: (t) => t.stateful.focus.ringColor,
    write: (p, v) => ({ ...p, stateful: { ...p.stateful, focus: { ...p.stateful.focus, ringColor: v } } }),
  },
  '--btn-submit-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--btn-submit-text': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--card-bg-contact': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--card-border-contact': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--icon-contact': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--social-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--social-icon': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--card-bg-booking': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--slot-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--slot-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--slot-text': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--slot-bg-selected': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--slot-border-selected': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--icon-category': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--icon-category-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--badge-price-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--badge-price-text': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--photo-glow': {
    read: (t) => t.components.cards.borderGlowColor,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, borderGlowColor: v } } }),
  },
  // ── Hero Section ──────────────────────────────────────────────────────────
  '--hero-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--hero-border-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--hero-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-hero-description': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--bg-cta-secondary': {
    read: (t) => t.colors.secondary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, secondary: v } }),
  },
  '--text-cta-secondary': {
    read: (t) => t.colors.secondaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, secondaryForeground: v } }),
  },
  '--shadow-cta-primary': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--shadow-cta-secondary': {
    read: (t) => t.colors.secondary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, secondary: v } }),
  },
  '--cta-border-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--hero-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--hero-shimmer-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--shadow-hero-headline': {
    read: (t) => t.typography?.textShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, typography: { ...p.typography, textShadow: { ...p.typography?.textShadow, color: v } } }),
  },
  '--glass-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--text-team-label': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--carousel-overlay-gradient': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--carousel-conic-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--carousel-nav-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--carousel-nav-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--carousel-nav-icon-color': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--carousel-dot-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--carousel-dot-active-bg': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--carousel-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--specialty-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--specialty-card-ring': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--specialty-card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--specialty-icon-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--specialty-icon-ring': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-specialty-label': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--specialty-glow-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Featured Gallery ──────────────────────────────────────────────────────
  '--gallery-container-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--gallery-container-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--gallery-tab-fill': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--gallery-tab-active-fill': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--image-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  // ── About Section ─────────────────────────────────────────────────────────
  '--about-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--about-border-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--about-surface-bg': {
    read: (t) => t.surfaces.elevatedPanel.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, elevatedPanel: { ...p.surfaces.elevatedPanel, color: v } } }),
  },
  '--about-surface-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--about-glass-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--about-glass-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--about-overlay-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--about-shimmer-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-about-tag': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-about-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--text-about-body': {
    read: (t) => t.typography?.bodyColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--btn-about-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--btn-about-text': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--btn-about-shadow': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Featured Procedures ───────────────────────────────────────────────────
  '--decorative-line-primary': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-featured-tag': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-featured-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--text-featured-subtitle': {
    read: (t) => t.typography?.bodyColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--decorative-line-secondary': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--card-image-overlay': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--text-card-body': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--text-card-link': {
    read: (t) => t.typography?.linkColor || t.colors.primary,
    write: (p, v) => ({ ...p, typography: { ...p.typography, linkColor: v } }),
  },
  // ── News Section ──────────────────────────────────────────────────────────
  '--news-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--news-border-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--news-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--news-panel-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--news-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-news-heading': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--shadow-news-heading': {
    read: (t) => t.typography?.textShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, typography: { ...p.typography, textShadow: { ...p.typography?.textShadow, color: v } } }),
  },
  '--news-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--btn-news-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--btn-news-text': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--btn-news-shadow': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--news-shimmer-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--badge-date-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--text-news-excerpt': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--text-news-link': {
    read: (t) => t.typography?.linkColor || t.colors.primary,
    write: (p, v) => ({ ...p, typography: { ...p.typography, linkColor: v } }),
  },
  // ── Partners Section ──────────────────────────────────────────────────────
  '--partners-glow-left': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--partners-glow-right': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--partners-header-glow': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--partners-header-border': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--partners-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.color,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, color: v } } }),
  },
  '--partners-panel-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--partners-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-partners-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--text-partners-subtitle': {
    read: (t) => t.typography?.bodyColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--partners-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--partners-shimmer-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--partner-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--partner-card-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--partner-card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--partners-accent-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--partners-accent-shimmer': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  // ── Footer ────────────────────────────────────────────────────────────────
  '--footer-bg': {
    read: (t) => t.components.footer.background,
    write: (p, v) => ({ ...p, components: { ...p.components, footer: { ...p.components.footer, background: v } } }),
  },
  '--text-footer-brand': {
    read: (t) => t.components.footer.text,
    write: (p, v) => ({ ...p, components: { ...p.components, footer: { ...p.components.footer, text: v } } }),
  },
  '--text-footer-desc': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--social-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--text-footer-heading': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--text-footer-link': {
    read: (t) => t.typography?.linkColor || t.colors.primary,
    write: (p, v) => ({ ...p, typography: { ...p.typography, linkColor: v } }),
  },
  '--icon-footer-contact': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-footer-contact': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--footer-divider-color': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--text-footer-copyright': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--text-footer-legal': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  // ── Our Center: Intro & Mission ──────────────────────────────────────────
  '--center-intro-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--center-intro-border-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--center-intro-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.tintColor,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, tintColor: v } } }),
  },
  '--center-intro-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-center-intro-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--text-center-intro-subtitle': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--center-intro-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--center-intro-shimmer-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  // ── Our Center: Video & Safety Pillars ───────────────────────────────────
  '--video-header-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.tintColor,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, tintColor: v } } }),
  },
  '--video-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--video-border': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--video-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--pillar-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--pillar-card-ring': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--pillar-icon-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--pillar-icon-ring': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--pillar-icon-glow': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-pillar-title': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--text-pillar-desc': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--pillar-overlay-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Our Center: Facility Stats ───────────────────────────────────────────
  '--stat-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--stat-card-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--stat-card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--stat-value-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-stat-label': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--stat-overlay-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Our Center: Technology Features ──────────────────────────────────────
  '--tech-header-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--tech-header-border-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--tech-header-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.tintColor,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, tintColor: v } } }),
  },
  '--tech-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-tech-tag': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-tech-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--tech-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--tech-shimmer-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--tech-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--tech-card-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--tech-card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--tech-icon-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--tech-icon-ring': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--tech-icon-glow': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-tech-feature-title': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--text-tech-feature-desc': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--tech-overlay-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Our Center: Gallery ──────────────────────────────────────────────────
  '--cgallery-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--cgallery-border-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--cgallery-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.tintColor,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, tintColor: v } } }),
  },
  '--cgallery-bg-blur-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--cgallery-image-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--cgallery-vignette-gradient': {
    read: (t) => t.colors.warm,
    write: (p, v) => ({ ...p, colors: { ...p.colors, warm: v } }),
  },
  '--cgallery-inner-glow': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  // ── Our Center: Services (3D Carousel) ───────────────────────────────────
  '--services-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--services-border-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--services-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.tintColor,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, tintColor: v } } }),
  },
  '--services-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-services-tag': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-services-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--services-title-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--btn-services-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--btn-services-text': {
    read: (t) => t.colors.primaryForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primaryForeground: v } }),
  },
  '--btn-services-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--services-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--services-shimmer-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--carousel-arrow-color': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--carousel-arrow-hover-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--service-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--service-card-ring': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--service-card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--service-icon-bg': {
    read: (t) => t.colors.muted,
    write: (p, v) => ({ ...p, colors: { ...p.colors, muted: v } }),
  },
  '--service-icon-ring': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--service-icon-glow': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-service-title': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--text-service-desc': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--text-service-link': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--service-overlay-gradient': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Our Center: Testimonials ─────────────────────────────────────────────
  '--testimonials-glow-bg': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--testimonials-border-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--testimonials-panel-bg': {
    read: (t) => t.surfaces.glassmorphism.tintColor,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, tintColor: v } } }),
  },
  '--testimonials-line-gradient': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--text-testimonials-tag': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-testimonials-title': {
    read: (t) => t.typography?.headingColor || t.colors.foreground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, headingColor: v } }),
  },
  '--text-testimonials-desc': {
    read: (t) => t.typography?.bodyColor || t.colors.mutedForeground,
    write: (p, v) => ({ ...p, typography: { ...p.typography, bodyColor: v } }),
  },
  '--star-fill-color': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--star-fill': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--text-testimonials-rating': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--testimonials-line-bottom-gradient': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  '--testimonials-shimmer-gradient': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--testimonial-card-bg': {
    read: (t) => t.colors.card,
    write: (p, v) => ({ ...p, colors: { ...p.colors, card: v } }),
  },
  '--testimonial-card-shadow': {
    read: (t) => t.components.cards.barrierShadow?.color || t.colors.primary,
    write: (p, v) => ({ ...p, components: { ...p.components, cards: { ...p.components.cards, barrierShadow: { ...p.components.cards.barrierShadow, color: v } } } }),
  },
  '--testimonial-card-border': {
    read: (t) => t.colors.border,
    write: (p, v) => ({ ...p, colors: { ...p.colors, border: v } }),
  },
  '--testimonial-star-fill': {
    read: (t) => t.colors.accent,
    write: (p, v) => ({ ...p, colors: { ...p.colors, accent: v } }),
  },
  '--text-testimonial-quote': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--text-testimonial-author': {
    read: (t) => t.colors.foreground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, foreground: v } }),
  },
  '--text-testimonial-procedure': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  '--text-testimonial-date': {
    read: (t) => t.colors.mutedForeground,
    write: (p, v) => ({ ...p, colors: { ...p.colors, mutedForeground: v } }),
  },
  '--text-testimonials-cta': {
    read: (t) => t.colors.primary,
    write: (p, v) => ({ ...p, colors: { ...p.colors, primary: v } }),
  },
  // ── Global Decorative Line Colors ─────────────────────────────────────────
  '--line-color-1-hex': {
    read: (t) => t.decorativeLines?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: v, color2: p.decorativeLines?.color2 || p.colors.accent } }),
  },
  '--line-color-2-hex': {
    read: (t) => t.decorativeLines?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, decorativeLines: { ...p.decorativeLines, color1: p.decorativeLines?.color1 || p.colors.primary, color2: v } }),
  },
  // ── Global Gradient Glow Colors ────────────────────────────────────────────
  '--glow-color-1-hex': {
    read: (t) => t.gradientGlow?.color1 || t.colors.primary,
    write: (p, v) => ({ ...p, gradientGlow: { ...p.gradientGlow, color1: v, color2: p.gradientGlow?.color2 || p.colors.accent, opacity: p.gradientGlow?.opacity ?? 0.35, blur: p.gradientGlow?.blur ?? 32, spread: p.gradientGlow?.spread ?? 8 } }),
  },
  '--glow-color-2-hex': {
    read: (t) => t.gradientGlow?.color2 || t.colors.accent,
    write: (p, v) => ({ ...p, gradientGlow: { ...p.gradientGlow, color1: p.gradientGlow?.color1 || p.colors.primary, color2: v, opacity: p.gradientGlow?.opacity ?? 0.35, blur: p.gradientGlow?.blur ?? 32, spread: p.gradientGlow?.spread ?? 8 } }),
  },
};

// Token → slider mapping
const SLIDER_TOKEN_MAP: Record<string, SliderPath> = {
  '--glass-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--overlay-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--surface-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--surface-bg': {
    read: (t) => t.surfaces.glassmorphism.opacity,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, opacity: v } } }),
    min: 0, max: 1, step: 0.01,
  },
  '--section-padding': {
    read: () => 48,
    write: (p) => p,
    min: 16, max: 128, unit: 'px',
  },
  '--card-radius': {
    read: (t) => t.surfaces.elevatedPanel.elevation * 4 || 12,
    write: (p) => p,
    min: 0, max: 32, unit: 'px',
  },
  '--card-radius-lg': {
    read: (t) => t.surfaces.elevatedPanel.elevation * 4 || 16,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--image-radius': {
    read: () => 8,
    write: (p) => p,
    min: 0, max: 32, unit: 'px',
  },
  '--radius-cta': {
    read: () => 8,
    write: (p) => p,
    min: 0, max: 32, unit: 'px',
  },
  '--badge-radius': {
    read: () => 8,
    write: (p) => p,
    min: 0, max: 24, unit: 'px',
  },
  // ── Gradient Glow Sliders ─────────────────────────────────────────────────
  '--glow-opacity': {
    read: (t) => t.gradientGlow?.opacity ?? 0.35,
    write: (p, v) => ({ ...p, gradientGlow: { ...p.gradientGlow, color1: p.gradientGlow?.color1 || p.colors.primary, color2: p.gradientGlow?.color2 || p.colors.accent, opacity: v, blur: p.gradientGlow?.blur ?? 32, spread: p.gradientGlow?.spread ?? 8 } }),
    min: 0, max: 1, step: 0.01,
  },
  '--glow-blur': {
    read: (t) => t.gradientGlow?.blur ?? 32,
    write: (p, v) => ({ ...p, gradientGlow: { ...p.gradientGlow, color1: p.gradientGlow?.color1 || p.colors.primary, color2: p.gradientGlow?.color2 || p.colors.accent, opacity: p.gradientGlow?.opacity ?? 0.35, blur: v, spread: p.gradientGlow?.spread ?? 8 } }),
    min: 0, max: 80, unit: 'px',
  },
  '--glow-spread': {
    read: (t) => t.gradientGlow?.spread ?? 8,
    write: (p, v) => ({ ...p, gradientGlow: { ...p.gradientGlow, color1: p.gradientGlow?.color1 || p.colors.primary, color2: p.gradientGlow?.color2 || p.colors.accent, opacity: p.gradientGlow?.opacity ?? 0.35, blur: p.gradientGlow?.blur ?? 32, spread: v } }),
    min: 0, max: 40, unit: 'px',
  },
  '--typo-hero-headline-size': {
    read: () => 48,
    write: (p) => p,
    min: 24, max: 96, unit: 'px',
  },
  '--typo-section-headline-size': {
    read: () => 32,
    write: (p) => p,
    min: 18, max: 64, unit: 'px',
  },
  '--typo-card-title-weight': {
    read: () => 600,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-price-weight': {
    read: () => 700,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--input-glow-focus': {
    read: (t) => t.stateful.focus.ringWidth,
    write: (p, v) => ({ ...p, stateful: { ...p.stateful, focus: { ...p.stateful.focus, ringWidth: v } } }),
    min: 0, max: 8, step: 0.5, unit: 'px',
  },
  // ── Hero Section ──────────────────────────────────────────────────────────
  '--hero-grid-perspective': {
    read: (t) => t.heroGrid?.perspective ?? 1000,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: v, opacity: p.heroGrid?.opacity ?? 1, gap: p.heroGrid?.gap ?? 4, density: p.heroGrid?.density ?? 5, cellOpacity: p.heroGrid?.cellOpacity ?? 0.6, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: p.heroGrid?.cellRadius ?? 0, animSpeed: p.heroGrid?.animSpeed ?? 0.6 } }),
    min: 200, max: 2000, unit: 'px',
  },
  '--hero-grid-opacity': {
    read: (t) => t.heroGrid?.opacity ?? 1,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: p.heroGrid?.perspective ?? 1000, opacity: v, gap: p.heroGrid?.gap ?? 4, density: p.heroGrid?.density ?? 5, cellOpacity: p.heroGrid?.cellOpacity ?? 0.6, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: p.heroGrid?.cellRadius ?? 0, animSpeed: p.heroGrid?.animSpeed ?? 0.6 } }),
    min: 0, max: 1, step: 0.01,
  },
  '--hero-grid-gap': {
    read: (t) => t.heroGrid?.gap ?? 4,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: p.heroGrid?.perspective ?? 1000, opacity: p.heroGrid?.opacity ?? 1, gap: v, density: p.heroGrid?.density ?? 5, cellOpacity: p.heroGrid?.cellOpacity ?? 0.6, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: p.heroGrid?.cellRadius ?? 0, animSpeed: p.heroGrid?.animSpeed ?? 0.6 } }),
    min: 0, max: 24, unit: 'px',
  },
  '--hero-grid-density': {
    read: (t) => t.heroGrid?.density ?? 5,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: p.heroGrid?.perspective ?? 1000, opacity: p.heroGrid?.opacity ?? 1, gap: p.heroGrid?.gap ?? 4, density: v, cellOpacity: p.heroGrid?.cellOpacity ?? 0.6, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: p.heroGrid?.cellRadius ?? 0, animSpeed: p.heroGrid?.animSpeed ?? 0.6 } }),
    min: 2, max: 10, step: 1,
  },
  '--hero-grid-cell-opacity': {
    read: (t) => t.heroGrid?.cellOpacity ?? 0.6,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: p.heroGrid?.perspective ?? 1000, opacity: p.heroGrid?.opacity ?? 1, gap: p.heroGrid?.gap ?? 4, density: p.heroGrid?.density ?? 5, cellOpacity: v, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: p.heroGrid?.cellRadius ?? 0, animSpeed: p.heroGrid?.animSpeed ?? 0.6 } }),
    min: 0, max: 1, step: 0.01,
  },
  '--hero-grid-cell-radius': {
    read: (t) => t.heroGrid?.cellRadius ?? 0,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: p.heroGrid?.perspective ?? 1000, opacity: p.heroGrid?.opacity ?? 1, gap: p.heroGrid?.gap ?? 4, density: p.heroGrid?.density ?? 5, cellOpacity: p.heroGrid?.cellOpacity ?? 0.6, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: v, animSpeed: p.heroGrid?.animSpeed ?? 0.6 } }),
    min: 0, max: 24, unit: 'px',
  },
  '--hero-grid-anim-speed': {
    read: (t) => t.heroGrid?.animSpeed ?? 0.6,
    write: (p, v) => ({ ...p, heroGrid: { ...p.heroGrid, perspective: p.heroGrid?.perspective ?? 1000, opacity: p.heroGrid?.opacity ?? 1, gap: p.heroGrid?.gap ?? 4, density: p.heroGrid?.density ?? 5, cellOpacity: p.heroGrid?.cellOpacity ?? 0.6, cellBg: p.heroGrid?.cellBg ?? 'rgba(148,164,194,0.04)', cellRadius: p.heroGrid?.cellRadius ?? 0, animSpeed: v } }),
    min: 0.1, max: 3, step: 0.1, unit: 's',
  },
  '--glass-radius': {
    read: (t) => t.heroGlassPanel?.radius ?? 20,
    write: (p, v) => ({ ...p, heroGlassPanel: { ...p.heroGlassPanel, radius: v, maxWidth: p.heroGlassPanel?.maxWidth ?? 1600, minHeight: p.heroGlassPanel?.minHeight ?? 0, padding: p.heroGlassPanel?.padding ?? 24 } }),
    min: 0, max: 48, unit: 'px',
  },
  '--glass-panel-max-width': {
    read: (t) => t.heroGlassPanel?.maxWidth ?? 1600,
    write: (p, v) => ({ ...p, heroGlassPanel: { ...p.heroGlassPanel, radius: p.heroGlassPanel?.radius ?? 20, maxWidth: v, minHeight: p.heroGlassPanel?.minHeight ?? 0, padding: p.heroGlassPanel?.padding ?? 24 } }),
    min: 600, max: 3200, step: 50, unit: 'px',
  },
  '--glass-panel-min-height': {
    read: (t) => t.heroGlassPanel?.minHeight ?? 0,
    write: (p, v) => ({ ...p, heroGlassPanel: { ...p.heroGlassPanel, radius: p.heroGlassPanel?.radius ?? 20, maxWidth: p.heroGlassPanel?.maxWidth ?? 1600, minHeight: v, padding: p.heroGlassPanel?.padding ?? 24 } }),
    min: 0, max: 1200, step: 10, unit: 'px',
  },
  '--glass-panel-padding': {
    read: (t) => t.heroGlassPanel?.padding ?? 24,
    write: (p, v) => ({ ...p, heroGlassPanel: { ...p.heroGlassPanel, radius: p.heroGlassPanel?.radius ?? 20, maxWidth: p.heroGlassPanel?.maxWidth ?? 1600, minHeight: p.heroGlassPanel?.minHeight ?? 0, padding: v } }),
    min: 0, max: 96, unit: 'px',
  },
  '--hero-glow-blur': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 60, unit: 'px',
  },
  '--hero-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--hero-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--hero-line-height': {
    read: () => 2,
    write: (p) => p,
    min: 1, max: 6, unit: 'px',
  },
  '--typo-hero-headline-weight': {
    read: () => 600,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-hero-headline-lh': {
    read: () => 1.625,
    write: (p) => p,
    min: 1, max: 2.5, step: 0.025,
  },
  '--typo-hero-desc-size': {
    read: () => 16,
    write: (p) => p,
    min: 12, max: 32, unit: 'px',
  },
  '--padding-cta': {
    read: () => 20,
    write: (p) => p,
    min: 8, max: 40, unit: 'px',
  },
  '--radius-cta-secondary': {
    read: () => 48,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--cta-border-radius': {
    read: () => 48,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--hero-line-bottom-height': {
    read: () => 2,
    write: (p) => p,
    min: 1, max: 6, unit: 'px',
  },
  '--hero-shimmer-opacity': {
    read: () => 0.15,
    write: (p) => p,
    min: 0, max: 0.5, step: 0.01,
  },
  '--carousel-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--carousel-max-width': {
    read: (t) => t.heroLayout?.carouselMaxWidth ?? 1024,
    write: (p, v) => ({ ...p, heroLayout: { ...p.heroLayout, carouselMaxWidth: v, carouselAspectRatio: p.heroLayout?.carouselAspectRatio ?? '16/7', lcPanelMaxWidth: p.heroLayout?.lcPanelMaxWidth ?? 1024, lcPanelMinHeight: p.heroLayout?.lcPanelMinHeight ?? 0, headlineMaxWidth: p.heroLayout?.headlineMaxWidth ?? 900, descriptionMaxWidth: p.heroLayout?.descriptionMaxWidth ?? 800 } }),
    min: 400, max: 1600, step: 50, unit: 'px',
  },
  '--lc-panel-max-width': {
    read: (t) => t.heroLayout?.lcPanelMaxWidth ?? 1024,
    write: (p, v) => ({ ...p, heroLayout: { ...p.heroLayout, carouselMaxWidth: p.heroLayout?.carouselMaxWidth ?? 1024, carouselAspectRatio: p.heroLayout?.carouselAspectRatio ?? '16/7', lcPanelMaxWidth: v, lcPanelMinHeight: p.heroLayout?.lcPanelMinHeight ?? 0, headlineMaxWidth: p.heroLayout?.headlineMaxWidth ?? 900, descriptionMaxWidth: p.heroLayout?.descriptionMaxWidth ?? 800 } }),
    min: 400, max: 1600, step: 50, unit: 'px',
  },
  '--lc-panel-min-height': {
    read: (t) => t.heroLayout?.lcPanelMinHeight ?? 0,
    write: (p, v) => ({ ...p, heroLayout: { ...p.heroLayout, carouselMaxWidth: p.heroLayout?.carouselMaxWidth ?? 1024, carouselAspectRatio: p.heroLayout?.carouselAspectRatio ?? '16/7', lcPanelMaxWidth: p.heroLayout?.lcPanelMaxWidth ?? 1024, lcPanelMinHeight: v, headlineMaxWidth: p.heroLayout?.headlineMaxWidth ?? 900, descriptionMaxWidth: p.heroLayout?.descriptionMaxWidth ?? 800 } }),
    min: 0, max: 600, step: 10, unit: 'px',
  },
  '--hero-headline-max-width': {
    read: (t) => t.heroLayout?.headlineMaxWidth ?? 900,
    write: (p, v) => ({ ...p, heroLayout: { ...p.heroLayout, carouselMaxWidth: p.heroLayout?.carouselMaxWidth ?? 1024, carouselAspectRatio: p.heroLayout?.carouselAspectRatio ?? '16/7', lcPanelMaxWidth: p.heroLayout?.lcPanelMaxWidth ?? 1024, lcPanelMinHeight: p.heroLayout?.lcPanelMinHeight ?? 0, headlineMaxWidth: v, descriptionMaxWidth: p.heroLayout?.descriptionMaxWidth ?? 800 } }),
    min: 300, max: 1400, step: 50, unit: 'px',
  },
  '--hero-description-max-width': {
    read: (t) => t.heroLayout?.descriptionMaxWidth ?? 800,
    write: (p, v) => ({ ...p, heroLayout: { ...p.heroLayout, carouselMaxWidth: p.heroLayout?.carouselMaxWidth ?? 1024, carouselAspectRatio: p.heroLayout?.carouselAspectRatio ?? '16/7', lcPanelMaxWidth: p.heroLayout?.lcPanelMaxWidth ?? 1024, lcPanelMinHeight: p.heroLayout?.lcPanelMinHeight ?? 0, headlineMaxWidth: p.heroLayout?.headlineMaxWidth ?? 900, descriptionMaxWidth: v } }),
    min: 300, max: 1200, step: 50, unit: 'px',
  },
  '--typo-team-label-size': {
    read: () => 12,
    write: (p) => p,
    min: 8, max: 18, unit: 'px',
  },
  '--typo-team-label-tracking': {
    read: () => 3.2,
    write: (p) => p,
    min: 0, max: 16, step: 0.1, unit: 'px',
  },
  '--carousel-nav-blur': {
    read: () => 12,
    write: (p) => p,
    min: 0, max: 30, unit: 'px',
  },
  '--specialty-card-blur': {
    read: () => 12,
    write: (p) => p,
    min: 0, max: 30, unit: 'px',
  },
  '--typo-specialty-label-size': {
    read: () => 10,
    write: (p) => p,
    min: 8, max: 18, unit: 'px',
  },
  '--specialty-glow-opacity': {
    read: () => 0.5,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  // ── Featured Gallery ──────────────────────────────────────────────────────
  '--gallery-container-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 30, unit: 'px',
  },
  '--gallery-container-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  // ── About Section ─────────────────────────────────────────────────────────
  '--about-glow-blur': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 60, unit: 'px',
  },
  '--about-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--about-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--about-border-radius': {
    read: () => 40,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--about-surface-radius': {
    read: () => 40,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--about-glass-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--about-glass-radius': {
    read: () => 32,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--typo-about-tag-size': {
    read: () => 12,
    write: (p) => p,
    min: 8, max: 18, unit: 'px',
  },
  '--typo-about-tag-tracking': {
    read: () => 4.8,
    write: (p) => p,
    min: 0, max: 16, step: 0.1, unit: 'px',
  },
  '--typo-about-title-size': {
    read: () => 32,
    write: (p) => p,
    min: 18, max: 64, unit: 'px',
  },
  '--typo-about-title-weight': {
    read: () => 900,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-about-body-size': {
    read: () => 16,
    write: (p) => p,
    min: 12, max: 24, unit: 'px',
  },
  '--typo-about-body-lh': {
    read: () => 1.625,
    write: (p) => p,
    min: 1, max: 2.5, step: 0.025,
  },
  '--btn-about-radius': {
    read: () => 48,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  // ── Featured Procedures ───────────────────────────────────────────────────
  '--typo-featured-tag-size': {
    read: () => 12,
    write: (p) => p,
    min: 8, max: 18, unit: 'px',
  },
  '--typo-featured-tag-tracking': {
    read: () => 4.8,
    write: (p) => p,
    min: 0, max: 16, step: 0.1, unit: 'px',
  },
  '--typo-featured-title-size': {
    read: () => 32,
    write: (p) => p,
    min: 18, max: 64, unit: 'px',
  },
  '--typo-featured-title-weight': {
    read: () => 900,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-featured-subtitle-size': {
    read: () => 16,
    write: (p) => p,
    min: 12, max: 24, unit: 'px',
  },
  '--card-image-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 32, unit: 'px',
  },
  '--typo-card-title-size': {
    read: () => 18,
    write: (p) => p,
    min: 12, max: 32, unit: 'px',
  },
  '--typo-card-body-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  '--card-link-gap': {
    read: () => 8,
    write: (p) => p,
    min: 0, max: 24, unit: 'px',
  },
  // ── News Section ──────────────────────────────────────────────────────────
  '--news-glow-blur': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 60, unit: 'px',
  },
  '--news-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--news-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--news-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--typo-news-heading-size': {
    read: () => 32,
    write: (p) => p,
    min: 18, max: 64, unit: 'px',
  },
  '--card-radius-news': {
    read: () => 24,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--news-image-radius': {
    read: () => 24,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--badge-date-blur': {
    read: () => 12,
    write: (p) => p,
    min: 0, max: 30, unit: 'px',
  },
  '--typo-news-title-size': {
    read: () => 18,
    write: (p) => p,
    min: 12, max: 32, unit: 'px',
  },
  '--typo-news-excerpt-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  '--btn-news-radius': {
    read: () => 48,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  // ── Partners Section ──────────────────────────────────────────────────────
  '--partners-glow-blur': {
    read: () => 80,
    write: (p) => p,
    min: 0, max: 160, unit: 'px',
  },
  '--partners-glow-right-blur': {
    read: () => 80,
    write: (p) => p,
    min: 0, max: 160, unit: 'px',
  },
  '--partners-header-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--partners-header-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--partners-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--typo-partners-title-size': {
    read: () => 32,
    write: (p) => p,
    min: 18, max: 64, unit: 'px',
  },
  '--typo-partners-title-weight': {
    read: () => 900,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-partners-subtitle-size': {
    read: () => 16,
    write: (p) => p,
    min: 12, max: 24, unit: 'px',
  },
  '--partner-card-blur': {
    read: () => 4,
    write: (p) => p,
    min: 0, max: 20, unit: 'px',
  },
  '--partner-card-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 32, unit: 'px',
  },
  '--partner-logo-max-height': {
    read: () => 64,
    write: (p) => p,
    min: 32, max: 128, unit: 'px',
  },
  // ── Footer ────────────────────────────────────────────────────────────────
  '--footer-pt': {
    read: () => 24,
    write: (p) => p,
    min: 0, max: 96, unit: 'px',
  },
  '--footer-pb': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 96, unit: 'px',
  },
  '--footer-logo-height': {
    read: () => 48,
    write: (p) => p,
    min: 24, max: 96, unit: 'px',
  },
  '--typo-footer-desc-lh': {
    read: () => 1.625,
    write: (p) => p,
    min: 1, max: 2.5, step: 0.025,
  },
  '--social-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 32, unit: 'px',
  },
  '--typo-footer-heading-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  '--typo-footer-heading-tracking': {
    read: () => 1.6,
    write: (p) => p,
    min: 0, max: 8, step: 0.1, unit: 'px',
  },
  '--typo-footer-link-weight': {
    read: () => 500,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-footer-contact-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 20, unit: 'px',
  },
  '--footer-bottom-pt': {
    read: () => 24,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--typo-footer-copyright-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 20, unit: 'px',
  },
  '--typo-footer-legal-size': {
    read: () => 12,
    write: (p) => p,
    min: 8, max: 18, unit: 'px',
  },
  '--typo-footer-legal-tracking': {
    read: () => 0.8,
    write: (p) => p,
    min: 0, max: 8, step: 0.1, unit: 'px',
  },
  // ── Our Center: Intro & Mission ──────────────────────────────────────────
  '--intro-bg-opacity': {
    read: () => 0.95,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--intro-bg-radius': {
    read: () => 20,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--center-intro-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--center-intro-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--center-intro-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--typo-center-intro-title-size': {
    read: () => 28,
    write: (p) => p,
    min: 16, max: 72, unit: 'px',
  },
  '--typo-center-intro-title-weight': {
    read: () => 600,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-center-intro-subtitle-size': {
    read: () => 16,
    write: (p) => p,
    min: 12, max: 28, unit: 'px',
  },
  // ── Our Center: Video & Safety Pillars ───────────────────────────────────
  '--video-header-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--video-radius': {
    read: () => 32,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--pillar-card-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--pillar-icon-glow-opacity': {
    read: () => 0,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--typo-pillar-title-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  '--typo-pillar-title-tracking': {
    read: () => 1.6,
    write: (p) => p,
    min: 0, max: 8, step: 0.1, unit: 'px',
  },
  '--typo-pillar-desc-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  // ── Our Center: Facility Stats ───────────────────────────────────────────
  '--stat-card-radius': {
    read: () => 24,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--typo-stat-value-size': {
    read: () => 48,
    write: (p) => p,
    min: 24, max: 96, unit: 'px',
  },
  '--typo-stat-value-weight': {
    read: () => 900,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--typo-stat-unit-size': {
    read: () => 24,
    write: (p) => p,
    min: 12, max: 48, unit: 'px',
  },
  '--typo-stat-label-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  '--typo-stat-label-tracking': {
    read: () => 1.6,
    write: (p) => p,
    min: 0, max: 8, step: 0.1, unit: 'px',
  },
  // ── Our Center: Technology Features ──────────────────────────────────────
  '--tech-header-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--tech-header-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--tech-header-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--typo-tech-tag-size': {
    read: () => 12,
    write: (p) => p,
    min: 8, max: 20, unit: 'px',
  },
  '--typo-tech-tag-tracking': {
    read: () => 4.8,
    write: (p) => p,
    min: 0, max: 12, step: 0.1, unit: 'px',
  },
  '--typo-tech-title-size': {
    read: () => 28,
    write: (p) => p,
    min: 16, max: 72, unit: 'px',
  },
  '--typo-tech-title-weight': {
    read: () => 600,
    write: (p) => p,
    min: 300, max: 900, step: 100,
  },
  '--tech-card-radius': {
    read: () => 16,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--typo-tech-feature-title-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  '--typo-tech-feature-desc-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  // ── Our Center: Gallery ──────────────────────────────────────────────────
  '--cgallery-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--cgallery-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--cgallery-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--cgallery-large-radius': {
    read: () => 40,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--cgallery-small-radius': {
    read: () => 32,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--cgallery-small-right-radius': {
    read: () => 32,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--cgallery-bottom-radius': {
    read: () => 32,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  // ── Our Center: Services (3D Carousel) ───────────────────────────────────
  '--services-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--services-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--services-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--typo-services-tag-size': {
    read: () => 12,
    write: (p) => p,
    min: 8, max: 20, unit: 'px',
  },
  '--typo-services-title-size': {
    read: () => 28,
    write: (p) => p,
    min: 16, max: 72, unit: 'px',
  },
  '--btn-services-radius': {
    read: () => 9999,
    write: (p) => p,
    min: 0, max: 9999, unit: 'px',
  },
  '--carousel-3d-perspective': {
    read: () => 3000,
    write: (p) => p,
    min: 500, max: 6000, unit: 'px',
  },
  '--carousel-3d-height': {
    read: () => 390,
    write: (p) => p,
    min: 200, max: 600, unit: 'px',
  },
  '--service-card-radius': {
    read: () => 40,
    write: (p) => p,
    min: 0, max: 64, unit: 'px',
  },
  '--typo-service-title-size': {
    read: () => 24,
    write: (p) => p,
    min: 14, max: 48, unit: 'px',
  },
  '--typo-service-desc-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
  // ── Our Center: Testimonials ─────────────────────────────────────────────
  '--testimonials-glow-opacity': {
    read: () => 0.75,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--testimonials-border-opacity': {
    read: () => 0.3,
    write: (p) => p,
    min: 0, max: 1, step: 0.01,
  },
  '--testimonials-panel-blur': {
    read: (t) => t.surfaces.glassmorphism.blur,
    write: (p, v) => ({ ...p, surfaces: { ...p.surfaces, glassmorphism: { ...p.surfaces.glassmorphism, blur: v } } }),
    min: 0, max: 60, unit: 'px',
  },
  '--typo-testimonials-title-size': {
    read: () => 28,
    write: (p) => p,
    min: 16, max: 72, unit: 'px',
  },
  '--typo-testimonials-desc-size': {
    read: () => 16,
    write: (p) => p,
    min: 12, max: 28, unit: 'px',
  },
  '--testimonial-card-radius': {
    read: () => 12,
    write: (p) => p,
    min: 0, max: 48, unit: 'px',
  },
  '--typo-testimonial-quote-size': {
    read: () => 14,
    write: (p) => p,
    min: 10, max: 24, unit: 'px',
  },
};

// Categorize properties
function categorizeProperty(prop: string): 'color' | 'spacing' | 'typography' | 'effect' | 'state' {
  if (prop === 'font-family' || prop === 'text-transform') return 'typography';
  if (prop.includes('color') || prop === 'background' || prop === 'border-color' || prop === 'fill') return 'color';
  if (prop.includes('font') || prop.includes('text-shadow') || prop === 'line-height' || prop === 'letter-spacing') return 'typography';
  if (prop.includes('blur') || prop.includes('filter') || prop.includes('shadow') || prop.includes('box-shadow') || prop === 'opacity' || prop === 'perspective') return 'effect';
  if (prop.includes('padding') || prop.includes('radius') || prop.includes('size') || prop.includes('height') || prop.includes('gap') || prop === 'object-fit' || prop === 'cursor') return 'spacing';
  return 'color';
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  color: <Paintbrush className="w-3.5 h-3.5" />,
  spacing: <Square className="w-3.5 h-3.5" />,
  typography: <Type className="w-3.5 h-3.5" />,
  effect: <Sparkles className="w-3.5 h-3.5" />,
  state: <MousePointer className="w-3.5 h-3.5" />,
};

const CATEGORY_LABELS: Record<string, string> = {
  color: 'Colors',
  spacing: 'Spacing & Radius',
  typography: 'Typography',
  effect: 'Effects & Shadows',
  state: 'Interactive States',
};

export default function ContextualObjectEditor({ object }: ContextualObjectEditorProps) {
  const { theme, updateTheme } = useThemeConfig();

  // BroadcastChannel for live text updates to iframe
  const [broadcastChannel, setBroadcastChannel] = useState<BroadcastChannel | null>(null);
  useEffect(() => {
    const ch = createThemeBroadcastChannel();
    setBroadcastChannel(ch);
    return () => ch?.close();
  }, []);

  // Local state for font tokens, text-transform tokens, and editable text
  const [fontValues, setFontValues] = useState<Record<string, string>>({});
  const [transformValues, setTransformValues] = useState<Record<string, string>>({});
  const [textContent, setTextContent] = useState<string>('');
  const [fontMode, setFontMode] = useState<Record<string, 'role' | 'custom'>>({});

  // Initialize local state from localStorage
  useEffect(() => {
    const fv: Record<string, string> = {};
    const tv: Record<string, string> = {};
    const fm: Record<string, 'role' | 'custom'> = {};
    for (const mapping of object.tokenMappings) {
      if (mapping.property === 'font-family') {
        const stored = readFontToken(mapping.token, mapping.defaultValue);
        fv[mapping.token] = stored;
        fm[mapping.token] = FONT_ROLE_OPTIONS.some(r => r.value === stored) ? 'role' : 'custom';
      }
      if (mapping.property === 'text-transform') {
        tv[mapping.token] = readTransformToken(mapping.token, mapping.defaultValue);
      }
    }
    setFontValues(fv);
    setTransformValues(tv);
    setFontMode(fm);
    if (object.editableText) {
      setTextContent(readTextContent(object.editableText.key, object.editableText.defaultValue));
    }
  }, [object]);

  // Group token mappings by category
  const grouped = useMemo(() => {
    const groups: Record<string, typeof object.tokenMappings> = {};
    for (const mapping of object.tokenMappings) {
      const cat = categorizeProperty(mapping.property);
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(mapping);
    }
    return groups;
  }, [object.tokenMappings]);

  const handleColorChange = useCallback((token: string, color: HSLColor) => {
    const path = COLOR_TOKEN_MAP[token];
    if (!path) return;
    updateTheme((prev) => path.write(prev, color));
  }, [updateTheme]);

  const handleSliderChange = useCallback((token: string, value: number) => {
    const path = SLIDER_TOKEN_MAP[token];
    if (!path) return;
    updateTheme((prev) => path.write(prev, value));
  }, [updateTheme]);

  const readColor = useCallback((token: string): HSLColor | null => {
    const path = COLOR_TOKEN_MAP[token];
    if (!path) return null;
    try { return path.read(theme); } catch { return null; }
  }, [theme]);

  const readSlider = useCallback((token: string): number | null => {
    const path = SLIDER_TOKEN_MAP[token];
    if (!path) return null;
    try { return path.read(theme); } catch { return null; }
  }, [theme]);

  const handleFontChange = useCallback((token: string, value: string) => {
    writeFontToken(token, value);
    setFontValues(prev => ({ ...prev, [token]: value }));
    setFontMode(prev => ({
      ...prev,
      [token]: FONT_ROLE_OPTIONS.some(r => r.value === value) ? 'role' : 'custom',
    }));
  }, []);

  const handleTransformChange = useCallback((token: string, value: string) => {
    writeTransformToken(token, value);
    setTransformValues(prev => ({ ...prev, [token]: value }));
  }, []);

  const handleTextChange = useCallback((key: string, value: string) => {
    writeTextContent(key, value);
    setTextContent(value);
    // Broadcast to iframe for live preview
    if (broadcastChannel && object.cssTargets) {
      broadcastTextUpdate(broadcastChannel, object.cssTargets, value);
    }
  }, [broadcastChannel, object.cssTargets]);

  return (
    <div className="space-y-2">
      {/* CSS Targets */}
      <div className="flex flex-wrap gap-1 mb-2">
        {object.cssTargets.map((target, i) => (
          <code key={i} className="text-[8px] text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">
            {target}
          </code>
        ))}
      </div>

      {/* Editable Text Content */}
      {object.editableText && (
        <EditorSection
          title="Text Content"
          icon={<FileText className="w-3.5 h-3.5" />}
          defaultOpen
        >
          <div className="space-y-2 pt-2">
            <label className="block text-[10px] font-medium text-gray-400">Content</label>
            {object.editableText.multiline ? (
              <textarea
                value={textContent}
                onChange={(e) => handleTextChange(object.editableText!.key, e.target.value)}
                rows={3}
                className="w-full px-2 py-1.5 text-xs bg-gray-800/60 border border-gray-700/50 rounded-lg text-gray-200 placeholder-gray-500 focus:ring-1 focus:ring-purple-500 focus:border-purple-500 resize-y"
                placeholder={object.editableText.defaultValue}
              />
            ) : (
              <input
                type="text"
                value={textContent}
                onChange={(e) => handleTextChange(object.editableText!.key, e.target.value)}
                className="w-full px-2 py-1.5 text-xs bg-gray-800/60 border border-gray-700/50 rounded-lg text-gray-200 placeholder-gray-500 focus:ring-1 focus:ring-purple-500 focus:border-purple-500"
                placeholder={object.editableText.defaultValue}
              />
            )}
            {textContent !== object.editableText.defaultValue && (
              <button
                onClick={() => handleTextChange(object.editableText!.key, object.editableText!.defaultValue)}
                className="text-[9px] text-amber-400 hover:text-amber-300 transition-colors"
              >
                Reset to default
              </button>
            )}
          </div>
        </EditorSection>
      )}

      {/* Grouped Controls */}
      {Object.entries(grouped).map(([category, mappings]) => (
        <EditorSection
          key={category}
          title={CATEGORY_LABELS[category] || category}
          icon={CATEGORY_ICONS[category] || <Layers className="w-3.5 h-3.5" />}
          defaultOpen
        >
          <div className="space-y-3 pt-2">
            {mappings.map((mapping) => {
              // Render font-family selector
              if (mapping.property === 'font-family') {
                const currentVal = fontValues[mapping.token] || mapping.defaultValue || 'body';
                const mode = fontMode[mapping.token] || 'role';
                return (
                  <div key={mapping.token} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-medium text-gray-400">Font Family</label>
                      <div className="flex gap-1">
                        <button
                          onClick={() => {
                            const newMode = mode === 'role' ? 'custom' : 'role';
                            setFontMode(prev => ({ ...prev, [mapping.token]: newMode }));
                            if (newMode === 'role') handleFontChange(mapping.token, mapping.defaultValue || 'body');
                            else handleFontChange(mapping.token, GOOGLE_FONTS[0]);
                          }}
                          className={`text-[8px] px-1.5 py-0.5 rounded transition-colors ${
                            mode === 'role'
                              ? 'bg-purple-500/20 text-purple-300'
                              : 'bg-blue-500/20 text-blue-300'
                          }`}
                        >
                          {mode === 'role' ? 'Role' : 'Custom'}
                        </button>
                      </div>
                    </div>
                    {mode === 'role' ? (
                      <select
                        value={currentVal}
                        onChange={(e) => handleFontChange(mapping.token, e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-gray-800/60 border border-gray-700/50 rounded-lg text-gray-200 focus:ring-1 focus:ring-purple-500"
                      >
                        {FONT_ROLE_OPTIONS.map(opt => (
                          <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={currentVal}
                        onChange={(e) => handleFontChange(mapping.token, e.target.value)}
                        className="w-full px-2 py-1.5 text-xs bg-gray-800/60 border border-gray-700/50 rounded-lg text-gray-200 focus:ring-1 focus:ring-purple-500"
                        style={{ fontFamily: currentVal }}
                      >
                        {GOOGLE_FONTS.map(font => (
                          <option key={font} value={font} style={{ fontFamily: font }}>{font}</option>
                        ))}
                      </select>
                    )}
                    <div
                      className="px-2 py-1 bg-gray-800/30 rounded text-[10px] text-gray-300 truncate"
                      style={{ fontFamily: mode === 'role' ? `var(--font-${currentVal})` : `'${currentVal}', sans-serif` }}
                    >
                      The quick brown fox jumps over the lazy dog
                    </div>
                  </div>
                );
              }

              // Render text-transform selector
              if (mapping.property === 'text-transform') {
                const currentVal = transformValues[mapping.token] || mapping.defaultValue || 'none';
                return (
                  <div key={mapping.token} className="space-y-1.5">
                    <label className="text-[10px] font-medium text-gray-400">Text Transform</label>
                    <select
                      value={currentVal}
                      onChange={(e) => handleTransformChange(mapping.token, e.target.value)}
                      className="w-full px-2 py-1.5 text-xs bg-gray-800/60 border border-gray-700/50 rounded-lg text-gray-200 focus:ring-1 focus:ring-purple-500"
                    >
                      {TEXT_TRANSFORM_OPTIONS.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                    <div
                      className="px-2 py-1 bg-gray-800/30 rounded text-[10px] text-gray-300"
                      style={{ textTransform: currentVal as any }}
                    >
                      Sample preview text
                    </div>
                  </div>
                );
              }

              const colorVal = readColor(mapping.token);
              const sliderMeta = SLIDER_TOKEN_MAP[mapping.token];
              const sliderVal = readSlider(mapping.token);

              // Render color picker for color-type properties
              if (colorVal && COLOR_TOKEN_MAP[mapping.token]) {
                return (
                  <ColorPickerField
                    key={mapping.token}
                    label={mapping.property}
                    value={colorVal}
                    onChange={(c) => handleColorChange(mapping.token, c)}
                  />
                );
              }

              // Render slider for numeric properties
              if (sliderMeta && sliderVal !== null) {
                return (
                  <SliderField
                    key={mapping.token}
                    label={mapping.property}
                    value={sliderVal}
                    onChange={(v) => handleSliderChange(mapping.token, v)}
                    min={sliderMeta.min}
                    max={sliderMeta.max}
                    step={sliderMeta.step}
                    unit={sliderMeta.unit}
                  />
                );
              }

              // Fallback: show token info
              return (
                <div key={mapping.token} className="flex items-center justify-between py-1 px-2 bg-gray-800/30 rounded">
                  <span className="text-[9px] text-gray-400">{mapping.property}</span>
                  <code className="text-[8px] text-purple-400">{mapping.token}</code>
                </div>
              );
            })}
          </div>
        </EditorSection>
      ))}
    </div>
  );
}
