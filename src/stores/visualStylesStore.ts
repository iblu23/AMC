import { logger } from '@/lib/client-logger';
import { create } from 'zustand';
import { persist, subscribeWithSelector } from 'zustand/middleware';
import type { HSLColor } from '@/types/theme';

// ============================================
// Visual Styles & Layout Engine - Zustand Store
// Version 2.0-Luxury
// ============================================

// Typography Scale Ratios
export const TYPOGRAPHY_RATIOS = {
    golden: { name: 'Golden Ratio', value: 1.618 },
    silver: { name: 'Silver Ratio', value: 1.414 },
    majorThird: { name: 'Major Third', value: 1.25 },
    perfectFourth: { name: 'Perfect Fourth', value: 1.333 },
    augmentedFourth: { name: 'Augmented Fourth', value: 1.414 },
    perfectFifth: { name: 'Perfect Fifth', value: 1.5 },
} as const;

// Atomic Section Types
export type SectionType =
    | 'MedicalHero'
    | 'DoctorCarousel'
    | 'BookingGrid'
    | 'ServiceCards'
    | 'TestimonialSlider'
    | 'ProcedureShowcase'
    | 'ContactForm'
    | 'GalleryMosaic';

export interface SectionSettings {
    padding: 'compact' | 'normal' | 'spacious';
    glow: boolean;
    glowIntensity: number;
    columnGap: number;
    rowGap: number;
    maxWidth: 'narrow' | 'medium' | 'wide' | 'full';
    animation: 'none' | 'fade' | 'lift' | 'scale';
}

export interface LayoutSection {
    id: string;
    type: SectionType;
    order: number;
    enabled: boolean;
    settings: SectionSettings;
    nestedIn?: string;
}

// Typography Configuration
export interface TypographyScale {
    baseSize: number;
    scaleRatio: number;
    headingFont: string;
    bodyFont: string;
    kerningH1: number;
    kerningH2: number;
    kerningH3: number;
    kerningBody: number;
    opticalSize: number;
    lineHeight: number;
}

// Animation Configuration
export interface AnimationConfig {
    scrollReveal: {
        enabled: boolean;
        yOffset: number;
        duration: number;
        stiffness: number;
        damping: number;
    };
    hoverStates: {
        cardBgFrom: HSLColor;
        cardBgTo: HSLColor;
        glowColor: HSLColor;
        glowSpread: number;
        transitionDuration: number;
    };
    medicalCursor: {
        enabled: boolean;
        color: HSLColor;
        size: number;
        expandScale: number;
        blurOnHover: number;
    };
}

// Tone of Voice
export type ToneOfVoice = 'clinical' | 'warm';

export interface ToneVoiceDictionary {
    clinical: Record<string, string>;
    warm: Record<string, string>;
}

// Luxury Photo Filter
export interface PhotoFilter {
    enabled: boolean;
    brightness: number;
    saturation: number;
    sepia: number;
    contrast: number;
}

// Developer Escape Hatch
export interface CustomStyles {
    customCSS: string;
    tailwindClasses: string;
    enabled: boolean;
}

// Nesting Guard - Anti-Mud Logic
export interface NestingGuardConfig {
    enabled: boolean;
    shadowReduction: number;
    borderOpacityIncrease: number;
}

// Site Manifest Structure
export interface SiteManifest {
    version: string;
    theme: {
        palette: {
            primary: string;
            text: string;
            medical_white: string;
        };
        effects: {
            glass_blur: string;
            glow_intensity: string;
            radius: string;
        };
        typography: {
            heading_font: string;
            scale_ratio: number;
            kerning: string;
        };
    };
    structure: {
        sections: Array<{
            type: string;
            id: string;
            settings: Record<string, unknown>;
        }>;
    };
}

// Complete Visual Styles State
export interface VisualStylesState {
    // Layout
    sections: LayoutSection[];
    sectionPadding: number;
    columnGap: number;
    nestingGuard: NestingGuardConfig;

    // Typography
    typography: TypographyScale;

    // Animation
    animation: AnimationConfig;

    // Content
    toneOfVoice: ToneOfVoice;
    toneDictionary: ToneVoiceDictionary;

