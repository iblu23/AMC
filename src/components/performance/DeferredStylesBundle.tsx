'use client';

import { useEffect } from 'react';

// Dev-only: measures critical-path CSS coverage by walking CSSOM rules and
// testing each selector against the live DOM. Results appear in console.
// Guarded behind NODE_ENV so it tree-shakes completely in production.
export function CriticalCSSOptimizer() {
    useEffect(() => {
        if (
            process.env.NODE_ENV !== 'development' &&
            !process.env.NEXT_PUBLIC_ENABLE_PERF_MONITORING
        ) {
            return;
        }

        const analyzeCriticalCSS = () => {
            if (!('CSS' in window)) return;

            const stylesheets = Array.from(document.styleSheets);
            const usedSelectors = new Set<string>();
            const unusedSelectors: string[] = [];

            stylesheets.forEach((stylesheet) => {
                try {
                    const rules = stylesheet.cssRules || stylesheet.rules;
                    if (!rules) return;

                    Array.from(rules).forEach((rule) => {
                        if (rule.type === CSSRule.STYLE_RULE) {
                            const styleRule = rule as CSSStyleRule;
                            const selector = styleRule.selectorText;
                            if (document.querySelector(selector)) {
                                usedSelectors.add(selector);
                            } else {
                                unusedSelectors.push(selector);
                            }
                        }
                    });
                } catch {
                    // Cross-origin stylesheets throw SecurityError — expected.
                }
            });

            console.group('Critical CSS Coverage');
            console.log(`Used: ${usedSelectors.size} selectors`);
            console.log(`Unused: ${unusedSelectors.length} selectors`);
            if (unusedSelectors.length > 0) {
                console.warn('Candidates for removal:', unusedSelectors.slice(0, 10));
            }
            console.groupEnd();
        };

        if (document.readyState === 'complete') {
            setTimeout(analyzeCriticalCSS, 1000);
        } else {
            window.addEventListener('load', () => setTimeout(analyzeCriticalCSS, 1000));
        }
    }, []);

    return null;
}

// Rendered in the root layout. Deferred CSS loading is handled separately by
// DeferredStylesLoader (marketing layout) via DeferredCSSImport + ssr:false.
// This component is kept for the dev-only CSS coverage analyzer only.
export function CSSLoadingStrategy() {
    return <CriticalCSSOptimizer />;
}

export default CSSLoadingStrategy;
