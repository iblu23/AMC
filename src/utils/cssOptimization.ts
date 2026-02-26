/**
 * CSS optimization utilities for extracting critical CSS
 * and deferring non-critical stylesheets.
 *
 * Works with Next.js App Router — primarily useful for
 * any manually-loaded stylesheets or third-party CSS.
 */

/**
 * Defer a stylesheet by loading it with low priority.
 * Converts a blocking <link rel="stylesheet"> into an async load
 * with fallback for browsers that don't support `media` trick.
 *
 * Usage in a client component's useEffect:
 *   deferStylesheet('/styles/animations.css');
 */
export function deferStylesheet(href: string): void {
    if (typeof document === 'undefined') return;

    const existing = document.querySelector<HTMLLinkElement>(
        `link[rel="stylesheet"][href="${href}"]`
    );
    if (existing) return;

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    link.media = 'print';
    link.onload = () => {
        link.media = 'all';
    };
    document.head.appendChild(link);

    const noscript = document.createElement('noscript');
    const fallbackLink = document.createElement('link');
    fallbackLink.rel = 'stylesheet';
    fallbackLink.href = href;
    noscript.appendChild(fallbackLink);
    document.head.appendChild(noscript);
}

/**
 * Inline critical CSS rules directly into a <style> tag in <head>.
 * Used for above-the-fold content that must render instantly.
 */
export function inlineCriticalCSS(css: string, id = 'critical-css'): void {
    if (typeof document === 'undefined') return;

    const existing = document.getElementById(id);
    if (existing) return;

    const style = document.createElement('style');
    style.id = id;
    style.textContent = css;

    const firstLink = document.querySelector('link[rel="stylesheet"]');
    if (firstLink) {
        firstLink.parentNode?.insertBefore(style, firstLink);
    } else {
        document.head.appendChild(style);
    }
}

/**
 * Remove unused CSS rules from the document (runtime cleanup).
 * Iterates over stylesheets and removes rules whose selectors
 * don't match any DOM element. Use sparingly — browser DevTools
 * coverage is the preferred static analysis approach.
 */
export function removeUnusedCSSRules(): number {
    if (typeof document === 'undefined') return 0;

    let removedCount = 0;

    try {
        for (const sheet of Array.from(document.styleSheets)) {
            if (sheet.href && !sheet.href.startsWith(window.location.origin)) continue;

            try {
                const rules = sheet.cssRules;
                if (!rules) continue;

                for (let i = rules.length - 1; i >= 0; i--) {
                    const rule = rules[i];
                    if (rule instanceof CSSStyleRule) {
                        try {
                            if (!document.querySelector(rule.selectorText)) {
                                sheet.deleteRule(i);
                                removedCount++;
                            }
                        } catch {
                            // Complex selectors may throw — skip them
                        }
                    }
                }
            } catch {
                // Cross-origin stylesheet — skip
            }
        }
    } catch {
        // Stylesheet access blocked
    }

    return removedCount;
}
