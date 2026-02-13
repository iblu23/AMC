// Font Rendering Fix for Chrome
// Ensures consistent font rendering across all browsers, especially Chrome

(function fixChromeFont() {
    console.log('🔤 Applying font rendering fixes...');

    // Check if browser is Chrome
    function isChrome(): boolean {
        const ua = navigator.userAgent;
        const isChromeBrowser = /Chrome\/\d+/i.test(ua) && !/Brave/i.test(ua) && !/Edg\//i.test(ua);
        const isBrave = !!(navigator as any).brave;
        return isChromeBrowser && !isBrave;
    }

    // Apply font smoothing fixes
    function applyFontSmoothing() {
        const root = document.documentElement;

        // Force antialiasing in Chrome
        root.style.setProperty('-webkit-font-smoothing', 'antialiased');
        root.style.setProperty('-moz-osx-font-smoothing', 'grayscale');
        root.style.setProperty('text-rendering', 'optimizeLegibility');

        // Ensure proper font feature settings
        root.style.setProperty('font-feature-settings', '"kern" 1');
        root.style.setProperty('-webkit-font-feature-settings', '"kern" 1');

        console.log('✅ Font smoothing applied');
    }

    // Ensure Google Fonts load properly
    function ensureGoogleFontsLoad() {
        const fontLink = document.getElementById('google-fonts') as HTMLLinkElement;

        if (!fontLink) {
            console.warn('⚠️  Google Fonts link not found');
            return;
        }

        // Check if fonts are actually loading
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                console.log('✅ Google Fonts loaded successfully');

                // Verify specific fonts
                const fontsToCheck = ['Open Sans', 'Playfair Display', 'Cormorant'];
                fontsToCheck.forEach((fontName) => {
                    document.fonts.load(`16px "${fontName}"`).catch(() => {
                        console.warn(`⚠️  Failed to load font: ${fontName}`);
                    });
                });
            });
        }

        // Force reload fonts if they fail to load initially
        const originalHref = fontLink.href;
        if (isChrome() && !fontLink.href.includes('&display=')) {
            // Add font-display parameter for better loading
            fontLink.href =
                originalHref + (originalHref.includes('?') ? '&' : '?') + 'display=swap';
            console.log('🔄 Font loading optimized for Chrome');
        }
    }

    // Apply fixes immediately
    applyFontSmoothing();

    // Ensure fonts load after DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            ensureGoogleFontsLoad();
            applyFontSmoothing(); // Re-apply in case React overwrites
        });
    } else {
        ensureGoogleFontsLoad();
    }

    // Watch for font link changes
    const observer = new MutationObserver(() => {
        const fontLink = document.getElementById('google-fonts');
        if (fontLink) {
            ensureGoogleFontsLoad();
        }
    });

    observer.observe(document.head, {
        childList: true,
        subtree: true,
    });

    console.log('✅ Font rendering fixes active');
})();
