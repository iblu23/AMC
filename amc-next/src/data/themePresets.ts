import type { ThemeConfig, ThemePresetId } from '@/types/theme';

const baseStateful: ThemeConfig['stateful'] = {
    hover: { brightness: 1.1, scale: 1.02 },
    active: { brightness: 0.95, scale: 0.98 },
    focus: { ringColor: { h: 30, s: 22, l: 63 }, ringWidth: 2, ringOffset: 2 },
};

// Default 3D premium background (warm AMC palette)
// Default 3D premium background (warm AMC palette matching Hero bottom)
const basePremiumBg: ThemeConfig['premiumBackground'] = {
    // Amber-50 base (Light)
    colorLight: { h: 48, s: 100, l: 96 },
    // Warm Beige (Mid)
    colorMid: { h: 35, s: 60, l: 85 },
    // Matches colorLight — no purple contrast
    colorDark: { h: 48, s: 100, l: 96 },
    // Golden Amber (Warm Accent)
    colorWarm: { h: 35, s: 80, l: 70 },
    fallbackGradient: {
        from: { h: 35, s: 60, l: 85 },
        via: { h: 40, s: 50, l: 90 },
        to: { h: 48, s: 100, l: 96 }, // Amber-50
    },
    opacity: 0.7,
};

// ── Light (matches existing AMC warm palette) ──
const lightPreset: ThemeConfig = {
    id: 'light',
    name: 'Light',
    description: 'Warm, elegant light theme matching the AMC brand',
    version: '1.0.1',
    colors: {
        primary: { h: 30, s: 22, l: 63 },
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 30, s: 15, l: 88 },
        secondaryForeground: { h: 0, s: 0, l: 0 },
        accent: { h: 25, s: 18, l: 72 },
        accentForeground: { h: 0, s: 0, l: 0 },
        warm: { h: 30, s: 22, l: 63 },
        warmForeground: { h: 0, s: 0, l: 100 },
        muted: { h: 30, s: 10, l: 85 },
        mutedForeground: { h: 0, s: 0, l: 0 },
        background: { h: 30, s: 15, l: 95, a: 0 },
        foreground: { h: 0, s: 0, l: 0 },
        border: { h: 30, s: 18, l: 75 },
        card: { h: 0, s: 0, l: 100, a: 0.5 },
        cardForeground: { h: 0, s: 0, l: 0 },
    },
    semantic: {
        success: { h: 142, s: 71, l: 45 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 38, s: 92, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 84, l: 60 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 217, s: 91, l: 60 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 30, s: 15, l: 95 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.8, blur: 12, elevation: 2 },
        glassmorphism: {
            color: { h: 0, s: 0, l: 100 },
            opacity: 0.2,
            blur: 24,
            borderOpacity: 0.2,
            saturation: 1.2,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 135,
            stops: [
                { color: { h: 30, s: 20, l: 90 }, position: 0 },
                { color: { h: 25, s: 15, l: 93 }, position: 50 },
                { color: { h: 0, s: 0, l: 100 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 0, s: 0, l: 10 },
        bodyColor: { h: 0, s: 0, l: 15 },
        linkColor: { h: 30, s: 22, l: 50 },
        linkHoverColor: { h: 30, s: 30, l: 40 },
        textShadow: { enabled: false, color: { h: 0, s: 0, l: 0 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 0, s: 0, l: 0 },
            intensity: 0.1,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.8,
            blur: 24,
            text: { h: 0, s: 0, l: 10 },
            borderColor: { h: 30, s: 18, l: 85 },
            borderGlow: false,
            borderGlowColor: { h: 30, s: 22, l: 63 },
        },
        footer: {
            background: { h: 30, s: 10, l: 15 },
            backgroundOpacity: 1,
            text: { h: 0, s: 0, l: 90 },
            borderColor: { h: 30, s: 18, l: 30 },
        },
        sidebar: {
            background: { h: 30, s: 10, l: 97 },
            backgroundOpacity: 1,
            text: { h: 0, s: 0, l: 15 },
            activeItem: { h: 30, s: 22, l: 63 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.5,
            text: { h: 0, s: 0, l: 10 },
            borderColor: { h: 30, s: 18, l: 85 },
            borderGlow: false,
            borderGlowColor: { h: 30, s: 22, l: 63 },
            barrierShadow: { enabled: true, color: { h: 30, s: 22, l: 63 }, spread: 0, blur: 40 },
        },
    },
    stateful: baseStateful,
    premiumBackground: basePremiumBg,
    extendedPalette: {
        medicalTaupe: { h: 30, s: 22, l: 63 },
        medicalParchment: { h: 30, s: 15, l: 95 },
        deepEbonyTaupe: { h: 30, s: 25, l: 15 },
        royalPlum: { h: 285, s: 35, l: 45 },
        clinicalCalm: { h: 200, s: 18, l: 92 },
        warmBeige: { h: 30, s: 18, l: 75 },
        glassWhite: { h: 0, s: 0, l: 100, a: 0.5 },
        beigeRichest: { h: 30, s: 47, l: 64 },
        beigeRich: { h: 30, s: 42, l: 70 },
        beigeMedium: { h: 30, s: 35, l: 78 },
        beigeLight: { h: 30, s: 28, l: 86 },
        beigeLightest: { h: 30, s: 22, l: 93 },
        beigePearl: { h: 30, s: 15, l: 97 },
        beigeIris: { h: 285, s: 18, l: 91 },
        beigeCashmere: { h: 315, s: 12, l: 88 },
        beigePlum: { h: 310, s: 25, l: 75 },
        beigeOrchid: { h: 300, s: 20, l: 82 },
        beigeDeep: { h: 30, s: 38, l: 48 },
        beigeDark: { h: 28, s: 35, l: 35 },
        beigeEbony: { h: 25, s: 32, l: 22 },
    },
};

// ── Dark ──
const darkPreset: ThemeConfig = {
    ...lightPreset,
    id: 'dark',
    name: 'Dark',
    description: 'Sophisticated dark theme with warm accents',
    colors: {
        primary: { h: 30, s: 22, l: 63 },
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 30, s: 18, l: 25 },
        secondaryForeground: { h: 0, s: 0, l: 95 },
        accent: { h: 25, s: 22, l: 55 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 30, s: 22, l: 63 },
        warmForeground: { h: 0, s: 0, l: 100 },
        muted: { h: 30, s: 10, l: 25 },
        mutedForeground: { h: 0, s: 0, l: 80 },
        background: { h: 20, s: 14, l: 8, a: 1 },
        foreground: { h: 30, s: 10, l: 90 },
        border: { h: 30, s: 15, l: 25 },
        card: { h: 20, s: 12, l: 12, a: 0.8 },
        cardForeground: { h: 30, s: 10, l: 90 },
    },
    semantic: {
        success: { h: 142, s: 60, l: 50 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 38, s: 80, l: 55 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 72, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 217, s: 80, l: 65 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 20, s: 14, l: 8 }, opacity: 1 },
        elevatedPanel: { color: { h: 20, s: 12, l: 14 }, opacity: 0.9, blur: 16, elevation: 3 },
        glassmorphism: {
            color: { h: 20, s: 10, l: 10 },
            opacity: 0.3,
            blur: 24,
            borderOpacity: 0.1,
            saturation: 1.4,
        },
    },
    backgroundEffects: {
        type: 'radial-gradient',
        radialGradient: {
            shape: 'ellipse',
            position: { x: 30, y: 20 },
            stops: [
                { color: { h: 30, s: 20, l: 15 }, position: 0 },
                { color: { h: 20, s: 14, l: 8 }, position: 70 },
                { color: { h: 15, s: 10, l: 5 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 30, s: 15, l: 92 },
        bodyColor: { h: 30, s: 10, l: 80 },
        linkColor: { h: 30, s: 30, l: 70 },
        linkHoverColor: { h: 30, s: 40, l: 80 },
        textShadow: { enabled: false, color: { h: 0, s: 0, l: 0 }, x: 0, y: 1, blur: 3 },
        barrierEffect: {
            enabled: false,
            type: 'glow',
            color: { h: 30, s: 22, l: 63 },
            intensity: 0.15,
        },
    },
    components: {
        navbar: {
            background: { h: 20, s: 12, l: 10 },
            backgroundOpacity: 0.85,
            blur: 24,
            text: { h: 30, s: 10, l: 90 },
            borderColor: { h: 30, s: 15, l: 20 },
            borderGlow: false,
            borderGlowColor: { h: 30, s: 22, l: 63 },
        },
        footer: {
            background: { h: 20, s: 14, l: 5 },
            backgroundOpacity: 1,
            text: { h: 30, s: 10, l: 80 },
            borderColor: { h: 30, s: 15, l: 20 },
        },
        sidebar: {
            background: { h: 20, s: 12, l: 10 },
            backgroundOpacity: 1,
            text: { h: 30, s: 10, l: 85 },
            activeItem: { h: 30, s: 22, l: 63 },
        },
        cards: {
            background: { h: 20, s: 12, l: 14 },
            backgroundOpacity: 0.8,
            text: { h: 30, s: 10, l: 90 },
            borderColor: { h: 30, s: 15, l: 22 },
            borderGlow: false,
            borderGlowColor: { h: 30, s: 22, l: 63 },
            barrierShadow: { enabled: true, color: { h: 0, s: 0, l: 0 }, spread: 0, blur: 40 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 30, s: 30, l: 70 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 20, s: 12, l: 18 },
        colorMid: { h: 25, s: 18, l: 12 },
        colorDark: { h: 20, s: 14, l: 6 },
        colorWarm: { h: 30, s: 22, l: 20 },
        fallbackGradient: {
            from: { h: 20, s: 14, l: 12 },
            via: { h: 25, s: 12, l: 10 },
            to: { h: 20, s: 14, l: 6 },
        },
        opacity: 0.6,
    },
    extendedPalette: {
        medicalTaupe: { h: 30, s: 22, l: 63 },
        medicalParchment: { h: 30, s: 15, l: 95 },
        deepEbonyTaupe: { h: 30, s: 25, l: 15 },
        royalPlum: { h: 285, s: 35, l: 45 },
        clinicalCalm: { h: 200, s: 18, l: 92 },
        warmBeige: { h: 30, s: 18, l: 75 },
        glassWhite: { h: 0, s: 0, l: 100, a: 0.5 },
        // Dark mode beige (slightly muted)
        beigeRichest: { h: 30, s: 42, l: 58 },
        beigeRich: { h: 30, s: 38, l: 64 },
        beigeMedium: { h: 30, s: 32, l: 70 },
        beigeLight: { h: 30, s: 28, l: 78 },
        beigeLightest: { h: 30, s: 24, l: 86 },
        beigePearl: { h: 30, s: 18, l: 92 },
        beigeIris: { h: 285, s: 15, l: 82 },
        beigeCashmere: { h: 315, s: 10, l: 78 },
        beigePlum: { h: 310, s: 22, l: 68 },
        beigeOrchid: { h: 300, s: 18, l: 75 },
        beigeDeep: { h: 30, s: 35, l: 42 },
        beigeDark: { h: 28, s: 32, l: 30 },
        beigeEbony: { h: 25, s: 28, l: 18 },
    },
};

// ── Midnight ──
const midnightPreset: ThemeConfig = {
    ...darkPreset,
    id: 'midnight',
    name: 'Midnight',
    description: 'Deep blue-black theme with cool undertones',
    colors: {
        primary: { h: 220, s: 60, l: 55 },
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 230, s: 25, l: 20 },
        secondaryForeground: { h: 220, s: 20, l: 90 },
        accent: { h: 200, s: 70, l: 50 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 220, s: 60, l: 55 },
        warmForeground: { h: 0, s: 0, l: 100 },
        muted: { h: 230, s: 15, l: 22 },
        mutedForeground: { h: 220, s: 15, l: 70 },
        background: { h: 230, s: 25, l: 7, a: 1 },
        foreground: { h: 220, s: 15, l: 90 },
        border: { h: 230, s: 20, l: 20 },
        card: { h: 230, s: 22, l: 12, a: 0.8 },
        cardForeground: { h: 220, s: 15, l: 90 },
    },
    semantic: {
        success: { h: 160, s: 60, l: 50 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 45, s: 80, l: 55 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 350, s: 70, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 200, s: 80, l: 60 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 230, s: 25, l: 7 }, opacity: 1 },
        elevatedPanel: { color: { h: 230, s: 22, l: 12 }, opacity: 0.9, blur: 20, elevation: 3 },
        glassmorphism: {
            color: { h: 230, s: 20, l: 10 },
            opacity: 0.25,
            blur: 28,
            borderOpacity: 0.12,
            saturation: 1.5,
        },
    },
    backgroundEffects: {
        type: 'mesh-gradient',
        meshGradient: {
            stops: [
                { color: { h: 230, s: 40, l: 12 }, position: { x: 20, y: 20 } },
                { color: { h: 220, s: 50, l: 15 }, position: { x: 80, y: 30 } },
                { color: { h: 240, s: 30, l: 8 }, position: { x: 50, y: 80 } },
                { color: { h: 200, s: 40, l: 10 }, position: { x: 10, y: 70 } },
            ],
            animated: true,
            speed: 0.5,
        },
    },
    typography: {
        headingColor: { h: 220, s: 20, l: 95 },
        bodyColor: { h: 220, s: 15, l: 80 },
        linkColor: { h: 200, s: 70, l: 60 },
        linkHoverColor: { h: 200, s: 80, l: 70 },
        textShadow: { enabled: true, color: { h: 220, s: 60, l: 55 }, x: 0, y: 0, blur: 8 },
        barrierEffect: {
            enabled: true,
            type: 'glow',
            color: { h: 220, s: 60, l: 55 },
            intensity: 0.2,
        },
    },
    components: {
        navbar: {
            background: { h: 230, s: 22, l: 10 },
            backgroundOpacity: 0.9,
            blur: 28,
            text: { h: 220, s: 15, l: 90 },
            borderColor: { h: 220, s: 30, l: 25 },
            borderGlow: true,
            borderGlowColor: { h: 220, s: 60, l: 55 },
        },
        footer: {
            background: { h: 230, s: 25, l: 5 },
            backgroundOpacity: 1,
            text: { h: 220, s: 15, l: 75 },
            borderColor: { h: 220, s: 25, l: 18 },
        },
        sidebar: {
            background: { h: 230, s: 22, l: 10 },
            backgroundOpacity: 1,
            text: { h: 220, s: 15, l: 85 },
            activeItem: { h: 200, s: 70, l: 50 },
        },
        cards: {
            background: { h: 230, s: 22, l: 12 },
            backgroundOpacity: 0.8,
            text: { h: 220, s: 15, l: 90 },
            borderColor: { h: 220, s: 25, l: 22 },
            borderGlow: true,
            borderGlowColor: { h: 220, s: 60, l: 40 },
            barrierShadow: { enabled: true, color: { h: 220, s: 60, l: 30 }, spread: 2, blur: 30 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 200, s: 70, l: 50 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 230, s: 20, l: 16 },
        colorMid: { h: 220, s: 30, l: 10 },
        colorDark: { h: 230, s: 25, l: 5 },
        colorWarm: { h: 200, s: 35, l: 14 },
        fallbackGradient: {
            from: { h: 230, s: 25, l: 12 },
            via: { h: 220, s: 20, l: 8 },
            to: { h: 230, s: 25, l: 5 },
        },
        opacity: 0.5,
    },
};

// ── Cyberpunk ──
const cyberpunkPreset: ThemeConfig = {
    ...darkPreset,
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Neon-infused dark theme with electric accents',
    colors: {
        primary: { h: 320, s: 80, l: 55 },
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 270, s: 30, l: 15 },
        secondaryForeground: { h: 320, s: 30, l: 90 },
        accent: { h: 170, s: 90, l: 50 },
        accentForeground: { h: 0, s: 0, l: 0 },
        warm: { h: 320, s: 80, l: 55 },
        warmForeground: { h: 0, s: 0, l: 100 },
        muted: { h: 270, s: 15, l: 20 },
        mutedForeground: { h: 320, s: 15, l: 65 },
        background: { h: 270, s: 30, l: 5, a: 1 },
        foreground: { h: 320, s: 10, l: 92 },
        border: { h: 320, s: 40, l: 25 },
        card: { h: 270, s: 25, l: 10, a: 0.85 },
        cardForeground: { h: 320, s: 10, l: 92 },
    },
    semantic: {
        success: { h: 170, s: 90, l: 50 },
        successForeground: { h: 0, s: 0, l: 0 },
        warning: { h: 50, s: 95, l: 55 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 90, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 200, s: 90, l: 55 },
        infoForeground: { h: 0, s: 0, l: 0 },
    },
    surfaces: {
        baseLayer: { color: { h: 270, s: 30, l: 5 }, opacity: 1 },
        elevatedPanel: { color: { h: 270, s: 25, l: 10 }, opacity: 0.9, blur: 20, elevation: 4 },
        glassmorphism: {
            color: { h: 270, s: 30, l: 8 },
            opacity: 0.3,
            blur: 30,
            borderOpacity: 0.15,
            saturation: 1.8,
        },
    },
    backgroundEffects: {
        type: 'mesh-gradient',
        meshGradient: {
            stops: [
                { color: { h: 320, s: 60, l: 10 }, position: { x: 10, y: 10 } },
                { color: { h: 170, s: 50, l: 8 }, position: { x: 90, y: 20 } },
                { color: { h: 270, s: 40, l: 6 }, position: { x: 50, y: 90 } },
                { color: { h: 200, s: 50, l: 8 }, position: { x: 80, y: 70 } },
            ],
            animated: true,
            speed: 0.8,
        },
    },
    typography: {
        headingColor: { h: 320, s: 20, l: 95 },
        bodyColor: { h: 320, s: 10, l: 82 },
        linkColor: { h: 170, s: 90, l: 55 },
        linkHoverColor: { h: 170, s: 95, l: 65 },
        textShadow: { enabled: true, color: { h: 320, s: 80, l: 55 }, x: 0, y: 0, blur: 12 },
        barrierEffect: {
            enabled: true,
            type: 'glow',
            color: { h: 320, s: 80, l: 55 },
            intensity: 0.3,
        },
    },
    components: {
        navbar: {
            background: { h: 270, s: 25, l: 8 },
            backgroundOpacity: 0.9,
            blur: 30,
            text: { h: 320, s: 10, l: 92 },
            borderColor: { h: 320, s: 60, l: 30 },
            borderGlow: true,
            borderGlowColor: { h: 320, s: 80, l: 55 },
        },
        footer: {
            background: { h: 270, s: 30, l: 3 },
            backgroundOpacity: 1,
            text: { h: 320, s: 10, l: 75 },
            borderColor: { h: 320, s: 50, l: 25 },
        },
        sidebar: {
            background: { h: 270, s: 25, l: 8 },
            backgroundOpacity: 1,
            text: { h: 320, s: 10, l: 88 },
            activeItem: { h: 170, s: 90, l: 50 },
        },
        cards: {
            background: { h: 270, s: 25, l: 10 },
            backgroundOpacity: 0.85,
            text: { h: 320, s: 10, l: 92 },
            borderColor: { h: 320, s: 50, l: 30 },
            borderGlow: true,
            borderGlowColor: { h: 320, s: 80, l: 45 },
            barrierShadow: { enabled: true, color: { h: 320, s: 80, l: 35 }, spread: 4, blur: 35 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 170, s: 90, l: 50 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 270, s: 20, l: 14 },
        colorMid: { h: 320, s: 40, l: 8 },
        colorDark: { h: 270, s: 30, l: 4 },
        colorWarm: { h: 170, s: 45, l: 10 },
        fallbackGradient: {
            from: { h: 270, s: 25, l: 10 },
            via: { h: 320, s: 30, l: 7 },
            to: { h: 270, s: 30, l: 4 },
        },
        opacity: 0.55,
    },
};

// ── Royal Wellness (The Premium Aesthetic) ──
// Deep plum primary with warm champagne secondary. Gold-tinted glassmorphism, luxury feel.
const royalWellnessPreset: ThemeConfig = {
    id: 'royal-wellness',
    name: 'Royal Wellness',
    description: 'Premium aesthetic with deep plum and warm champagne — elegant and authoritative',
    version: '1.0.0',
    colors: {
        primary: { h: 280, s: 45, l: 30 }, // Deep Plum / Royal Amethyst
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 38, s: 40, l: 85 }, // Warm Champagne / Soft Sand
        secondaryForeground: { h: 280, s: 30, l: 15 },
        accent: { h: 280, s: 35, l: 60 }, // Soft Purple accent (#A084CA range)
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 40, s: 50, l: 65 }, // Gold-tinted warm
        warmForeground: { h: 280, s: 40, l: 15 },
        muted: { h: 38, s: 15, l: 88 },
        mutedForeground: { h: 280, s: 20, l: 30 },
        background: { h: 280, s: 20, l: 90, a: 0 }, // Light Purple (from primary hue)
        foreground: { h: 280, s: 40, l: 15 }, // Darkest Plum text (#422057)
        border: { h: 40, s: 35, l: 72 }, // Gold-tinted border
        card: { h: 0, s: 0, l: 100, a: 0.6 },
        cardForeground: { h: 280, s: 40, l: 15 },
    },
    semantic: {
        success: { h: 142, s: 55, l: 42 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 40, s: 85, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 70, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 260, s: 60, l: 55 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 38, s: 30, l: 93 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.75, blur: 16, elevation: 2 },
        glassmorphism: {
            color: { h: 40, s: 20, l: 95 },
            opacity: 0.25,
            blur: 28,
            borderOpacity: 0.25,
            saturation: 1.3,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 145,
            stops: [
                { color: { h: 38, s: 28, l: 92 }, position: 0 },
                { color: { h: 35, s: 22, l: 90 }, position: 45 },
                { color: { h: 40, s: 18, l: 95 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 280, s: 35, l: 20 }, // Charcoal Purple headings
        bodyColor: { h: 280, s: 20, l: 25 },
        linkColor: { h: 280, s: 45, l: 35 },
        linkHoverColor: { h: 280, s: 55, l: 28 },
        textShadow: { enabled: false, color: { h: 280, s: 30, l: 20 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: true,
            type: 'shadow',
            color: { h: 280, s: 30, l: 20 },
            intensity: 0.08,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.85,
            blur: 24,
            text: { h: 280, s: 35, l: 20 },
            borderColor: { h: 40, s: 40, l: 75 }, // Gold-tinted 1px border
            borderGlow: true,
            borderGlowColor: { h: 40, s: 50, l: 60 }, // Gold glow
        },
        footer: {
            background: { h: 280, s: 40, l: 15 },
            backgroundOpacity: 1,
            text: { h: 38, s: 30, l: 88 },
            borderColor: { h: 40, s: 35, l: 30 },
        },
        sidebar: {
            background: { h: 38, s: 20, l: 96 },
            backgroundOpacity: 1,
            text: { h: 280, s: 30, l: 20 },
            activeItem: { h: 280, s: 45, l: 30 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.6,
            text: { h: 280, s: 35, l: 18 },
            borderColor: { h: 40, s: 40, l: 75 }, // Gold-tinted thin border
            borderGlow: true,
            borderGlowColor: { h: 40, s: 50, l: 60 }, // Gold glow on panels
            barrierShadow: { enabled: true, color: { h: 280, s: 25, l: 40 }, spread: 0, blur: 35 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 280, s: 45, l: 35 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 38, s: 30, l: 95 }, // Light champagne
        colorMid: { h: 280, s: 25, l: 85 }, // Medium plum
        colorDark: { h: 280, s: 45, l: 35 }, // Deep plum
        colorWarm: { h: 40, s: 50, l: 75 }, // Warm gold
        fallbackGradient: {
            from: { h: 280, s: 20, l: 85 },
            via: { h: 38, s: 25, l: 90 },
            to: { h: 40, s: 20, l: 95 },
        },
        opacity: 0.8,
    },
    extendedPalette: {
        // Legacy warm taupes
        medicalTaupe: { h: 30, s: 22, l: 63 },
        medicalParchment: { h: 30, s: 15, l: 95 },
        deepEbonyTaupe: { h: 30, s: 25, l: 15 },
        royalPlum: { h: 285, s: 35, l: 45 },
        clinicalCalm: { h: 200, s: 18, l: 92 },
        warmBeige: { h: 30, s: 18, l: 75 },
        glassWhite: { h: 0, s: 0, l: 100, a: 0.5 },

        // Comprehensive Beige Scale - Purple-White-Beige Harmony
        beigeRichest: { h: 30, s: 47, l: 64 }, // #CEA277 - Rich golden beige CTAs
        beigeRich: { h: 30, s: 42, l: 70 }, // Warm accents
        beigeMedium: { h: 30, s: 35, l: 78 }, // Borders, dividers
        beigeLight: { h: 30, s: 28, l: 86 }, // Subtle backgrounds
        beigeLightest: { h: 30, s: 22, l: 93 }, // Card backgrounds
        beigePearl: { h: 30, s: 15, l: 97 }, // Primary backgrounds
        beigeIris: { h: 285, s: 18, l: 91 }, // Purple-washed parchment, glass header tint
        beigeCashmere: { h: 315, s: 12, l: 88 }, // Rose-purple junction, hover states
        beigePlum: { h: 310, s: 25, l: 75 }, // Purple-beige bridge
        beigeOrchid: { h: 300, s: 20, l: 82 }, // Elegant highlights
        beigeDeep: { h: 30, s: 38, l: 48 }, // Strong accents
        beigeDark: { h: 28, s: 35, l: 35 }, // Text on light bg
        beigeEbony: { h: 25, s: 32, l: 22 }, // Headlines
    },
};

// ── Clinical Calm (The Trust Aesthetic) ──
// Soft lavender primary with pale parchment secondary. Floating cards, grain texture, low-stress.
const clinicalCalmPreset: ThemeConfig = {
    id: 'clinical-calm',
    name: 'Clinical Calm',
    description:
        'Approachable and clean with soft lavender and pale parchment — low-stress for patients',
    version: '1.0.0',
    colors: {
        primary: { h: 270, s: 30, l: 70 }, // Soft Lavender / Muted Mauve
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 40, s: 25, l: 92 }, // Pale Parchment / Alabaster White-Beige
        secondaryForeground: { h: 270, s: 20, l: 25 },
        accent: { h: 270, s: 25, l: 60 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 270, s: 25, l: 75 },
        warmForeground: { h: 270, s: 30, l: 20 },
        muted: { h: 40, s: 12, l: 90 },
        mutedForeground: { h: 270, s: 15, l: 40 },
        background: { h: 40, s: 20, l: 95, a: 0 }, // Pale parchment base
        foreground: { h: 270, s: 15, l: 18 },
        border: { h: 270, s: 15, l: 85 },
        card: { h: 0, s: 0, l: 100, a: 0.7 },
        cardForeground: { h: 270, s: 15, l: 18 },
    },
    semantic: {
        success: { h: 150, s: 50, l: 45 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 42, s: 75, l: 52 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 60, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 210, s: 55, l: 55 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 40, s: 20, l: 95 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.85, blur: 10, elevation: 1 },
        glassmorphism: {
            color: { h: 0, s: 0, l: 100 },
            opacity: 0.3,
            blur: 16,
            borderOpacity: 0.1,
            saturation: 1.1,
        },
    },
    backgroundEffects: {
        type: 'noise',
        noise: {
            opacity: 0.04, // Subtle grain texture on beige
            scale: 1.5,
            animated: false,
        },
    },
    typography: {
        headingColor: { h: 270, s: 20, l: 22 },
        bodyColor: { h: 270, s: 10, l: 28 },
        linkColor: { h: 270, s: 35, l: 50 },
        linkHoverColor: { h: 270, s: 45, l: 40 },
        textShadow: { enabled: false, color: { h: 270, s: 15, l: 50 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 270, s: 15, l: 50 },
            intensity: 0.05,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.9,
            blur: 20,
            text: { h: 270, s: 20, l: 22 },
            borderColor: { h: 270, s: 15, l: 90 },
            borderGlow: false,
            borderGlowColor: { h: 270, s: 30, l: 70 },
        },
        footer: {
            background: { h: 270, s: 15, l: 25 },
            backgroundOpacity: 1,
            text: { h: 40, s: 20, l: 90 },
            borderColor: { h: 270, s: 15, l: 35 },
        },
        sidebar: {
            background: { h: 40, s: 15, l: 97 },
            backgroundOpacity: 1,
            text: { h: 270, s: 15, l: 25 },
            activeItem: { h: 270, s: 30, l: 65 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.7,
            text: { h: 270, s: 15, l: 18 },
            borderColor: { h: 270, s: 12, l: 90 },
            borderGlow: false,
            borderGlowColor: { h: 270, s: 25, l: 70 },
            // Soft purple drop-shadow at 5% opacity to make cards "float"
            barrierShadow: { enabled: true, color: { h: 270, s: 30, l: 50 }, spread: 0, blur: 30 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 270, s: 30, l: 65 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 0, s: 0, l: 100 },
        colorMid: { h: 40, s: 18, l: 92 },
        colorDark: { h: 0, s: 0, l: 100 },
        colorWarm: { h: 270, s: 18, l: 78 },
        fallbackGradient: {
            from: { h: 40, s: 20, l: 94 },
            via: { h: 270, s: 10, l: 96 },
            to: { h: 0, s: 0, l: 100 },
        },
        opacity: 0.6,
    },
};

// ── Digital Health (The Tech-Forward Aesthetic) ──
// Electric violet primary with cool greige secondary. Neon glow borders, animated mesh gradient.
const digitalHealthPreset: ThemeConfig = {
    id: 'digital-health',
    name: 'Digital Health',
    description: 'Tech-forward with electric violet and cool greige — precision and innovation',
    version: '1.0.0',
    colors: {
        primary: { h: 270, s: 85, l: 55 }, // Electric Violet / Neon Grape
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 30, s: 10, l: 78 }, // Cool Oatmeal / Greige
        secondaryForeground: { h: 270, s: 30, l: 15 },
        accent: { h: 270, s: 70, l: 65 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 270, s: 75, l: 55 },
        warmForeground: { h: 0, s: 0, l: 100 },
        muted: { h: 30, s: 8, l: 82 },
        mutedForeground: { h: 270, s: 15, l: 35 },
        background: { h: 30, s: 8, l: 90, a: 0 }, // Cool greige base
        foreground: { h: 270, s: 20, l: 12 },
        border: { h: 270, s: 25, l: 75 },
        card: { h: 0, s: 0, l: 100, a: 0.55 },
        cardForeground: { h: 270, s: 20, l: 12 },
    },
    semantic: {
        success: { h: 155, s: 70, l: 45 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 45, s: 90, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 80, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 200, s: 85, l: 55 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 30, s: 8, l: 90 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.7, blur: 18, elevation: 2 },
        glassmorphism: {
            color: { h: 270, s: 15, l: 95 },
            opacity: 0.2,
            blur: 24,
            borderOpacity: 0.2,
            saturation: 1.4,
        },
    },
    backgroundEffects: {
        type: 'mesh-gradient',
        meshGradient: {
            stops: [
                { color: { h: 270, s: 30, l: 88 }, position: { x: 15, y: 15 } },
                { color: { h: 280, s: 20, l: 85 }, position: { x: 85, y: 25 } },
                { color: { h: 35, s: 12, l: 90 }, position: { x: 50, y: 85 } },
                { color: { h: 265, s: 25, l: 87 }, position: { x: 20, y: 70 } },
            ],
            animated: true, // Slowly pulses between purple and beige
            speed: 0.4,
        },
    },
    typography: {
        headingColor: { h: 270, s: 30, l: 15 },
        bodyColor: { h: 270, s: 12, l: 22 },
        linkColor: { h: 270, s: 80, l: 50 },
        linkHoverColor: { h: 270, s: 90, l: 60 },
        textShadow: { enabled: false, color: { h: 270, s: 60, l: 50 }, x: 0, y: 0, blur: 6 },
        barrierEffect: {
            enabled: true,
            type: 'glow',
            color: { h: 270, s: 70, l: 55 },
            intensity: 0.12,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.8,
            blur: 24,
            text: { h: 270, s: 25, l: 15 },
            borderColor: { h: 270, s: 50, l: 70 },
            borderGlow: true, // Neon glow purple border
            borderGlowColor: { h: 270, s: 85, l: 55 },
        },
        footer: {
            background: { h: 270, s: 25, l: 12 },
            backgroundOpacity: 1,
            text: { h: 30, s: 10, l: 85 },
            borderColor: { h: 270, s: 40, l: 25 },
        },
        sidebar: {
            background: { h: 30, s: 8, l: 95 },
            backgroundOpacity: 1,
            text: { h: 270, s: 20, l: 18 },
            activeItem: { h: 270, s: 85, l: 55 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.55,
            text: { h: 270, s: 20, l: 12 },
            borderColor: { h: 270, s: 40, l: 75 },
            borderGlow: true, // Neon glow borders for active elements
            borderGlowColor: { h: 270, s: 80, l: 55 },
            barrierShadow: { enabled: true, color: { h: 270, s: 40, l: 45 }, spread: 0, blur: 30 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 270, s: 85, l: 55 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 0, s: 0, l: 98 },
        colorMid: { h: 30, s: 8, l: 85 },
        colorDark: { h: 0, s: 0, l: 98 },
        colorWarm: { h: 270, s: 35, l: 70 },
        fallbackGradient: {
            from: { h: 30, s: 8, l: 88 },
            via: { h: 270, s: 15, l: 90 },
            to: { h: 0, s: 0, l: 98 },
        },
        opacity: 0.6,
    },
};

// ── Holistic Earth (The Organic Aesthetic) ──
// Eggplant primary with desert sand/terracotta secondary. High-contrast sandwich layout, serif feel.
const holisticEarthPreset: ThemeConfig = {
    id: 'holistic-earth',
    name: 'Holistic Earth',
    description: 'Grounded and earthy with eggplant and desert sand — organic and restorative',
    version: '1.0.0',
    colors: {
        primary: { h: 290, s: 35, l: 25 }, // Eggplant / Dried Lavender
        primaryForeground: { h: 35, s: 30, l: 90 }, // Beige text on eggplant
        secondary: { h: 25, s: 45, l: 75 }, // Desert Sand / Terracotta-Beige
        secondaryForeground: { h: 290, s: 30, l: 18 },
        accent: { h: 290, s: 25, l: 50 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 25, s: 40, l: 60 }, // Terracotta warm
        warmForeground: { h: 290, s: 35, l: 15 },
        muted: { h: 25, s: 18, l: 82 },
        mutedForeground: { h: 290, s: 18, l: 35 },
        background: { h: 30, s: 25, l: 90, a: 0 }, // Light sandy base
        foreground: { h: 290, s: 35, l: 15 }, // Deep eggplant text
        border: { h: 25, s: 25, l: 70 },
        card: { h: 35, s: 20, l: 96, a: 0.7 },
        cardForeground: { h: 290, s: 35, l: 15 },
    },
    semantic: {
        success: { h: 140, s: 45, l: 40 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 35, s: 80, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 5, s: 65, l: 50 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 220, s: 50, l: 50 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 30, s: 25, l: 90 }, opacity: 1 },
        elevatedPanel: { color: { h: 35, s: 20, l: 96 }, opacity: 0.9, blur: 8, elevation: 1 },
        glassmorphism: {
            color: { h: 30, s: 15, l: 92 },
            opacity: 0.25,
            blur: 16,
            borderOpacity: 0.15,
            saturation: 1.1,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 180,
            stops: [
                { color: { h: 30, s: 22, l: 88 }, position: 0 },
                { color: { h: 28, s: 25, l: 91 }, position: 50 },
                { color: { h: 32, s: 20, l: 89 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 290, s: 35, l: 18 }, // Deep eggplant headings (high contrast)
        bodyColor: { h: 290, s: 20, l: 22 },
        linkColor: { h: 290, s: 30, l: 35 },
        linkHoverColor: { h: 25, s: 45, l: 45 }, // Terracotta hover
        textShadow: { enabled: false, color: { h: 290, s: 25, l: 20 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: true,
            type: 'shadow',
            color: { h: 290, s: 25, l: 20 },
            intensity: 0.1,
        },
    },
    components: {
        navbar: {
            background: { h: 290, s: 35, l: 15 }, // Deep eggplant navbar (sandwich layout)
            backgroundOpacity: 1,
            blur: 0,
            text: { h: 35, s: 30, l: 90 }, // Beige text
            borderColor: { h: 290, s: 25, l: 25 },
            borderGlow: false,
            borderGlowColor: { h: 290, s: 30, l: 40 },
        },
        footer: {
            background: { h: 290, s: 35, l: 13 }, // Deep eggplant footer (sandwich layout)
            backgroundOpacity: 1,
            text: { h: 35, s: 30, l: 88 }, // Beige text
            borderColor: { h: 290, s: 25, l: 22 },
        },
        sidebar: {
            background: { h: 30, s: 20, l: 93 },
            backgroundOpacity: 1,
            text: { h: 290, s: 30, l: 18 },
            activeItem: { h: 290, s: 35, l: 25 },
        },
        cards: {
            background: { h: 35, s: 20, l: 96 },
            backgroundOpacity: 0.7,
            text: { h: 290, s: 35, l: 15 },
            borderColor: { h: 25, s: 22, l: 72 },
            borderGlow: false,
            borderGlowColor: { h: 290, s: 25, l: 40 },
            // Desaturated dark purple shadows (not black) — "color mixing" logic
            barrierShadow: { enabled: true, color: { h: 290, s: 20, l: 30 }, spread: 0, blur: 25 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 290, s: 35, l: 30 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 30, s: 22, l: 95 },
        colorMid: { h: 25, s: 35, l: 78 },
        colorDark: { h: 30, s: 22, l: 95 },
        colorWarm: { h: 25, s: 40, l: 60 },
        fallbackGradient: {
            from: { h: 30, s: 22, l: 88 },
            via: { h: 28, s: 25, l: 90 },
            to: { h: 32, s: 20, l: 86 },
        },
        opacity: 0.65,
    },
};

// ── The Velvet Suite (Ultra-Premium Concierge) ──
// Midnight Fig (#2D1B33) primary with Silk Chiffon (#E6D5B8) secondary.
// High-contrast zoning, deep floating shadows, gold-leaf thin borders.
const velvetSuitePreset: ThemeConfig = {
    id: 'velvet-suite',
    name: 'The Velvet Suite',
    description: 'Ultra-premium concierge — midnight fig and silk chiffon for VIP environments',
    version: '1.0.0',
    colors: {
        primary: { h: 280, s: 30, l: 15 }, // Midnight Fig #2D1B33
        primaryForeground: { h: 38, s: 40, l: 82 }, // Silk Chiffon text on dark
        secondary: { h: 35, s: 38, l: 80 }, // Silk Chiffon #E6D5B8
        secondaryForeground: { h: 280, s: 30, l: 15 },
        accent: { h: 42, s: 55, l: 55 }, // Gold-Leaf accent
        accentForeground: { h: 280, s: 30, l: 10 },
        warm: { h: 42, s: 50, l: 58 }, // Gold warm
        warmForeground: { h: 280, s: 30, l: 10 },
        muted: { h: 280, s: 12, l: 22 },
        mutedForeground: { h: 35, s: 25, l: 65 },
        background: { h: 280, s: 25, l: 10, a: 1 }, // Deep midnight fig base
        foreground: { h: 35, s: 35, l: 85 }, // Silk chiffon text
        border: { h: 42, s: 45, l: 40 }, // Gold-leaf thin borders
        card: { h: 280, s: 22, l: 14, a: 0.9 },
        cardForeground: { h: 35, s: 35, l: 85 },
    },
    semantic: {
        success: { h: 150, s: 50, l: 45 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 42, s: 80, l: 55 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 60, l: 50 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 220, s: 50, l: 55 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 280, s: 25, l: 10 }, opacity: 1 },
        elevatedPanel: { color: { h: 280, s: 20, l: 16 }, opacity: 0.95, blur: 12, elevation: 4 },
        glassmorphism: {
            color: { h: 280, s: 18, l: 12 },
            opacity: 0.35,
            blur: 20,
            borderOpacity: 0.15,
            saturation: 1.2,
        },
    },
    backgroundEffects: {
        type: 'radial-gradient',
        radialGradient: {
            shape: 'ellipse',
            position: { x: 50, y: 30 },
            stops: [
                { color: { h: 280, s: 22, l: 14 }, position: 0 },
                { color: { h: 280, s: 25, l: 10 }, position: 50 },
                { color: { h: 280, s: 28, l: 6 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 35, s: 40, l: 88 },
        bodyColor: { h: 35, s: 30, l: 78 },
        linkColor: { h: 42, s: 55, l: 60 }, // Gold links
        linkHoverColor: { h: 42, s: 65, l: 70 },
        textShadow: { enabled: false, color: { h: 0, s: 0, l: 0 }, x: 0, y: 1, blur: 3 },
        barrierEffect: {
            enabled: true,
            type: 'glow',
            color: { h: 42, s: 40, l: 45 },
            intensity: 0.1,
        },
    },
    components: {
        navbar: {
            background: { h: 280, s: 30, l: 12 }, // Midnight Fig header (high-contrast zone)
            backgroundOpacity: 1,
            blur: 0,
            text: { h: 35, s: 38, l: 85 },
            borderColor: { h: 42, s: 50, l: 45 }, // Gold-leaf 0.5px border
            borderGlow: true,
            borderGlowColor: { h: 42, s: 55, l: 50 },
        },
        footer: {
            background: { h: 280, s: 28, l: 7 },
            backgroundOpacity: 1,
            text: { h: 35, s: 30, l: 72 },
            borderColor: { h: 42, s: 45, l: 35 },
        },
        sidebar: {
            background: { h: 280, s: 22, l: 12 },
            backgroundOpacity: 1,
            text: { h: 35, s: 30, l: 80 },
            activeItem: { h: 42, s: 55, l: 55 },
        },
        cards: {
            background: { h: 280, s: 22, l: 14 },
            backgroundOpacity: 0.9,
            text: { h: 35, s: 35, l: 85 },
            borderColor: { h: 42, s: 45, l: 40 },
            borderGlow: true,
            borderGlowColor: { h: 42, s: 50, l: 45 },
            // Deep Shadow (0, 20px, 50px) — panels float in dark private space
            barrierShadow: { enabled: true, color: { h: 280, s: 30, l: 5 }, spread: 0, blur: 50 },
        },
    },
    stateful: {
        hover: { brightness: 1.15, scale: 1.02 }, // Slow 0.5s glow feel
        active: { brightness: 0.92, scale: 0.98 },
        focus: { ringColor: { h: 42, s: 55, l: 55 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 280, s: 18, l: 18 },
        colorMid: { h: 280, s: 22, l: 10 },
        colorDark: { h: 280, s: 18, l: 18 },
        colorWarm: { h: 42, s: 35, l: 15 },
        fallbackGradient: {
            from: { h: 280, s: 22, l: 14 },
            via: { h: 280, s: 25, l: 10 },
            to: { h: 280, s: 28, l: 6 },
        },
        opacity: 0.5,
    },
};

// ── Amethyst & Alabaster (The Boutique Spa-Med) ──
// Dusty Amethyst (#8E7AB5) primary with Polished Alabaster (#F9F6F0) secondary.
// Heavy translucency, ethereal mesh gradient, inner-glow "carved stone" borders.
const amethystAlabasterPreset: ThemeConfig = {
    id: 'amethyst-alabaster',
    name: 'Amethyst & Alabaster',
    description:
        'Boutique spa-med with dusty amethyst and polished alabaster — ethereal translucency',
    version: '1.0.0',
    colors: {
        primary: { h: 262, s: 30, l: 60 }, // Dusty Amethyst #8E7AB5
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 40, s: 35, l: 95 }, // Polished Alabaster #F9F6F0
        secondaryForeground: { h: 262, s: 25, l: 25 },
        accent: { h: 262, s: 35, l: 68 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 262, s: 25, l: 65 },
        warmForeground: { h: 0, s: 0, l: 100 },
        muted: { h: 40, s: 15, l: 92 },
        mutedForeground: { h: 262, s: 15, l: 40 },
        background: { h: 40, s: 30, l: 96, a: 0 }, // Polished alabaster base
        foreground: { h: 262, s: 20, l: 18 },
        border: { h: 262, s: 15, l: 88 }, // Inner glow — 10% lighter than bg
        card: { h: 0, s: 0, l: 100, a: 0.5 },
        cardForeground: { h: 262, s: 20, l: 18 },
    },
    semantic: {
        success: { h: 155, s: 45, l: 48 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 40, s: 75, l: 52 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 355, s: 55, l: 52 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 215, s: 55, l: 58 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 40, s: 30, l: 96 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.6, blur: 20, elevation: 1 },
        glassmorphism: {
            color: { h: 0, s: 0, l: 100 },
            opacity: 0.25,
            blur: 20,
            borderOpacity: 0.1,
            saturation: 1.3,
        },
    },
    backgroundEffects: {
        type: 'mesh-gradient',
        meshGradient: {
            stops: [
                { color: { h: 262, s: 20, l: 92 }, position: { x: 20, y: 15 } },
                { color: { h: 40, s: 25, l: 95 }, position: { x: 80, y: 20 } },
                { color: { h: 270, s: 15, l: 94 }, position: { x: 50, y: 80 } },
                { color: { h: 35, s: 30, l: 93 }, position: { x: 15, y: 65 } },
            ],
            animated: true, // Slow ethereal purple-to-beige movement
            speed: 0.3,
        },
    },
    typography: {
        headingColor: { h: 262, s: 22, l: 22 },
        bodyColor: { h: 262, s: 12, l: 28 },
        linkColor: { h: 262, s: 30, l: 50 },
        linkHoverColor: { h: 262, s: 40, l: 42 },
        textShadow: { enabled: false, color: { h: 262, s: 20, l: 50 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 262, s: 15, l: 60 },
            intensity: 0.06,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.5, // Heavy translucency
            blur: 20, // backdrop-filter: blur(20px)
            text: { h: 262, s: 22, l: 22 },
            borderColor: { h: 262, s: 12, l: 92 }, // Inner glow — carved stone look
            borderGlow: false,
            borderGlowColor: { h: 262, s: 25, l: 70 },
        },
        footer: {
            background: { h: 262, s: 18, l: 22 },
            backgroundOpacity: 1,
            text: { h: 40, s: 25, l: 90 },
            borderColor: { h: 262, s: 12, l: 32 },
        },
        sidebar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.5, // Translucent sidebar too
            text: { h: 262, s: 18, l: 25 },
            activeItem: { h: 262, s: 30, l: 60 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.5,
            text: { h: 262, s: 20, l: 18 },
            borderColor: { h: 262, s: 10, l: 92 }, // 1px inner glow border — 10% lighter
            borderGlow: false,
            borderGlowColor: { h: 262, s: 20, l: 75 },
            barrierShadow: { enabled: true, color: { h: 262, s: 15, l: 55 }, spread: 0, blur: 25 },
        },
    },
    stateful: {
        ...baseStateful,
        focus: { ringColor: { h: 262, s: 30, l: 60 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 0, s: 0, l: 100 },
        colorMid: { h: 262, s: 15, l: 92 },
        colorDark: { h: 0, s: 0, l: 100 },
        colorWarm: { h: 262, s: 18, l: 80 },
        fallbackGradient: {
            from: { h: 40, s: 25, l: 95 },
            via: { h: 262, s: 12, l: 94 },
            to: { h: 0, s: 0, l: 100 },
        },
        opacity: 0.55,
    },
};

// ── The Obsidian Orchid (Modern Tech-Luxury) ──
// Royal Tyrian (#66023C) primary with Sahara Dust (#D4C4A8) secondary.
// Metallic sheen gradients on buttons, crisp 2px "horizon line" separator.
const obsidianOrchidPreset: ThemeConfig = {
    id: 'obsidian-orchid',
    name: 'The Obsidian Orchid',
    description: 'Modern tech-luxury with Royal Tyrian and Sahara Dust — surgical precision',
    version: '1.0.0',
    colors: {
        primary: { h: 330, s: 95, l: 20 }, // Royal Tyrian #66023C (red-leaning purple)
        primaryForeground: { h: 35, s: 25, l: 90 },
        secondary: { h: 35, s: 28, l: 73 }, // Sahara Dust #D4C4A8
        secondaryForeground: { h: 330, s: 60, l: 15 },
        accent: { h: 35, s: 35, l: 55 }, // Brushed Bronze accent
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 35, s: 30, l: 60 },
        warmForeground: { h: 330, s: 70, l: 12 },
        muted: { h: 35, s: 15, l: 82 },
        mutedForeground: { h: 330, s: 25, l: 35 },
        background: { h: 35, s: 18, l: 90, a: 0 }, // Light sahara base
        foreground: { h: 330, s: 50, l: 12 }, // Tinted black (purple-mixed, not #000)
        border: { h: 330, s: 70, l: 28 }, // Crisp Tyrian Purple border
        card: { h: 35, s: 15, l: 95, a: 0.7 },
        cardForeground: { h: 330, s: 50, l: 12 },
    },
    semantic: {
        success: { h: 145, s: 55, l: 40 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 38, s: 85, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 75, l: 50 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 210, s: 60, l: 50 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 35, s: 18, l: 90 }, opacity: 1 },
        elevatedPanel: { color: { h: 35, s: 15, l: 95 }, opacity: 0.85, blur: 10, elevation: 2 },
        glassmorphism: {
            color: { h: 35, s: 12, l: 92 },
            opacity: 0.3,
            blur: 16,
            borderOpacity: 0.2,
            saturation: 1.2,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 160,
            stops: [
                { color: { h: 35, s: 16, l: 89 }, position: 0 },
                { color: { h: 33, s: 20, l: 91 }, position: 50 },
                { color: { h: 37, s: 14, l: 88 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 330, s: 55, l: 15 },
        bodyColor: { h: 330, s: 25, l: 20 },
        linkColor: { h: 330, s: 80, l: 25 },
        linkHoverColor: { h: 330, s: 90, l: 32 },
        textShadow: { enabled: false, color: { h: 330, s: 40, l: 15 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: true,
            type: 'shadow',
            color: { h: 330, s: 50, l: 15 },
            intensity: 0.12,
        },
    },
    components: {
        navbar: {
            background: { h: 35, s: 15, l: 95 },
            backgroundOpacity: 0.95,
            blur: 12,
            text: { h: 330, s: 55, l: 15 },
            borderColor: { h: 330, s: 80, l: 25 }, // Crisp 2px Tyrian "horizon line"
            borderGlow: false,
            borderGlowColor: { h: 330, s: 70, l: 30 },
        },
        footer: {
            background: { h: 330, s: 60, l: 12 },
            backgroundOpacity: 1,
            text: { h: 35, s: 25, l: 82 },
            borderColor: { h: 330, s: 70, l: 22 },
        },
        sidebar: {
            background: { h: 35, s: 15, l: 93 },
            backgroundOpacity: 1,
            text: { h: 330, s: 40, l: 18 },
            activeItem: { h: 330, s: 80, l: 25 },
        },
        cards: {
            background: { h: 35, s: 15, l: 95 },
            backgroundOpacity: 0.7,
            text: { h: 330, s: 50, l: 12 },
            borderColor: { h: 330, s: 60, l: 30 }, // Tyrian purple border
            borderGlow: false,
            borderGlowColor: { h: 330, s: 70, l: 28 },
            barrierShadow: { enabled: true, color: { h: 330, s: 30, l: 18 }, spread: 0, blur: 30 },
        },
    },
    stateful: {
        hover: { brightness: 1.12, scale: 1.02 },
        active: { brightness: 0.93, scale: 0.98 },
        focus: { ringColor: { h: 330, s: 80, l: 25 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 35, s: 18, l: 95 },
        colorMid: { h: 35, s: 22, l: 80 },
        colorDark: { h: 35, s: 18, l: 95 },
        colorWarm: { h: 35, s: 30, l: 65 },
        fallbackGradient: {
            from: { h: 35, s: 16, l: 89 },
            via: { h: 33, s: 20, l: 91 },
            to: { h: 37, s: 14, l: 88 },
        },
        opacity: 0.65,
    },
};

// ── Imperial Wellness (The Heritage Trust) ──
// Dark Byzantium (#5D3954) primary with Antique Parchment (#EFDFBB) secondary.
// Typography dominance, vast beige space, double-border framed panels.
const imperialWellnessPreset: ThemeConfig = {
    id: 'imperial-wellness',
    name: 'Imperial Wellness',
    description:
        'Heritage trust with Dark Byzantium and antique parchment — prestigious and timeless',
    version: '1.0.0',
    colors: {
        primary: { h: 310, s: 28, l: 28 }, // Dark Byzantium #5D3954
        primaryForeground: { h: 42, s: 45, l: 88 },
        secondary: { h: 42, s: 50, l: 83 }, // Antique Parchment #EFDFBB
        secondaryForeground: { h: 310, s: 28, l: 20 },
        accent: { h: 310, s: 22, l: 45 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 42, s: 45, l: 70 },
        warmForeground: { h: 310, s: 28, l: 18 },
        muted: { h: 42, s: 20, l: 88 },
        mutedForeground: { h: 310, s: 15, l: 38 },
        background: { h: 42, s: 40, l: 92, a: 0 }, // Vast antique parchment base (80/20 rule)
        foreground: { h: 310, s: 28, l: 18 }, // Tinted black (Byzantium-mixed)
        border: { h: 310, s: 20, l: 55 }, // Purple line for double-border effect
        card: { h: 42, s: 35, l: 95, a: 0.8 },
        cardForeground: { h: 310, s: 28, l: 18 },
    },
    semantic: {
        success: { h: 145, s: 45, l: 42 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 40, s: 75, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 60, l: 48 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 215, s: 50, l: 52 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 42, s: 40, l: 92 }, opacity: 1 },
        elevatedPanel: { color: { h: 42, s: 35, l: 95 }, opacity: 0.9, blur: 6, elevation: 1 },
        glassmorphism: {
            color: { h: 42, s: 25, l: 94 },
            opacity: 0.3,
            blur: 12,
            borderOpacity: 0.15,
            saturation: 1.1,
        },
    },
    backgroundEffects: {
        type: 'solid',
        solidColor: { h: 42, s: 40, l: 92 }, // Vast calming parchment — typography dominance
    },
    typography: {
        headingColor: { h: 310, s: 28, l: 20 },
        bodyColor: { h: 310, s: 15, l: 25 },
        linkColor: { h: 310, s: 25, l: 32 },
        linkHoverColor: { h: 310, s: 35, l: 25 },
        textShadow: { enabled: false, color: { h: 310, s: 20, l: 25 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: true,
            type: 'shadow',
            color: { h: 310, s: 20, l: 25 },
            intensity: 0.08,
        },
    },
    components: {
        navbar: {
            background: { h: 42, s: 35, l: 94 },
            backgroundOpacity: 0.95,
            blur: 8,
            text: { h: 310, s: 28, l: 20 },
            borderColor: { h: 310, s: 22, l: 50 }, // Thin purple line (part of double-border)
            borderGlow: false,
            borderGlowColor: { h: 310, s: 22, l: 45 },
        },
        footer: {
            background: { h: 310, s: 25, l: 18 },
            backgroundOpacity: 1,
            text: { h: 42, s: 40, l: 85 },
            borderColor: { h: 310, s: 20, l: 30 },
        },
        sidebar: {
            background: { h: 42, s: 30, l: 94 },
            backgroundOpacity: 1,
            text: { h: 310, s: 22, l: 22 },
            activeItem: { h: 310, s: 28, l: 28 },
        },
        cards: {
            background: { h: 42, s: 35, l: 95 },
            backgroundOpacity: 0.8,
            text: { h: 310, s: 28, l: 18 },
            borderColor: { h: 310, s: 20, l: 55 }, // Double-border: thin purple + thicker beige
            borderGlow: false,
            borderGlowColor: { h: 42, s: 40, l: 78 },
            // Byzantium-tinted shadow (not black) — brand atmosphere
            barrierShadow: { enabled: true, color: { h: 310, s: 18, l: 25 }, spread: 0, blur: 20 },
        },
    },
    stateful: {
        hover: { brightness: 1.08, scale: 1.01 }, // Subtle, dignified interactions
        active: { brightness: 0.95, scale: 0.99 },
        focus: { ringColor: { h: 310, s: 28, l: 35 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 42, s: 35, l: 95 },
        colorMid: { h: 42, s: 40, l: 85 },
        colorDark: { h: 42, s: 35, l: 95 },
        colorWarm: { h: 42, s: 38, l: 72 },
        fallbackGradient: {
            from: { h: 42, s: 38, l: 90 },
            via: { h: 42, s: 35, l: 92 },
            to: { h: 42, s: 40, l: 88 },
        },
        opacity: 0.6,
    },
};

// ══════════════════════════════════════════════
// LUXURY TIER — Tonal Depth Presets
// ══════════════════════════════════════════════

// ── 9. The Gilded Orchid (High-Fashion Medical) ──
// Primary: Royal Tyrian (#4B0082) — deep saturated violet with reddish undertone
// Secondary: Champagne Dust (#F1E5AC) — pale metallic-leaning beige
// Luxury: Gold hairline dividers, negative-space borders, jewel-in-a-box framing
const gildedOrchidPreset: ThemeConfig = {
    id: 'gilded-orchid',
    name: 'The Gilded Orchid',
    description:
        'High-fashion medical — Royal Tyrian violet with champagne dust and gold hairline dividers',
    version: '1.0.0',
    colors: {
        primary: { h: 275, s: 100, l: 25 }, // Royal Tyrian #4B0082
        primaryForeground: { h: 45, s: 60, l: 88 }, // Champagne text on dark
        secondary: { h: 47, s: 62, l: 81 }, // Champagne Dust #F1E5AC
        secondaryForeground: { h: 275, s: 60, l: 15 },
        accent: { h: 43, s: 65, l: 53 }, // Gold #D4AF37
        accentForeground: { h: 275, s: 80, l: 10 },
        warm: { h: 43, s: 60, l: 55 }, // Gold warm
        warmForeground: { h: 275, s: 70, l: 12 },
        muted: { h: 47, s: 25, l: 88 },
        mutedForeground: { h: 275, s: 30, l: 35 },
        background: { h: 47, s: 50, l: 90, a: 0 }, // Champagne Dust base
        foreground: { h: 275, s: 60, l: 12 }, // Deep Tyrian text
        border: { h: 43, s: 65, l: 53 }, // Gold hairline borders
        card: { h: 0, s: 0, l: 100, a: 0.65 },
        cardForeground: { h: 275, s: 60, l: 12 },
    },
    semantic: {
        success: { h: 145, s: 50, l: 40 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 43, s: 80, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 355, s: 65, l: 50 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 260, s: 55, l: 55 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 47, s: 50, l: 90 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.7, blur: 14, elevation: 2 },
        glassmorphism: {
            color: { h: 47, s: 30, l: 95 },
            opacity: 0.25,
            blur: 24,
            borderOpacity: 0.2,
            saturation: 1.3,
        },
    },
    backgroundEffects: {
        type: 'linear-gradient',
        linearGradient: {
            angle: 135,
            stops: [
                { color: { h: 47, s: 48, l: 89 }, position: 0 },
                { color: { h: 47, s: 55, l: 86 }, position: 40 },
                { color: { h: 47, s: 40, l: 92 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 275, s: 55, l: 15 },
        bodyColor: { h: 275, s: 25, l: 20 },
        linkColor: { h: 43, s: 65, l: 42 }, // Gold links
        linkHoverColor: { h: 43, s: 75, l: 50 },
        textShadow: { enabled: false, color: { h: 275, s: 40, l: 15 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: true,
            type: 'shadow',
            color: { h: 275, s: 40, l: 15 },
            intensity: 0.08,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.88,
            blur: 20,
            text: { h: 275, s: 55, l: 15 },
            borderColor: { h: 43, s: 65, l: 53 }, // Gold hairline bottom border
            borderGlow: true,
            borderGlowColor: { h: 43, s: 60, l: 55 }, // Shimmering gold glow
        },
        footer: {
            background: { h: 275, s: 70, l: 10 },
            backgroundOpacity: 1,
            text: { h: 47, s: 50, l: 85 },
            borderColor: { h: 43, s: 55, l: 40 },
        },
        sidebar: {
            background: { h: 47, s: 40, l: 94 },
            backgroundOpacity: 1,
            text: { h: 275, s: 40, l: 18 },
            activeItem: { h: 275, s: 80, l: 30 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.65,
            text: { h: 275, s: 55, l: 12 },
            borderColor: { h: 43, s: 65, l: 53 }, // Gold 0.5px hairline border
            borderGlow: true,
            borderGlowColor: { h: 43, s: 60, l: 55 },
            // Negative space: wide champagne margins frame purple "jewels"
            barrierShadow: { enabled: true, color: { h: 275, s: 35, l: 20 }, spread: 0, blur: 40 },
        },
    },
    stateful: {
        hover: { brightness: 1.1, scale: 1.02 },
        active: { brightness: 0.94, scale: 0.98 },
        focus: { ringColor: { h: 43, s: 65, l: 53 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 47, s: 45, l: 92 },
        colorMid: { h: 47, s: 55, l: 82 },
        colorDark: { h: 47, s: 45, l: 92 },
        colorWarm: { h: 43, s: 55, l: 60 },
        fallbackGradient: {
            from: { h: 47, s: 48, l: 89 },
            via: { h: 47, s: 55, l: 86 },
            to: { h: 47, s: 40, l: 92 },
        },
        opacity: 0.6,
    },
};

// ── 10. Ethereal Sanctuary (The Silent Luxury) ──
// Primary: Haze Lavender (#967BB6) — desaturated smoky purple
// Secondary: Raw Linen (#EFEBE0) — very light organic beige
// Luxury: Diffusion layers (blur 40px), ink-in-water animated bg, exhaling shadow play
const etherealSanctuaryPreset: ThemeConfig = {
    id: 'ethereal-sanctuary',
    name: 'Ethereal Sanctuary',
    description:
        'Silent luxury — haze lavender with raw linen, frosted glass diffusion and shadow play',
    version: '1.0.0',
    colors: {
        primary: { h: 268, s: 28, l: 60 }, // Haze Lavender #967BB6
        primaryForeground: { h: 0, s: 0, l: 100 },
        secondary: { h: 43, s: 28, l: 92 }, // Raw Linen #EFEBE0
        secondaryForeground: { h: 268, s: 20, l: 22 },
        accent: { h: 268, s: 22, l: 70 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 268, s: 20, l: 68 },
        warmForeground: { h: 268, s: 25, l: 18 },
        muted: { h: 43, s: 12, l: 90 },
        mutedForeground: { h: 268, s: 12, l: 42 },
        background: { h: 43, s: 25, l: 94, a: 0 }, // Raw Linen base
        foreground: { h: 268, s: 18, l: 18 },
        border: { h: 268, s: 12, l: 88 }, // Nearly invisible borders
        card: { h: 0, s: 0, l: 100, a: 0.45 }, // Heavy translucency
        cardForeground: { h: 268, s: 18, l: 18 },
    },
    semantic: {
        success: { h: 155, s: 40, l: 48 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 42, s: 65, l: 52 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 355, s: 50, l: 55 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 215, s: 45, l: 58 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 43, s: 25, l: 94 }, opacity: 1 },
        elevatedPanel: { color: { h: 0, s: 0, l: 100 }, opacity: 0.5, blur: 40, elevation: 1 }, // Diffusion layer blur(40px)
        glassmorphism: {
            color: { h: 0, s: 0, l: 100 },
            opacity: 0.2,
            blur: 40,
            borderOpacity: 0.06,
            saturation: 1.4,
        },
    },
    backgroundEffects: {
        type: 'mesh-gradient',
        meshGradient: {
            stops: [
                { color: { h: 268, s: 18, l: 90 }, position: { x: 25, y: 20 } },
                { color: { h: 43, s: 22, l: 93 }, position: { x: 75, y: 15 } },
                { color: { h: 275, s: 15, l: 88 }, position: { x: 50, y: 75 } },
                { color: { h: 260, s: 20, l: 91 }, position: { x: 15, y: 60 } },
            ],
            animated: true, // Ink-in-water effect at 0.1x speed
            speed: 0.1,
        },
    },
    typography: {
        headingColor: { h: 268, s: 18, l: 22 },
        bodyColor: { h: 268, s: 10, l: 28 },
        linkColor: { h: 268, s: 28, l: 50 },
        linkHoverColor: { h: 268, s: 35, l: 42 },
        textShadow: { enabled: false, color: { h: 268, s: 20, l: 50 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: false,
            type: 'shadow',
            color: { h: 268, s: 15, l: 55 },
            intensity: 0.04,
        },
    },
    components: {
        navbar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.4, // Heavy translucency — frosted glass
            blur: 40, // backdrop-filter: blur(40px)
            text: { h: 268, s: 18, l: 22 },
            borderColor: { h: 268, s: 10, l: 92 },
            borderGlow: false,
            borderGlowColor: { h: 268, s: 20, l: 70 },
        },
        footer: {
            background: { h: 268, s: 15, l: 22 },
            backgroundOpacity: 1,
            text: { h: 43, s: 22, l: 88 },
            borderColor: { h: 268, s: 10, l: 32 },
        },
        sidebar: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.4,
            text: { h: 268, s: 15, l: 25 },
            activeItem: { h: 268, s: 28, l: 60 },
        },
        cards: {
            background: { h: 0, s: 0, l: 100 },
            backgroundOpacity: 0.45,
            text: { h: 268, s: 18, l: 18 },
            borderColor: { h: 268, s: 8, l: 92 },
            borderGlow: false,
            borderGlowColor: { h: 268, s: 15, l: 75 },
            // Shadow Play: large soft purple-tinted shadows, 3% opacity — panels "exhale"
            barrierShadow: { enabled: true, color: { h: 268, s: 25, l: 50 }, spread: 0, blur: 100 },
        },
    },
    stateful: {
        hover: { brightness: 1.06, scale: 1.01 }, // Subtle, serene interactions
        active: { brightness: 0.96, scale: 0.99 },
        focus: { ringColor: { h: 268, s: 28, l: 60 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 43, s: 22, l: 96 },
        colorMid: { h: 268, s: 15, l: 90 },
        colorDark: { h: 43, s: 22, l: 96 },
        colorWarm: { h: 268, s: 15, l: 80 },
        fallbackGradient: {
            from: { h: 43, s: 22, l: 93 },
            via: { h: 268, s: 12, l: 92 },
            to: { h: 0, s: 0, l: 98 },
        },
        opacity: 0.5,
    },
};

// ── 11. The Night Clinic (Modern Noir Exclusivity) ──
// Primary: Blackened Currant (#1E0F1C) — purple so dark it functions as rich black
// Secondary: Desert Bone (#D2B48C) — dry sophisticated high-contrast tan
// Luxury: Matte vs gloss tactile contrast, rim lighting (1px lavender top-border at 40%)
const nightClinicPreset: ThemeConfig = {
    id: 'night-clinic',
    name: 'The Night Clinic',
    description:
        'Modern noir — blackened currant with desert bone, matte/gloss contrast and rim lighting',
    version: '1.0.0',
    colors: {
        primary: { h: 290, s: 32, l: 9 }, // Blackened Currant #1E0F1C
        primaryForeground: { h: 33, s: 35, l: 78 }, // Desert Bone text on dark
        secondary: { h: 33, s: 38, l: 68 }, // Desert Bone #D2B48C
        secondaryForeground: { h: 290, s: 30, l: 8 },
        accent: { h: 280, s: 55, l: 78 }, // Bright Lavender #E0B0FF (rim light accent)
        accentForeground: { h: 290, s: 32, l: 8 },
        warm: { h: 33, s: 35, l: 62 },
        warmForeground: { h: 290, s: 30, l: 6 },
        muted: { h: 290, s: 12, l: 16 },
        mutedForeground: { h: 33, s: 20, l: 58 },
        background: { h: 290, s: 28, l: 7, a: 1 }, // Blackened Currant base (rich black)
        foreground: { h: 33, s: 30, l: 82 }, // Desert Bone text
        border: { h: 280, s: 55, l: 78, a: 0.4 }, // Lavender rim light at 40% opacity
        card: { h: 290, s: 25, l: 11, a: 0.92 }, // Matte dark panels
        cardForeground: { h: 33, s: 30, l: 82 },
    },
    semantic: {
        success: { h: 155, s: 50, l: 48 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 42, s: 75, l: 55 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 65, l: 52 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 210, s: 55, l: 58 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 290, s: 28, l: 7 }, opacity: 1 },
        elevatedPanel: { color: { h: 290, s: 22, l: 12 }, opacity: 0.95, blur: 8, elevation: 4 },
        // Gloss effect: high saturation glassmorphism for buttons/CTAs
        glassmorphism: {
            color: { h: 290, s: 20, l: 15 },
            opacity: 0.4,
            blur: 20,
            borderOpacity: 0.15,
            saturation: 1.6,
        },
    },
    backgroundEffects: {
        type: 'radial-gradient',
        radialGradient: {
            shape: 'ellipse',
            position: { x: 40, y: 25 },
            stops: [
                { color: { h: 290, s: 25, l: 12 }, position: 0 },
                { color: { h: 290, s: 28, l: 7 }, position: 55 },
                { color: { h: 290, s: 30, l: 4 }, position: 100 },
            ],
        },
    },
    typography: {
        headingColor: { h: 33, s: 35, l: 85 }, // Desert Bone headings — high contrast on dark
        bodyColor: { h: 33, s: 25, l: 72 },
        linkColor: { h: 280, s: 55, l: 75 }, // Lavender links
        linkHoverColor: { h: 280, s: 65, l: 82 },
        textShadow: { enabled: false, color: { h: 0, s: 0, l: 0 }, x: 0, y: 1, blur: 3 },
        barrierEffect: {
            enabled: true,
            type: 'glow',
            color: { h: 280, s: 40, l: 60 },
            intensity: 0.1,
        },
    },
    components: {
        navbar: {
            background: { h: 290, s: 28, l: 9 }, // Matte dark navbar
            backgroundOpacity: 1,
            blur: 0,
            text: { h: 33, s: 30, l: 80 },
            borderColor: { h: 280, s: 55, l: 78 }, // Lavender rim light 1px top-border at 40%
            borderGlow: true,
            borderGlowColor: { h: 280, s: 55, l: 78 },
        },
        footer: {
            background: { h: 290, s: 30, l: 5 },
            backgroundOpacity: 1,
            text: { h: 33, s: 25, l: 68 },
            borderColor: { h: 280, s: 40, l: 60, a: 0.4 },
        },
        sidebar: {
            background: { h: 290, s: 22, l: 10 },
            backgroundOpacity: 1,
            text: { h: 33, s: 25, l: 75 },
            activeItem: { h: 280, s: 55, l: 70 },
        },
        cards: {
            background: { h: 290, s: 25, l: 11 },
            backgroundOpacity: 0.92,
            text: { h: 33, s: 30, l: 82 },
            borderColor: { h: 280, s: 55, l: 78 }, // Rim lighting: 1px lavender top-border at 40%
            borderGlow: true,
            borderGlowColor: { h: 280, s: 50, l: 72 },
            barrierShadow: { enabled: true, color: { h: 290, s: 30, l: 3 }, spread: 0, blur: 45 },
        },
    },
    stateful: {
        hover: { brightness: 1.18, scale: 1.02 }, // Higher contrast for dark backgrounds
        active: { brightness: 0.9, scale: 0.98 },
        focus: { ringColor: { h: 280, s: 55, l: 70 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 290, s: 18, l: 16 },
        colorMid: { h: 290, s: 25, l: 9 },
        colorDark: { h: 290, s: 18, l: 16 },
        colorWarm: { h: 33, s: 20, l: 12 },
        fallbackGradient: {
            from: { h: 290, s: 25, l: 12 },
            via: { h: 290, s: 28, l: 7 },
            to: { h: 290, s: 30, l: 4 },
        },
        opacity: 0.55,
    },
};

// ── 12. Imperial Silk (The Heritage Elite) ──
// Primary: Byzantine Plum (#5D3954) — muted professional historic purple
// Secondary: Antique Lace (#FFF5E1) — warm comforting prestigious off-white/beige
// Luxury: Monogram watermark textures (2% opacity), double-stroke card borders
const imperialSilkPreset: ThemeConfig = {
    id: 'imperial-silk',
    name: 'Imperial Silk',
    description:
        'Heritage elite — Byzantine plum with antique lace, double-stroke borders and monogram textures',
    version: '1.0.0',
    colors: {
        primary: { h: 310, s: 28, l: 28 }, // Byzantine Plum #5D3954
        primaryForeground: { h: 42, s: 50, l: 90 },
        secondary: { h: 42, s: 100, l: 94 }, // Antique Lace #FFF5E1
        secondaryForeground: { h: 310, s: 28, l: 20 },
        accent: { h: 310, s: 22, l: 45 },
        accentForeground: { h: 0, s: 0, l: 100 },
        warm: { h: 42, s: 50, l: 72 },
        warmForeground: { h: 310, s: 28, l: 16 },
        muted: { h: 42, s: 30, l: 90 },
        mutedForeground: { h: 310, s: 15, l: 38 },
        background: { h: 42, s: 80, l: 95, a: 0 }, // Antique Lace base
        foreground: { h: 310, s: 28, l: 16 }, // Byzantine Plum text
        border: { h: 310, s: 20, l: 55 }, // Purple line for double-stroke
        card: { h: 42, s: 60, l: 97, a: 0.85 },
        cardForeground: { h: 310, s: 28, l: 16 },
    },
    semantic: {
        success: { h: 145, s: 42, l: 42 },
        successForeground: { h: 0, s: 0, l: 100 },
        warning: { h: 40, s: 72, l: 50 },
        warningForeground: { h: 0, s: 0, l: 0 },
        error: { h: 0, s: 58, l: 48 },
        errorForeground: { h: 0, s: 0, l: 100 },
        info: { h: 215, s: 48, l: 52 },
        infoForeground: { h: 0, s: 0, l: 100 },
    },
    surfaces: {
        baseLayer: { color: { h: 42, s: 80, l: 95 }, opacity: 1 },
        elevatedPanel: { color: { h: 42, s: 60, l: 97 }, opacity: 0.92, blur: 6, elevation: 1 },
        glassmorphism: {
            color: { h: 42, s: 40, l: 96 },
            opacity: 0.3,
            blur: 12,
            borderOpacity: 0.15,
            saturation: 1.1,
        },
    },
    backgroundEffects: {
        type: 'solid',
        solidColor: { h: 42, s: 80, l: 95 }, // Vast antique lace — typography dominance
    },
    typography: {
        headingColor: { h: 310, s: 28, l: 20 },
        bodyColor: { h: 310, s: 15, l: 25 },
        linkColor: { h: 310, s: 25, l: 32 },
        linkHoverColor: { h: 310, s: 35, l: 25 },
        textShadow: { enabled: false, color: { h: 310, s: 20, l: 25 }, x: 0, y: 1, blur: 2 },
        barrierEffect: {
            enabled: true,
            type: 'shadow',
            color: { h: 310, s: 20, l: 25 },
            intensity: 0.06,
        },
    },
    components: {
        navbar: {
            background: { h: 42, s: 55, l: 96 },
            backgroundOpacity: 0.96,
            blur: 8,
            text: { h: 310, s: 28, l: 20 },
            borderColor: { h: 310, s: 22, l: 50 },
            borderGlow: false,
            borderGlowColor: { h: 310, s: 22, l: 45 },
        },
        footer: {
            background: { h: 310, s: 25, l: 18 },
            backgroundOpacity: 1,
            text: { h: 42, s: 45, l: 88 },
            borderColor: { h: 310, s: 20, l: 30 },
        },
        sidebar: {
            background: { h: 42, s: 45, l: 96 },
            backgroundOpacity: 1,
            text: { h: 310, s: 22, l: 22 },
            activeItem: { h: 310, s: 28, l: 28 },
        },
        cards: {
            background: { h: 42, s: 60, l: 97 },
            backgroundOpacity: 0.85,
            text: { h: 310, s: 28, l: 16 },
            borderColor: { h: 310, s: 20, l: 55 }, // Double-stroke: outer 1px beige + inner 4px purple gap
            borderGlow: false,
            borderGlowColor: { h: 42, s: 50, l: 80 },
            // Byzantine-tinted shadow — brand atmosphere
            barrierShadow: { enabled: true, color: { h: 310, s: 18, l: 25 }, spread: 0, blur: 22 },
        },
    },
    stateful: {
        hover: { brightness: 1.06, scale: 1.01 }, // Subtle, dignified interactions
        active: { brightness: 0.95, scale: 0.99 },
        focus: { ringColor: { h: 310, s: 28, l: 35 }, ringWidth: 2, ringOffset: 2 },
    },
    premiumBackground: {
        colorLight: { h: 42, s: 60, l: 97 },
        colorMid: { h: 42, s: 50, l: 88 },
        colorDark: { h: 42, s: 60, l: 97 },
        colorWarm: { h: 42, s: 42, l: 75 },
        fallbackGradient: {
            from: { h: 42, s: 70, l: 93 },
            via: { h: 42, s: 55, l: 95 },
            to: { h: 42, s: 80, l: 91 },
        },
        opacity: 0.6,
    },
};

export const themePresets: Record<ThemePresetId, ThemeConfig> = {
    light: lightPreset,
    dark: darkPreset,
    midnight: midnightPreset,
    cyberpunk: cyberpunkPreset,
    'royal-wellness': royalWellnessPreset,
    'clinical-calm': clinicalCalmPreset,
    'digital-health': digitalHealthPreset,
    'holistic-earth': holisticEarthPreset,
    'velvet-suite': velvetSuitePreset,
    'amethyst-alabaster': amethystAlabasterPreset,
    'obsidian-orchid': obsidianOrchidPreset,
    'imperial-wellness': imperialWellnessPreset,
    'gilded-orchid': gildedOrchidPreset,
    'ethereal-sanctuary': etherealSanctuaryPreset,
    'night-clinic': nightClinicPreset,
    'imperial-silk': imperialSilkPreset,
};

export const presetList: Array<{ id: ThemePresetId; name: string; description: string }> = [
    { id: 'light', name: 'Light', description: 'Warm, elegant light theme' },
    { id: 'dark', name: 'Dark', description: 'Sophisticated dark theme' },
    { id: 'midnight', name: 'Midnight', description: 'Deep blue-black theme' },
    { id: 'cyberpunk', name: 'Cyberpunk', description: 'Neon-infused dark theme' },
    {
        id: 'royal-wellness',
        name: 'Royal Wellness',
        description: 'Premium plum & champagne aesthetic',
    },
    {
        id: 'clinical-calm',
        name: 'Clinical Calm',
        description: 'Approachable lavender & parchment',
    },
    { id: 'digital-health', name: 'Digital Health', description: 'Tech-forward violet & greige' },
    { id: 'holistic-earth', name: 'Holistic Earth', description: 'Earthy eggplant & desert sand' },
    {
        id: 'velvet-suite',
        name: 'The Velvet Suite',
        description: 'Ultra-premium midnight fig & silk chiffon',
    },
    {
        id: 'amethyst-alabaster',
        name: 'Amethyst & Alabaster',
        description: 'Ethereal spa-med translucency',
    },
    {
        id: 'obsidian-orchid',
        name: 'The Obsidian Orchid',
        description: 'Tech-luxury Royal Tyrian & Sahara Dust',
    },
    {
        id: 'imperial-wellness',
        name: 'Imperial Wellness',
        description: 'Heritage Byzantium & antique parchment',
    },
    {
        id: 'gilded-orchid',
        name: 'The Gilded Orchid',
        description: 'High-fashion Royal Tyrian & champagne dust',
    },
    {
        id: 'ethereal-sanctuary',
        name: 'Ethereal Sanctuary',
        description: 'Silent luxury — haze lavender & raw linen',
    },
    {
        id: 'night-clinic',
        name: 'The Night Clinic',
        description: 'Modern noir — blackened currant & desert bone',
    },
    {
        id: 'imperial-silk',
        name: 'Imperial Silk',
        description: 'Heritage elite — Byzantine plum & antique lace',
    },
];

export function getDefaultTheme(): ThemeConfig {
    return structuredClone(royalWellnessPreset);
}
