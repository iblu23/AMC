// Browser-Agnostic Theme Enforcer
// This ensures Royal Wellness theme (beige + plum) loads correctly in ALL browsers
// Place this in your main entry point or run it early in the app lifecycle

(function enforceRoyalWellnessTheme() {
    console.log('🎨 Enforcing Royal Wellness Theme...');

    // Royal Wellness color configuration (from Brave's correct rendering)
    const ROYAL_WELLNESS_COLORS = {
        // Core colors
        primary: { h: 280, s: 45, l: 30 }, // Deep Plum
        secondary: { h: 38, s: 40, l: 85 }, // Warm Champagne
        background: { h: 38, s: 30, l: 93, a: 0 }, // BEIGE (not purple!)
        foreground: { h: 280, s: 40, l: 15 }, // Dark Plum text
        accent: { h: 280, s: 35, l: 60 }, // Soft Purple
        warm: { h: 40, s: 50, l: 65 }, // Gold-tinted
        muted: { h: 38, s: 15, l: 88 },
        border: { h: 40, s: 35, l: 72 },
        card: { h: 0, s: 0, l: 100, a: 0.6 },
    };

    // Convert HSL to CSS variable format
    function hslToCssVar(hsl: { h: number; s: number; l: number; a?: number }): string {
        if (hsl.a !== undefined) {
            return `${hsl.h} ${hsl.s}% ${hsl.l}% / ${hsl.a}`;
        }
        return `${hsl.h} ${hsl.s}% ${hsl.l}%`;
    }

    // Convert HSL to RGB for rgba usage
    function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
        s /= 100;
        l /= 100;
        const k = (n: number) => (n + h / 30) % 12;
        const a = s * Math.min(l, 1 - l);
        const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return {
            r: Math.round(255 * f(0)),
            g: Math.round(255 * f(8)),
            b: Math.round(255 * f(4)),
        };
    }

    // Force inject CSS variables
    function injectThemeVariables() {
        const root = document.documentElement;

        // Core palette
        root.style.setProperty('--background', hslToCssVar(ROYAL_WELLNESS_COLORS.background));
        root.style.setProperty('--foreground', hslToCssVar(ROYAL_WELLNESS_COLORS.foreground));
        root.style.setProperty('--primary', hslToCssVar(ROYAL_WELLNESS_COLORS.primary));
        root.style.setProperty('--primary-foreground', '0 0% 100%');
        root.style.setProperty('--secondary', hslToCssVar(ROYAL_WELLNESS_COLORS.secondary));
        root.style.setProperty('--secondary-foreground', '280 30% 15%');
        root.style.setProperty('--accent', hslToCssVar(ROYAL_WELLNESS_COLORS.accent));
        root.style.setProperty('--accent-foreground', '0 0% 100%');
        root.style.setProperty('--warm', hslToCssVar(ROYAL_WELLNESS_COLORS.warm));
        root.style.setProperty('--warm-foreground', '280 40% 15%');
        root.style.setProperty('--muted', hslToCssVar(ROYAL_WELLNESS_COLORS.muted));
        root.style.setProperty('--muted-foreground', '280 20% 30%');
        root.style.setProperty('--border', hslToCssVar(ROYAL_WELLNESS_COLORS.border));
        root.style.setProperty('--card', hslToCssVar(ROYAL_WELLNESS_COLORS.card));
        root.style.setProperty('--card-foreground', '280 40% 15%');

        // RGB values for gradients
        const primaryRgb = hslToRgb(280, 45, 30);
        root.style.setProperty(
            '--primary-rgb',
            `${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}`
        );
        root.style.setProperty(
            '--primary-shadow',
            `rgba(${primaryRgb.r}, ${primaryRgb.g}, ${primaryRgb.b}, 0.5)`
        );

        const warmRgb = hslToRgb(40, 50, 65);
        root.style.setProperty('--warm-rgb', `${warmRgb.r}, ${warmRgb.g}, ${warmRgb.b}`);

        const accentRgb = hslToRgb(280, 35, 60);
        root.style.setProperty('--accent-rgb', `${accentRgb.r}, ${accentRgb.g}, ${accentRgb.b}`);

        console.log('✅ Theme variables injected');
    }

    // Check if browser is Chrome (not Brave)
    function isChrome(): boolean {
        const ua = navigator.userAgent;
        const isChromeBrowser = /Chrome\/\d+/i.test(ua) && !/Brave/i.test(ua) && !/Edg\//i.test(ua);
        const isBrave = !!(navigator as any).brave;
        return isChromeBrowser && !isBrave;
    }

    // Apply immediately
    injectThemeVariables();

    // Re-apply after DOM is fully loaded (in case React overwrites)
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectThemeVariables);
    }

    // Watch for theme changes and enforce correct colors
    const observer = new MutationObserver(() => {
        const root = document.documentElement;
        const currentBg = root.style.getPropertyValue('--background');

        // If background is wrong (purple instead of beige), fix it
        if (currentBg && !currentBg.includes('38')) {
            console.warn('⚠️  Theme corruption detected, re-applying Royal Wellness...');
            injectThemeVariables();
        }
    });

    observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['style'],
    });

    // Special handling for Chrome
    if (isChrome()) {
        console.log('🔧 Chrome detected - applying extra font fixes');

        // Force font smoothing
        document.documentElement.style.setProperty('-webkit-font-smoothing', 'antialiased');
        document.documentElement.style.setProperty('-moz-osx-font-smoothing', 'grayscale');

        // Ensure fonts load properly
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                console.log('✅ Fonts loaded in Chrome');
            });
        }
    }

    console.log('✅ Royal Wellness Theme Enforcer Active');
})();
