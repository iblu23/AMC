import type { ThemeConfig } from '@/types/theme';

export const medicalLuxuryPreset: ThemeConfig = {
    id: 'medical-luxury',
    name: 'Medical Luxury',
    description: 'Premium medical aesthetics theme with warm taupe and refined HSL coordinates',
    version: '2.0.0',
    colors: {
        primary: { h: 30, s: 22, l: 63 },
        primaryForeground: { h: 30, s: 25, l: 15 },
        secondary: { h: 285, s: 35, l: 45 },
        secondaryForeground: { h: 285, s: 10, l: 95 },
        accent: { h: 200, s: 18, l: 92 },
        accentForeground: { h: 200, s: 25, l: 15 },
        warm: { h: 30, s: 18, l: 75 },
        warmForeground: { h: 30, s: 25, l: 15 },
        muted: { h: 30, s: 10, l: 85 },
        mutedForeground: { h: 30, s: 15, l: 45 },
        background: { h: 30, s: 15, l: 95 },
        foreground: { h: 30, s: 25, l: 15 },
        border: { h: 30, s: 12, l: 82 },
        card: { h: 30, s: 18, l: 97 },
        cardForeground: { h: 30, s: 25, l: 15 },
    },
    semantic: {
        success: { h: 145, s: 28, l: 48 },
        successForeground: { h: 145, s: 10, l: 95 },
        warning: { h: 42, s: 48, l: 58 },
        warningForeground: { h: 42, s: 20, l: 20 },
        error: { h: 355, s: 42, l: 54 },
        errorForeground: { h: 355, s: 10, l: 95 },
        info: { h: 210, s: 30, l: 56 },
        infoForeground: { h: 210, s: 10, l: 95 },
    },
    surfaces: {
        baseLayer: {
            color: { h: 30, s: 8, l: 96 },
            opacity: 0.94,
        },
        elevatedPanel: {
            color: { h: 30, s: 10, l: 98 },
            opacity: 0.85,
            blur: 24,
            elevation: 2,
        },
        glassmorphism: {
            color: { h: 0, s: 0, l: 100 },
            opacity: 0.5,
            blur: 24,
            borderOpacity: 0.18,
            saturation: 1.1,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 135,
            stops: [
                { color: { h: 30, s: 15, l: 95 }, position: 0 },
                { color: { h: 30, s: 22, l: 88 }, position: 50 },
                { color: { h: 30, s: 15, l: 95 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 30, s: 18, l: 15 },
        bodyColor: { h: 30, s: 12, l: 28 },
        linkColor: { h: 30, s: 38, l: 48 },
        linkHoverColor: { h: 30, s: 42, l: 38 },
        textShadow: {
            enabled: false,
            color: { h: 0, s: 0, l: 0 },
            x: 0,
            y: 1,
            blur: 2,
        },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 30, s: 10, l: 20 },
            intensity: 0.2,
        },
    },
    components: {
        navbar: {
            background: { h: 30, s: 12, l: 98 },
            backgroundOpacity: 0.88,
            blur: 24,
            text: { h: 30, s: 25, l: 15 },
            borderColor: { h: 30, s: 10, l: 88 },
            borderGlow: true,
            borderGlowColor: { h: 30, s: 22, l: 78 },
        },
        footer: {
            background: { h: 30, s: 18, l: 18 },
            backgroundOpacity: 0.98,
            text: { h: 30, s: 10, l: 90 },
            borderColor: { h: 30, s: 10, l: 28 },
        },
        sidebar: {
            background: { h: 30, s: 10, l: 97 },
            backgroundOpacity: 0.92,
            text: { h: 30, s: 25, l: 15 },
            activeItem: { h: 30, s: 22, l: 63 },
        },
        cards: {
            background: { h: 30, s: 15, l: 98 },
            backgroundOpacity: 0.82,
            text: { h: 30, s: 25, l: 15 },
            borderColor: { h: 30, s: 12, l: 88 },
            borderGlow: true,
            borderGlowColor: { h: 30, s: 22, l: 63 },
            barrierShadow: {
                enabled: true,
                color: { h: 30, s: 22, l: 63 },
                spread: 1,
                blur: 20,
            },
        },
    },
    stateful: {
        hover: {
            brightness: 1.05,
            scale: 1.02,
        },
        active: {
            brightness: 0.95,
            scale: 0.98,
        },
        focus: {
            ringColor: { h: 30, s: 22, l: 63 },
            ringWidth: 2,
            ringOffset: 2,
        },
    },
    premiumBackground: {
        colorLight: { h: 30, s: 15, l: 95 },
        colorMid: { h: 30, s: 22, l: 70 },
        colorDark: { h: 30, s: 25, l: 45 },
        colorWarm: { h: 35, s: 38, l: 65 },
        fallbackGradient: {
            from: { h: 30, s: 15, l: 95 },
            via: { h: 30, s: 22, l: 88 },
            to: { h: 30, s: 15, l: 95 },
        },
        opacity: 0.95,
    },
    visualStyles: {
        containers: {
            fill: {
                type: 'solid',
                solidColor: { h: 30, s: 18, l: 97 },
            },
            glow: {
                enabled: true,
                color: { h: 30, s: 22, l: 63 },
                intensity: 0.15,
                blur: 40,
                spread: 1,
            },
            elevation: {
                enabled: true,
                level: 2,
                color: { h: 30, s: 15, l: 25 },
                intensity: 0.12,
            },
            borderRadius: 16,
            backdropBlur: 24,
        },
        panels: {
            fill: {
                type: 'linear-gradient',
                linearGradient: {
                    angle: 135,
                    stops: [
                        { color: { h: 30, s: 18, l: 98 }, position: 0 },
                        { color: { h: 285, s: 15, l: 95 }, position: 100 },
                    ],
                },
            },
            glow: {
                enabled: true,
                color: { h: 285, s: 35, l: 45 },
                intensity: 0.12,
                blur: 32,
                spread: 0.5,
            },
            elevation: {
                enabled: true,
                level: 3,
                color: { h: 0, s: 0, l: 0 },
                intensity: 0.08,
            },
            borderRadius: 20,
            backdropBlur: 20,
        },
    },
    extendedPalette: {
        // Legacy colors (preserved for compatibility)
        medicalTaupe: { h: 30, s: 22, l: 63 },
        medicalParchment: { h: 30, s: 15, l: 95 },
        deepEbonyTaupe: { h: 30, s: 25, l: 15 },
        royalPlum: { h: 285, s: 35, l: 45 },
        clinicalCalm: { h: 200, s: 18, l: 92 },
        warmBeige: { h: 30, s: 18, l: 75 },
        glassWhite: { h: 0, s: 0, l: 100, a: 0.5 },

        // Comprehensive Beige Scale - Luxury Medical Purple-White-Beige
        beigeRichest: { h: 30, s: 47, l: 64 }, // #CEA277 - Rich golden beige CTAs
        beigeRich: { h: 30, s: 42, l: 70 }, // Warm accents
        beigeMedium: { h: 30, s: 35, l: 78 }, // Borders, dividers
        beigeLight: { h: 30, s: 28, l: 86 }, // Subtle backgrounds
        beigeLightest: { h: 30, s: 22, l: 93 }, // Card backgrounds
        beigePearl: { h: 30, s: 15, l: 97 }, // Primary backgrounds
        beigeIris: { h: 285, s: 18, l: 91 }, // Purple-washed parchment, glass header tint
        beigeCashmere: { h: 315, s: 12, l: 88 }, // Rose-purple junction, hover states
        beigePlum: { h: 310, s: 25, l: 75 }, // Beige-plum bridge
        beigeOrchid: { h: 300, s: 20, l: 82 }, // Elegant highlights
        beigeDeep: { h: 30, s: 38, l: 48 }, // Strong accents
        beigeDark: { h: 28, s: 35, l: 35 }, // Text on light bg
        beigeEbony: { h: 25, s: 32, l: 22 }, // Headlines
    },
};

export const warmSanctuaryPreset: ThemeConfig = {
    id: 'warm-sanctuary',
    name: 'Warm Sanctuary',
    description: 'Cozy wellness environment with layered depth and warm tones',
    version: '2.0.0',
    colors: {
        primary: { h: 35, s: 28, l: 65 },
        primaryForeground: { h: 35, s: 22, l: 18 },
        secondary: { h: 15, s: 35, l: 52 },
        secondaryForeground: { h: 15, s: 10, l: 95 },
        accent: { h: 50, s: 42, l: 68 },
        accentForeground: { h: 50, s: 20, l: 20 },
        warm: { h: 38, s: 38, l: 70 },
        warmForeground: { h: 38, s: 22, l: 20 },
        muted: { h: 35, s: 12, l: 82 },
        mutedForeground: { h: 35, s: 18, l: 42 },
        background: { h: 35, s: 18, l: 94 },
        foreground: { h: 35, s: 22, l: 18 },
        border: { h: 35, s: 15, l: 80 },
        card: { h: 35, s: 20, l: 96 },
        cardForeground: { h: 35, s: 22, l: 18 },
    },
    semantic: {
        success: { h: 140, s: 32, l: 50 },
        successForeground: { h: 140, s: 10, l: 95 },
        warning: { h: 45, s: 52, l: 60 },
        warningForeground: { h: 45, s: 22, l: 18 },
        error: { h: 358, s: 45, l: 56 },
        errorForeground: { h: 358, s: 10, l: 95 },
        info: { h: 205, s: 32, l: 58 },
        infoForeground: { h: 205, s: 10, l: 95 },
    },
    surfaces: {
        baseLayer: {
            color: { h: 35, s: 12, l: 95 },
            opacity: 0.96,
        },
        elevatedPanel: {
            color: { h: 35, s: 15, l: 97 },
            opacity: 0.88,
            blur: 28,
            elevation: 3,
        },
        glassmorphism: {
            color: { h: 38, s: 15, l: 98 },
            opacity: 0.45,
            blur: 28,
            borderOpacity: 0.2,
            saturation: 1.15,
        },
    },
    backgroundEffects: {
        type: 'radial-gradient',
        radialGradient: {
            shape: 'ellipse',
            position: { x: 50, y: 40 },
            stops: [
                { color: { h: 38, s: 25, l: 92 }, position: 0 },
                { color: { h: 35, s: 18, l: 94 }, position: 60 },
                { color: { h: 30, s: 15, l: 95 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 35, s: 20, l: 18 },
        bodyColor: { h: 35, s: 15, l: 30 },
        linkColor: { h: 35, s: 40, l: 50 },
        linkHoverColor: { h: 35, s: 45, l: 40 },
        textShadow: {
            enabled: false,
            color: { h: 0, s: 0, l: 0 },
            x: 0,
            y: 1,
            blur: 2,
        },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 35, s: 12, l: 22 },
            intensity: 0.25,
        },
    },
    components: {
        navbar: {
            background: { h: 35, s: 15, l: 97 },
            backgroundOpacity: 0.9,
            blur: 26,
            text: { h: 35, s: 22, l: 18 },
            borderColor: { h: 35, s: 12, l: 86 },
            borderGlow: true,
            borderGlowColor: { h: 38, s: 28, l: 75 },
        },
        footer: {
            background: { h: 35, s: 20, l: 20 },
            backgroundOpacity: 0.98,
            text: { h: 35, s: 12, l: 88 },
            borderColor: { h: 35, s: 12, l: 30 },
        },
        sidebar: {
            background: { h: 35, s: 12, l: 96 },
            backgroundOpacity: 0.94,
            text: { h: 35, s: 22, l: 18 },
            activeItem: { h: 35, s: 28, l: 65 },
        },
        cards: {
            background: { h: 35, s: 18, l: 97 },
            backgroundOpacity: 0.85,
            text: { h: 35, s: 22, l: 18 },
            borderColor: { h: 35, s: 15, l: 86 },
            borderGlow: true,
            borderGlowColor: { h: 38, s: 28, l: 70 },
            barrierShadow: {
                enabled: true,
                color: { h: 35, s: 25, l: 60 },
                spread: 1.5,
                blur: 24,
            },
        },
    },
    stateful: {
        hover: {
            brightness: 1.06,
            scale: 1.02,
        },
        active: {
            brightness: 0.94,
            scale: 0.98,
        },
        focus: {
            ringColor: { h: 35, s: 28, l: 65 },
            ringWidth: 2,
            ringOffset: 2,
        },
    },
    premiumBackground: {
        colorLight: { h: 35, s: 18, l: 94 },
        colorMid: { h: 38, s: 28, l: 72 },
        colorDark: { h: 35, s: 25, l: 48 },
        colorWarm: { h: 42, s: 38, l: 68 },
        fallbackGradient: {
            from: { h: 35, s: 18, l: 94 },
            via: { h: 38, s: 25, l: 88 },
            to: { h: 35, s: 18, l: 94 },
        },
        opacity: 0.96,
    },
    visualStyles: {
        containers: {
            fill: {
                type: 'solid',
                solidColor: { h: 35, s: 20, l: 96 },
            },
            glow: {
                enabled: true,
                color: { h: 38, s: 28, l: 70 },
                intensity: 0.18,
                blur: 36,
                spread: 1.2,
            },
            elevation: {
                enabled: true,
                level: 2,
                color: { h: 35, s: 18, l: 28 },
                intensity: 0.14,
            },
            borderRadius: 18,
            backdropBlur: 26,
        },
        panels: {
            fill: {
                type: 'radial-gradient',
                radialGradient: {
                    shape: 'ellipse',
                    position: { x: 50, y: 50 },
                    stops: [
                        { color: { h: 38, s: 22, l: 97 }, position: 0 },
                        { color: { h: 35, s: 18, l: 95 }, position: 100 },
                    ],
                },
            },
            glow: {
                enabled: true,
                color: { h: 50, s: 35, l: 65 },
                intensity: 0.15,
                blur: 34,
                spread: 0.8,
            },
            elevation: {
                enabled: true,
                level: 3,
                color: { h: 0, s: 0, l: 0 },
                intensity: 0.1,
            },
            borderRadius: 22,
            backdropBlur: 22,
        },
    },
    extendedPalette: {
        // Legacy colors
        medicalTaupe: { h: 35, s: 28, l: 65 },
        medicalParchment: { h: 35, s: 18, l: 94 },
        deepEbonyTaupe: { h: 35, s: 22, l: 18 },
        royalPlum: { h: 15, s: 35, l: 52 },
        clinicalCalm: { h: 205, s: 22, l: 90 },
        warmBeige: { h: 38, s: 25, l: 78 },
        glassWhite: { h: 38, s: 10, l: 100, a: 0.45 },

        // Warm Sanctuary Beige Scale (warmer hue shift +5°)
        beigeRichest: { h: 35, s: 48, l: 66 },
        beigeRich: { h: 35, s: 43, l: 72 },
        beigeMedium: { h: 35, s: 36, l: 80 },
        beigeLight: { h: 35, s: 30, l: 87 },
        beigeLightest: { h: 35, s: 24, l: 94 },
        beigePearl: { h: 35, s: 16, l: 97 },
        beigeIris: { h: 285, s: 16, l: 91 },
        beigeCashmere: { h: 315, s: 14, l: 88 },
        beigePlum: { h: 315, s: 26, l: 76 },
        beigeOrchid: { h: 305, s: 22, l: 83 },
        beigeDeep: { h: 35, s: 40, l: 50 },
        beigeDark: { h: 33, s: 36, l: 37 },
        beigeEbony: { h: 30, s: 33, l: 24 },
    },
};

export const platinumWellnessPreset: ThemeConfig = {
    id: 'platinum-wellness',
    name: 'Platinum Wellness',
    description: 'Cool, sophisticated medical environment with platinum accents',
    version: '2.0.0',
    colors: {
        primary: { h: 220, s: 8, l: 75 },
        primaryForeground: { h: 220, s: 12, l: 15 },
        secondary: { h: 200, s: 15, l: 88 },
        secondaryForeground: { h: 200, s: 18, l: 20 },
        accent: { h: 210, s: 10, l: 68 },
        accentForeground: { h: 210, s: 15, l: 18 },
        warm: { h: 30, s: 12, l: 82 },
        warmForeground: { h: 30, s: 18, l: 22 },
        muted: { h: 220, s: 6, l: 88 },
        mutedForeground: { h: 220, s: 10, l: 42 },
        background: { h: 220, s: 8, l: 96 },
        foreground: { h: 220, s: 15, l: 15 },
        border: { h: 220, s: 8, l: 84 },
        card: { h: 220, s: 10, l: 98 },
        cardForeground: { h: 220, s: 15, l: 15 },
    },
    semantic: {
        success: { h: 155, s: 25, l: 52 },
        successForeground: { h: 155, s: 8, l: 95 },
        warning: { h: 40, s: 45, l: 60 },
        warningForeground: { h: 40, s: 18, l: 18 },
        error: { h: 352, s: 40, l: 56 },
        errorForeground: { h: 352, s: 8, l: 95 },
        info: { h: 215, s: 28, l: 58 },
        infoForeground: { h: 215, s: 8, l: 95 },
    },
    surfaces: {
        baseLayer: {
            color: { h: 220, s: 6, l: 97 },
            opacity: 0.95,
        },
        elevatedPanel: {
            color: { h: 220, s: 8, l: 99 },
            opacity: 0.86,
            blur: 26,
            elevation: 2,
        },
        glassmorphism: {
            color: { h: 220, s: 5, l: 100 },
            opacity: 0.48,
            blur: 26,
            borderOpacity: 0.16,
            saturation: 1.05,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 150,
            stops: [
                { color: { h: 220, s: 8, l: 96 }, position: 0 },
                { color: { h: 210, s: 10, l: 94 }, position: 50 },
                { color: { h: 220, s: 8, l: 96 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 220, s: 15, l: 15 },
        bodyColor: { h: 220, s: 10, l: 28 },
        linkColor: { h: 215, s: 35, l: 48 },
        linkHoverColor: { h: 215, s: 40, l: 38 },
        textShadow: {
            enabled: false,
            color: { h: 0, s: 0, l: 0 },
            x: 0,
            y: 1,
            blur: 2,
        },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 220, s: 8, l: 20 },
            intensity: 0.2,
        },
    },
    components: {
        navbar: {
            background: { h: 220, s: 8, l: 99 },
            backgroundOpacity: 0.9,
            blur: 28,
            text: { h: 220, s: 15, l: 15 },
            borderColor: { h: 220, s: 8, l: 90 },
            borderGlow: true,
            borderGlowColor: { h: 210, s: 12, l: 80 },
        },
        footer: {
            background: { h: 220, s: 12, l: 18 },
            backgroundOpacity: 0.98,
            text: { h: 220, s: 8, l: 90 },
            borderColor: { h: 220, s: 8, l: 28 },
        },
        sidebar: {
            background: { h: 220, s: 8, l: 98 },
            backgroundOpacity: 0.93,
            text: { h: 220, s: 15, l: 15 },
            activeItem: { h: 220, s: 8, l: 75 },
        },
        cards: {
            background: { h: 220, s: 10, l: 99 },
            backgroundOpacity: 0.84,
            text: { h: 220, s: 15, l: 15 },
            borderColor: { h: 220, s: 8, l: 90 },
            borderGlow: true,
            borderGlowColor: { h: 210, s: 10, l: 75 },
            barrierShadow: {
                enabled: true,
                color: { h: 220, s: 10, l: 70 },
                spread: 0.8,
                blur: 22,
            },
        },
    },
    stateful: {
        hover: {
            brightness: 1.04,
            scale: 1.01,
        },
        active: {
            brightness: 0.96,
            scale: 0.99,
        },
        focus: {
            ringColor: { h: 215, s: 25, l: 65 },
            ringWidth: 2,
            ringOffset: 2,
        },
    },
    premiumBackground: {
        colorLight: { h: 220, s: 8, l: 96 },
        colorMid: { h: 210, s: 12, l: 78 },
        colorDark: { h: 220, s: 15, l: 52 },
        colorWarm: { h: 30, s: 18, l: 75 },
        fallbackGradient: {
            from: { h: 220, s: 8, l: 96 },
            via: { h: 210, s: 10, l: 92 },
            to: { h: 220, s: 8, l: 96 },
        },
        opacity: 0.94,
    },
    visualStyles: {
        containers: {
            fill: {
                type: 'solid',
                solidColor: { h: 220, s: 10, l: 98 },
            },
            glow: {
                enabled: true,
                color: { h: 210, s: 12, l: 75 },
                intensity: 0.13,
                blur: 38,
                spread: 0.9,
            },
            elevation: {
                enabled: true,
                level: 2,
                color: { h: 220, s: 10, l: 25 },
                intensity: 0.11,
            },
            borderRadius: 16,
            backdropBlur: 26,
        },
        panels: {
            fill: {
                type: 'linear-gradient',
                linearGradient: {
                    angle: 140,
                    stops: [
                        { color: { h: 220, s: 10, l: 99 }, position: 0 },
                        { color: { h: 210, s: 12, l: 96 }, position: 100 },
                    ],
                },
            },
            glow: {
                enabled: true,
                color: { h: 215, s: 15, l: 70 },
                intensity: 0.11,
                blur: 32,
                spread: 0.6,
            },
            elevation: {
                enabled: true,
                level: 3,
                color: { h: 0, s: 0, l: 0 },
                intensity: 0.09,
            },
            borderRadius: 20,
            backdropBlur: 24,
        },
    },
    extendedPalette: {
        // Legacy colors
        medicalTaupe: { h: 220, s: 8, l: 75 },
        medicalParchment: { h: 220, s: 8, l: 96 },
        deepEbonyTaupe: { h: 220, s: 15, l: 15 },
        royalPlum: { h: 200, s: 15, l: 88 },
        clinicalCalm: { h: 210, s: 18, l: 92 },
        warmBeige: { h: 30, s: 12, l: 82 },
        glassWhite: { h: 220, s: 5, l: 100, a: 0.48 },

        // Platinum Wellness Beige Scale (cool platinum-beige hybrid)
        beigeRichest: { h: 32, s: 38, l: 68 }, // Cooler beige with hint of warmth
        beigeRich: { h: 32, s: 32, l: 74 },
        beigeMedium: { h: 35, s: 28, l: 82 },
        beigeLight: { h: 38, s: 22, l: 88 },
        beigeLightest: { h: 40, s: 18, l: 94 },
        beigePearl: { h: 42, s: 12, l: 97 },
        beigeIris: { h: 285, s: 14, l: 92 }, // Platinum-iris bridge
        beigeCashmere: { h: 315, s: 10, l: 89 }, // Platinum-cashmere bridge
        beigePlum: { h: 305, s: 20, l: 78 }, // Platinum-plum bridge
        beigeOrchid: { h: 295, s: 16, l: 84 },
        beigeDeep: { h: 30, s: 32, l: 52 },
        beigeDark: { h: 28, s: 28, l: 38 },
        beigeEbony: { h: 25, s: 26, l: 25 },
    },
};

export const medicalAestheticsPresets = [
    medicalLuxuryPreset,
    warmSanctuaryPreset,
    platinumWellnessPreset,
];
