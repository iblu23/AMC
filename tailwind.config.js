/**
 * Safari-compatible color helper: when Tailwind needs an opacity modifier (e.g. bg-primary/20),
 * it calls the function with { opacityValue }. We output rgba(var(--x-rgb), alpha) which uses
 * comma syntax that works in Safari 13+. Without opacity, we return the full hsl() fallback.
 */
function withAlpha(rgbVar, fallback) {
    return ({ opacityValue }) => {
        if (opacityValue !== undefined) {
            return `rgba(var(${rgbVar}), ${opacityValue})`;
        }
        return fallback;
    };
}

/** @type {import('tailwindcss').Config} */
export default {
    // `./index.html` was removed (no longer exists at repo root); scanning it
    // forced Tailwind to re-open the file watcher tree on every build.
    // `./src/styles/**/*.css` is required so Tailwind also picks up @apply
    // usage inside our modular CSS layer (base/components/utilities/responsive
    // + the deferred layers produced by the 2026-04-19 critical-path split).
    content: ['./src/**/*.{js,ts,jsx,tsx}', './src/styles/**/*.css'],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                // Safari-compatible: use rgba() with comma syntax for opacity modifiers.
                // hsl(var(--x) / alpha) breaks in Safari 13-15; rgba(R,G,B,alpha) works everywhere.
                border: withAlpha('--border-rgb', 'hsl(var(--border))'),
                background: withAlpha('--background-rgb', 'hsl(var(--background))'),
                foreground: withAlpha('--foreground-rgb', 'hsl(var(--foreground))'),
                primary: {
                    DEFAULT: withAlpha('--primary-rgb', 'hsl(var(--primary))'),
                    foreground: withAlpha(
                        '--primary-foreground-rgb',
                        'hsl(var(--primary-foreground))'
                    ),
                },
                secondary: {
                    DEFAULT: withAlpha('--secondary-rgb', 'hsl(var(--secondary))'),
                    foreground: withAlpha(
                        '--secondary-foreground-rgb',
                        'hsl(var(--secondary-foreground))'
                    ),
                },
                muted: {
                    DEFAULT: withAlpha('--muted-rgb', 'hsl(var(--muted))'),
                    foreground: withAlpha('--muted-foreground-rgb', 'hsl(var(--muted-foreground))'),
                },
                accent: {
                    DEFAULT: withAlpha('--accent-rgb', 'hsl(var(--accent))'),
                    foreground: withAlpha(
                        '--accent-foreground-rgb',
                        'hsl(var(--accent-foreground))'
                    ),
                },
                card: {
                    DEFAULT: withAlpha('--card-rgb', 'hsl(var(--card))'),
                    foreground: withAlpha('--card-foreground-rgb', 'hsl(var(--card-foreground))'),
                },
                warm: {
                    DEFAULT: withAlpha('--warm-rgb', 'hsl(var(--warm))'),
                    foreground: withAlpha('--warm-foreground-rgb', 'hsl(var(--warm-foreground))'),
                },
                // Comprehensive Beige Scale - Luxury Medical Purple-White-Beige Palette
                beige: {
                    richest: withAlpha('--beige-richest-rgb', 'hsl(var(--beige-richest))'), // #CEA277 - Rich golden
                    rich: withAlpha('--beige-rich-rgb', 'hsl(var(--beige-rich))'), // Warm accents
                    medium: withAlpha('--beige-medium-rgb', 'hsl(var(--beige-medium))'), // Borders
                    light: withAlpha('--beige-light-rgb', 'hsl(var(--beige-light))'), // Subtle bg
                    lightest: withAlpha('--beige-lightest-rgb', 'hsl(var(--beige-lightest))'), // Cards
                    pearl: withAlpha('--beige-pearl-rgb', 'hsl(var(--beige-pearl))'), // Primary bg
                    plum: withAlpha('--beige-plum-rgb', 'hsl(var(--beige-plum))'), // Purple bridge
                    orchid: withAlpha('--beige-orchid-rgb', 'hsl(var(--beige-orchid))'), // Elegant
                    deep: withAlpha('--beige-deep-rgb', 'hsl(var(--beige-deep))'), // Strong accent
                    dark: withAlpha('--beige-dark-rgb', 'hsl(var(--beige-dark))'), // Text
                    ebony: withAlpha('--beige-ebony-rgb', 'hsl(var(--beige-ebony))'), // Headlines
                },
            },
            fontFamily: {
                sans: ['var(--font-body)', 'sans-serif'],
                serif: ['var(--font-heading)', 'serif'],
                display: ['var(--font-heading)', 'serif'],
                script: ['var(--font-heading)', 'serif'],
                'script-alt': ['var(--font-accent)', 'serif'],
            },
            fontSize: {
                xs: ['0.75rem', { lineHeight: '1rem' }],
                sm: ['0.875rem', { lineHeight: '1.25rem' }],
                base: ['1rem', { lineHeight: '1.5rem' }],
                lg: ['1.125rem', { lineHeight: '1.75rem' }],
                xl: ['1.25rem', { lineHeight: '1.75rem' }],
                '2xl': ['1.5rem', { lineHeight: '2rem' }],
                '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
                '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
                '5xl': ['3rem', { lineHeight: '1.1' }],
                '6xl': ['3.75rem', { lineHeight: '1.1' }],
                '7xl': ['4.5rem', { lineHeight: '1.1' }],
                '8xl': ['6rem', { lineHeight: '1.1' }],
                '9xl': ['8rem', { lineHeight: '1.1' }],
                'mobile-xs': ['clamp(15px, 4vw, 16px)', { lineHeight: '1.5' }],
                'mobile-base': ['clamp(16px, 4.5vw, 17px)', { lineHeight: '1.6' }],
                'mobile-lg': ['clamp(18px, 5vw, 19px)', { lineHeight: '1.6' }],
                'mobile-xl': ['clamp(20px, 5.5vw, 22px)', { lineHeight: '1.4' }],
            },
            spacing: {
                18: '4.5rem',
                88: '22rem',
                128: '32rem',
                144: '36rem',
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-in-out',
                'slide-up': 'slideUp 0.6s ease-out',
                'scale-in': 'scaleIn 0.4s ease-out',
                float: 'float 6s ease-in-out infinite',
                scroll: 'scroll 2s ease-in-out infinite',
                gradient: 'gradient 8s linear infinite',
                'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'bounce-slow': 'bounce 3s infinite',
                'spin-slow': 'spin 3s linear infinite',
            },
            transitionDuration: {
                'motion-micro-fast': 'var(--motion-duration-micro-fast)',
                'motion-micro': 'var(--motion-duration-micro)',
                'motion-micro-slow': 'var(--motion-duration-micro-slow)',
                'motion-reveal-fast': 'var(--motion-duration-reveal-fast)',
                'motion-reveal': 'var(--motion-duration-reveal)',
                'motion-reveal-slow': 'var(--motion-duration-reveal-slow)',
            },
            transitionTimingFunction: {
                'motion-standard': 'var(--motion-ease-standard)',
                'motion-entrance': 'var(--motion-ease-entrance)',
            },
            keyframes: {
                fadeIn: {
                    from: {
                        opacity: '0',
                        transform: 'translateY(10px)',
                    },
                    to: {
                        opacity: '1',
                        transform: 'translateY(0)',
                    },
                },
                slideUp: {
                    from: {
                        opacity: '0',
                        transform: 'translateY(30px)',
                    },
                    to: {
                        opacity: '1',
                        transform: 'translateY(0)',
                    },
                },
                scaleIn: {
                    from: {
                        opacity: '0',
                        transform: 'scale(0.9)',
                    },
                    to: {
                        opacity: '1',
                        transform: 'scale(1)',
                    },
                },
                float: {
                    '0%, 100%': { transform: 'translateY(0px)' },
                    '50%': { transform: 'translateY(-20px)' },
                },
                scroll: {
                    '0%': {
                        transform: 'translateY(0px)',
                        opacity: '0',
                    },
                    '50%': {
                        transform: 'translateY(12px)',
                        opacity: '1',
                    },
                    '100%': {
                        transform: 'translateY(24px)',
                        opacity: '0',
                    },
                },
                gradient: {
                    '0%, 100%': {
                        'background-size': '200% 200%',
                        'background-position': 'left center',
                    },
                    '50%': {
                        'background-size': '200% 200%',
                        'background-position': 'right center',
                    },
                },
            },
            backdropBlur: {
                xs: '2px',
            },
            backdropBrightness: {
                25: '.25',
                175: '1.75',
            },
            borderRadius: {
                '4xl': '2rem',
                '5xl': '2.5rem',
            },
            boxShadow: {
                '3xl': '0 35px 60px -15px rgba(0, 0, 0, 0.3)',
                '4xl': '0 45px 100px -20px rgba(0, 0, 0, 0.25)',
                'inner-lg': 'inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)',
                primary: '0 10px 40px -10px rgba(var(--primary-rgb), 0.4)',
                accent: '0 10px 40px -10px rgba(var(--accent-rgb), 0.4)',
                warm: '0 10px 40px -10px rgba(var(--warm-rgb), 0.4)',
            },
            gradientColorStops: {
                'primary-start': 'hsl(var(--primary))',
                'primary-end': 'rgba(var(--primary-rgb), 0.8)',
                'accent-start': 'hsl(var(--accent))',
                'accent-end': 'rgba(var(--accent-rgb), 0.8)',
                'warm-start': 'hsl(var(--warm))',
                'warm-end': 'rgba(var(--warm-rgb), 0.8)',
            },
            screens: {
                xs: '475px',
                mobile: { raw: '(max-width: 768px)' },
                tablet: { raw: '(min-width: 640px) and (max-width: 1023px)' },
                'ipad-portrait': {
                    raw: '(min-width: 768px) and (max-width: 1024px) and (orientation: portrait)',
                },
                'ipad-landscape': {
                    raw: '(min-width: 1024px) and (max-width: 1366px) and (orientation: landscape)',
                },
                touch: { raw: '(hover: none) and (pointer: coarse)' },
                'fine-pointer': { raw: '(hover: hover) and (pointer: fine)' },
                'reduced-motion': { raw: '(prefers-reduced-motion: reduce)' },
                '3xl': '1680px',
                '4xl': '2048px',
                '5xl': '2560px',
            },
            zIndex: {
                60: '60',
                70: '70',
                80: '80',
                90: '90',
                100: '100',
            },
            aspectRatio: {
                video: '16 / 9',
                portrait: '3 / 4',
                square: '1 / 1',
                golden: '1.618 / 1',
            },
            blur: {
                xs: '2px',
                '4xl': '72px',
            },
            brightness: {
                25: '.25',
                175: '1.75',
            },
            container: {
                center: true,
                padding: {
                    DEFAULT: '1rem',
                    sm: '1.5rem',
                    md: '2rem',
                    lg: '3rem',
                    xl: '4rem',
                    '2xl': '5rem',
                },
            },
        },
    },
    plugins: [
        // Cross-browser compatibility utilities with full vendor prefix coverage
        function ({ addUtilities }) {
            const crossBrowserUtilities = {
                // GPU-accelerated compositing (all browsers)
                '.gpu-accelerated': {
                    '-webkit-transform': 'translateZ(0)',
                    transform: 'translateZ(0)',
                    '-webkit-backface-visibility': 'hidden',
                    backfaceVisibility: 'hidden',
                    willChange: 'transform, opacity',
                },
                // 3D perspective (Safari + Chromium + Firefox)
                '.perspective-1000': {
                    '-webkit-perspective': '1000px',
                    perspective: '1000px',
                },
                // Preserve 3D stacking (Safari + Chromium + Firefox)
                '.preserve-3d': {
                    '-webkit-transform-style': 'preserve-3d',
                    transformStyle: 'preserve-3d',
                },
                // Backface hidden (prevents flicker on 3D transforms)
                '.backface-hidden': {
                    '-webkit-backface-visibility': 'hidden',
                    backfaceVisibility: 'hidden',
                },
                // Backdrop filter with webkit prefix (Safari compat)
                '.backdrop-blur-compat': {
                    '-webkit-backdrop-filter': 'blur(24px)',
                    backdropFilter: 'blur(24px)',
                },
                '.backdrop-blur-heavy-compat': {
                    '-webkit-backdrop-filter': 'blur(40px) saturate(1.4)',
                    backdropFilter: 'blur(40px) saturate(1.4)',
                },
                // User select none with full prefix chain
                '.select-none-compat': {
                    '-webkit-user-select': 'none',
                    '-moz-user-select': 'none',
                    '-ms-user-select': 'none',
                    userSelect: 'none',
                },
                // Touch callout prevention (Safari)
                '.no-callout': {
                    '-webkit-touch-callout': 'none',
                },
                // Text gradient with full prefix chain
                '.text-gradient-compat': {
                    '-webkit-background-clip': 'text',
                    backgroundClip: 'text',
                    '-webkit-text-fill-color': 'transparent',
                    color: 'transparent',
                },
                // Smooth font rendering (all browsers)
                '.font-smooth': {
                    '-webkit-font-smoothing': 'antialiased',
                    '-moz-osx-font-smoothing': 'grayscale',
                },
                // Overflow scrolling (iOS Safari)
                '.scroll-touch': {
                    '-webkit-overflow-scrolling': 'touch',
                },
                // Tap highlight removal (mobile browsers)
                '.no-tap-highlight': {
                    '-webkit-tap-highlight-color': 'transparent',
                },
                '.ease-motion-standard': {
                    transitionTimingFunction: 'var(--motion-ease-standard)',
                },
                '.ease-motion-entrance': {
                    transitionTimingFunction: 'var(--motion-ease-entrance)',
                },
                '.duration-motion-micro': {
                    transitionDuration: 'var(--motion-duration-micro)',
                },
                '.duration-motion-reveal': {
                    transitionDuration: 'var(--motion-duration-reveal)',
                },
                // Text size adjust prevention (Brave, Firefox, Chrome mobile)
                '.text-size-stable': {
                    '-webkit-text-size-adjust': '100%',
                    '-moz-text-size-adjust': '100%',
                    textSizeAdjust: '100%',
                },
                // Appearance reset (form elements across all browsers)
                '.appearance-none-compat': {
                    '-webkit-appearance': 'none',
                    '-moz-appearance': 'none',
                    appearance: 'none',
                },
                // Touch-friendly minimum tap target (WCAG 2.5.5)
                '.touch-target': {
                    minHeight: '44px',
                    minWidth: '44px',
                },
                '.touch-target-lg': {
                    minHeight: '48px',
                    minWidth: '48px',
                },
                // Fluid container with safe-area awareness
                '.container-safe': {
                    width: '100%',
                    maxWidth: '1600px',
                    marginLeft: 'auto',
                    marginRight: 'auto',
                    paddingLeft:
                        'max(var(--container-gutter, 1rem), env(safe-area-inset-left, 0px))',
                    paddingRight:
                        'max(var(--container-gutter, 1rem), env(safe-area-inset-right, 0px))',
                },
                // Prevent overscroll bounce
                '.overscroll-contain': {
                    overscrollBehavior: 'contain',
                },
                // Snap carousel utility
                '.snap-x-mandatory': {
                    display: 'flex',
                    overflowX: 'auto',
                    scrollSnapType: 'x mandatory',
                    '-webkit-overflow-scrolling': 'touch',
                    scrollbarWidth: 'none',
                },
                '.snap-x-mandatory::-webkit-scrollbar': {
                    display: 'none',
                },
                '.snap-center-child > *': {
                    scrollSnapAlign: 'center',
                    flexShrink: '0',
                },
            };
            addUtilities(crossBrowserUtilities);
        },
    ],
    safelist: [
        // Explicit animation utilities used in className strings
        'animate-fade-in',
        'animate-slide-up',
        'animate-scale-in',
        'animate-float',
        'animate-gradient',
        'animate-shimmer',
        'animate-pulse-slow',
        'animate-bounce-slow',
        'animate-spin-slow',
        // Custom plugin utilities referenced dynamically
        'gpu-accelerated',
        'perspective-1000',
        'preserve-3d',
        'backface-hidden',
        'backdrop-blur-compat',
        'backdrop-blur-heavy-compat',
        'text-gradient-compat',
        'font-smooth',
        'no-tap-highlight',
        'touch-target',
        'touch-target-lg',
        'container-safe',
        'snap-x-mandatory',
        // Regex patterns: framer-motion injects opacity/transform/translate
        // dynamically at runtime — Tailwind never sees these in source files.
        { pattern: /^opacity-\d+$/ },
        { pattern: /^translate-[xy]-/ },
        { pattern: /^scale-\d+$/ },
        { pattern: /^rotate-/ },
        // Data-attribute variants from Radix UI / Headless UI (open, closed, state)
        { pattern: /^data-\[/ },
        // Beige colour scale used from dynamic content/CMS mappings
        { pattern: /^(bg|text|border|ring|shadow)-(beige|primary|secondary|accent|muted|card|warm)/ },
        // Motion-reduce and group interactive variants applied via JS template strings
        { pattern: /^motion-reduce:/ },
        { pattern: /^group-(hover|focus-visible|active):/ },
        // Aria and focus-visible state classes injected by headless components
        { pattern: /^(aria|focus-visible):/ },
    ],
};