    // Photo Filter
    photoFilter: PhotoFilter;

    // Developer Tools
    customStyles: CustomStyles;

    // Preview Mode
    previewMode: 'desktop' | 'tablet' | 'mobile';
    showGrid: boolean;

    // Actions
    setSections: (sections: LayoutSection[]) => void;
    addSection: (section: LayoutSection) => void;
    removeSection: (id: string) => void;
    updateSection: (id: string, updates: Partial<LayoutSection>) => void;
    reorderSections: (fromIndex: number, toIndex: number) => void;

    setSectionPadding: (padding: number) => void;
    setColumnGap: (gap: number) => void;
    setNestingGuard: (config: Partial<NestingGuardConfig>) => void;

    setTypography: (typography: Partial<TypographyScale>) => void;
    setAnimation: (animation: Partial<AnimationConfig>) => void;
    setToneOfVoice: (tone: ToneOfVoice) => void;
    setPhotoFilter: (filter: Partial<PhotoFilter>) => void;
    setCustomStyles: (styles: Partial<CustomStyles>) => void;

    setPreviewMode: (mode: 'desktop' | 'tablet' | 'mobile') => void;
    setShowGrid: (show: boolean) => void;

    // Computed
    calculateFontSize: (level: number) => number;
    applyNestingGuard: (
        parentElevated: boolean,
        baseBoxShadow: string,
        baseBorderOpacity: number
    ) => { boxShadow: string; borderOpacity: number };

    // Export
    exportManifest: () => SiteManifest;
    importManifest: (manifest: SiteManifest) => void;
    resetToDefaults: () => void;
}

// Default Tone Dictionary
const defaultToneDictionary: ToneVoiceDictionary = {
    clinical: {
        welcome: 'Welcome to our medical facility',
        consultation: 'Schedule a consultation',
        procedures: 'Medical procedures',
        team: 'Our medical team',
        contact: 'Contact our clinic',
        book: 'Book an appointment',
        learn_more: 'View clinical details',
        results: 'Treatment outcomes',
        safety: 'Safety protocols',
        expertise: 'Board-certified specialists',
    },
    warm: {
        welcome: 'Welcome to your wellness journey',
        consultation: "Let's talk about your goals",
        procedures: 'Transformative treatments',
        team: 'Meet your care team',
        contact: "We'd love to hear from you",
        book: 'Begin your transformation',
        learn_more: 'Discover the possibilities',
        results: 'Beautiful transformations',
        safety: 'Your comfort & safety',
        expertise: 'Dedicated wellness experts',
    },
};

// Default State
const defaultState = {
    sections: [
        {
            id: 'main-hero',
            type: 'MedicalHero' as SectionType,
            order: 0,
            enabled: true,
            settings: {
                padding: 'spacious' as const,
                glow: false,
                glowIntensity: 0.4,
                columnGap: 24,
                rowGap: 24,
                maxWidth: 'wide' as const,
                animation: 'lift' as const,
            },
        },
        {
            id: 'services',
            type: 'ServiceCards' as SectionType,
            order: 1,
            enabled: true,
            settings: {
                padding: 'normal' as const,
                glow: true,
                glowIntensity: 0.4,
                columnGap: 24,
                rowGap: 24,
                maxWidth: 'wide' as const,
                animation: 'fade' as const,
            },
        },
        {
            id: 'doctors',
            type: 'DoctorCarousel' as SectionType,
            order: 2,
            enabled: true,
            settings: {
                padding: 'normal' as const,
                glow: false,
                glowIntensity: 0.3,
                columnGap: 32,
                rowGap: 24,
                maxWidth: 'wide' as const,
                animation: 'fade' as const,
            },
        },
        {
            id: 'booking',
            type: 'BookingGrid' as SectionType,
            order: 3,
            enabled: true,
            settings: {
                padding: 'compact' as const,
                glow: false,
                glowIntensity: 0.2,
                columnGap: 16,
                rowGap: 16,
                maxWidth: 'medium' as const,
                animation: 'lift' as const,
            },
        },
    ],
    sectionPadding: 64,
    columnGap: 24,
    nestingGuard: {
        enabled: true,
        shadowReduction: 0.6,
        borderOpacityIncrease: 0.15,
    },
    typography: {
        baseSize: 16,
        scaleRatio: 1.618,
        headingFont: 'Playfair Display',
        bodyFont: 'Inter',
        kerningH1: 0,
        kerningH2: 0,
        kerningH3: 0,
        kerningBody: 0,
        opticalSize: 1,
        lineHeight: 1.6,
    },
    animation: {
        scrollReveal: {
            enabled: true,
            yOffset: 20,
            duration: 0.6,
            stiffness: 100,
            damping: 15,
        },
        hoverStates: {
            cardBgFrom: { h: 30, s: 15, l: 95 },
            cardBgTo: { h: 30, s: 22, l: 63 },
            glowColor: { h: 280, s: 40, l: 65 },
            glowSpread: 20,
            transitionDuration: 0.3,
        },
        medicalCursor: {
            enabled: false,
            color: { h: 280, s: 30, l: 70, a: 0.5 },
            size: 24,
            expandScale: 1.5,
            blurOnHover: 4,
        },
    },
    toneOfVoice: 'warm' as ToneOfVoice,
    toneDictionary: defaultToneDictionary,
    photoFilter: {
        enabled: true,
        brightness: 1.05,
        saturation: 0.9,
        sepia: 0.1,
        contrast: 1.02,
    },
    customStyles: {
        customCSS: '',
        tailwindClasses: '',
        enabled: false,
    },
    previewMode: 'desktop' as const,
    showGrid: false,
};

