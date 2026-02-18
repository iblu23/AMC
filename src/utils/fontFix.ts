// Font Loading Verification
// Verifies Google Fonts load correctly. Font smoothing and text-rendering
// are handled exclusively via CSS on <html> — do NOT re-apply via JS
// (inline styles have highest specificity and cause re-layout flashes).

(function verifyFontLoading() {
    function checkFonts() {
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                if (import.meta.env.DEV) {
                    console.log('✅ Fonts loaded:', document.fonts.size);
                    const fontsToCheck = ['Open Sans', 'Playfair Display', 'Cormorant'];
                    fontsToCheck.forEach((fontName) => {
                        const loaded = document.fonts.check(`16px "${fontName}"`);
                        if (!loaded) {
                            console.warn(`⚠️  Font not available: ${fontName}`);
                        }
                    });
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', checkFonts);
    } else {
        checkFonts();
    }
})();