export const useVisualStylesStore = create<VisualStylesState>()(
    subscribeWithSelector(
        persist(
            (set, get) => ({
                ...defaultState,

                // Section Management
                setSections: (sections) => set({ sections }),

                addSection: (section) =>
                    set((state) => ({
                        sections: [...state.sections, section],
                    })),

                removeSection: (id) =>
                    set((state) => ({
                        sections: state.sections.filter((s) => s.id !== id),
                    })),

                updateSection: (id, updates) =>
                    set((state) => ({
                        sections: state.sections.map((s) =>
                            s.id === id ? { ...s, ...updates } : s
                        ),
                    })),

                reorderSections: (fromIndex, toIndex) =>
                    set((state) => {
                        const newSections = [...state.sections];
                        const [removed] = newSections.splice(fromIndex, 1);
                        newSections.splice(toIndex, 0, removed);
                        return { sections: newSections.map((s, i) => ({ ...s, order: i })) };
                    }),

                // Layout Settings
                setSectionPadding: (padding) => set({ sectionPadding: padding }),
                setColumnGap: (gap) => set({ columnGap: gap }),
                setNestingGuard: (config) =>
                    set((state) => ({
                        nestingGuard: { ...state.nestingGuard, ...config },
                    })),

                // Typography
                setTypography: (typography) =>
                    set((state) => ({
                        typography: { ...state.typography, ...typography },
                    })),

                // Animation
                setAnimation: (animation) =>
                    set((state) => ({
                        animation: {
                            ...state.animation,
                            ...animation,
                            scrollReveal: {
                                ...state.animation.scrollReveal,
                                ...(animation.scrollReveal || {}),
                            },
                            hoverStates: {
                                ...state.animation.hoverStates,
                                ...(animation.hoverStates || {}),
                            },
                            medicalCursor: {
                                ...state.animation.medicalCursor,
                                ...(animation.medicalCursor || {}),
                            },
                        },
                    })),

                // Content
                setToneOfVoice: (tone) => set({ toneOfVoice: tone }),

                // Photo Filter
                setPhotoFilter: (filter) =>
                    set((state) => ({
                        photoFilter: { ...state.photoFilter, ...filter },
                    })),

                // Custom Styles
                setCustomStyles: (styles) =>
                    set((state) => ({
                        customStyles: { ...state.customStyles, ...styles },
                    })),

                // Preview
                setPreviewMode: (mode) => set({ previewMode: mode }),
                setShowGrid: (show) => set({ showGrid: show }),

                // Computed: Typography Scale Engine
                calculateFontSize: (level: number) => {
                    const { baseSize, scaleRatio } = get().typography;
                    return Math.round(baseSize * Math.pow(scaleRatio, level) * 100) / 100;
                },

                // Computed: Nesting Guard - Anti-Mud Logic
                applyNestingGuard: (parentElevated, baseBoxShadow, baseBorderOpacity) => {
                    const { nestingGuard } = get();

                    if (!nestingGuard.enabled || !parentElevated) {
                        return { boxShadow: baseBoxShadow, borderOpacity: baseBorderOpacity };
                    }

                    // Parse and reduce shadow intensity by shadowReduction (60% default)
                    const reducedShadow =
                        baseBoxShadow === 'none'
                            ? 'none'
                            : baseBoxShadow.replace(/rgba?\([^)]+\)/g, (match) => {
                                  const parts = match.match(/[\d.]+/g);
                                  if (parts && parts.length >= 4) {
                                      const alpha =
                                          parseFloat(parts[3]) * (1 - nestingGuard.shadowReduction);
                                      return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${alpha.toFixed(3)})`;
                                  }
                                  return match;
                              });

                    // Increase border opacity for visual clarity
                    const adjustedBorderOpacity = Math.min(
                        1,
                        baseBorderOpacity + nestingGuard.borderOpacityIncrease
                    );

                    return { boxShadow: reducedShadow, borderOpacity: adjustedBorderOpacity };
                },

                // Export Site Manifest
                exportManifest: (): SiteManifest => {
                    const state = get();
                    const { typography, animation, sections } = state;

                    return {
                        version: '2.0-Luxury',
                        theme: {
                            palette: {
                                primary: `hsl(${animation.hoverStates.cardBgTo.h}, ${animation.hoverStates.cardBgTo.s}%, ${animation.hoverStates.cardBgTo.l}%)`,
                                text: 'hsl(30, 25%, 15%)',
                                medical_white: `hsl(${animation.hoverStates.cardBgFrom.h}, ${animation.hoverStates.cardBgFrom.s}%, ${animation.hoverStates.cardBgFrom.l}%)`,
                            },
                            effects: {
                                glass_blur: '24px',
                                glow_intensity: String(animation.hoverStates.glowSpread / 50),
                                radius: '24px',
                            },
                            typography: {
                                heading_font: typography.headingFont,
                                scale_ratio: typography.scaleRatio,
                                kerning: `${typography.kerningH1}em`,
                            },
                        },
                        structure: {
                            sections: sections
                                .filter((s) => s.enabled)
                                .sort((a, b) => a.order - b.order)
                                .map((s) => ({
                                    type: s.type.replace(/([A-Z])/g, ' $1').trim(),
                                    id: s.id,
                                    settings: {
                                        padding: s.settings.padding,
                                        glow: s.settings.glow,
                                        animation: s.settings.animation,
                                    },
                                })),
                        },
                    };
                },

                // Import Manifest
                importManifest: (manifest) => {
                    if (manifest.version !== '2.0-Luxury') {
                        logger.warn('Manifest version mismatch, attempting import anyway');
                    }

                    set((state) => ({
                        typography: {
                            ...state.typography,
                            headingFont: manifest.theme.typography.heading_font,
                            scaleRatio: manifest.theme.typography.scale_ratio,
                            kerningH1: parseFloat(manifest.theme.typography.kerning),
                        },
                    }));
                },

                // Reset
                resetToDefaults: () => set(defaultState),
            }),
            {
                name: 'amc-visual-styles-v2',
                partialize: (state) => ({
                    sections: state.sections,
                    sectionPadding: state.sectionPadding,
                    columnGap: state.columnGap,
                    nestingGuard: state.nestingGuard,
                    typography: state.typography,
                    animation: state.animation,
                    toneOfVoice: state.toneOfVoice,
                    photoFilter: state.photoFilter,
                    customStyles: state.customStyles,
                }),
            }
        )
    )
);

// Selector hooks for performance
export const useTypographyScale = () => useVisualStylesStore((state) => state.typography);
export const useAnimationConfig = () => useVisualStylesStore((state) => state.animation);
export const useSections = () => useVisualStylesStore((state) => state.sections);
export const usePhotoFilter = () => useVisualStylesStore((state) => state.photoFilter);
export const useToneOfVoice = () => useVisualStylesStore((state) => state.toneOfVoice);
