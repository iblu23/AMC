'use client';

import { useEffect, useState } from 'react';

/**
 * Deferred Styles Bundle - Loads non-critical CSS after initial render
 * This component implements the "critical CSS inline, non-critical CSS deferred" pattern
 * to eliminate render-blocking stylesheets and improve FCP/LCP metrics.
 */

interface DeferredStylesProps {
  stylesheets?: string[];
  loadAfter?: 'load' | 'idle' | 'interaction' | 'timer';
  timerMs?: number;
}

const DEFAULT_DEFERRED_STYLESHEETS = [
  // Design system components (not needed for first paint)
  '/css/design-system.css',
  // Animation libraries (loaded after interaction)
  '/css/animations.css',
  // Admin-specific styles (never needed on marketing pages)
  '/css/admin.css',
  // Third-party widget styles
  '/css/widgets.css'
];

export function DeferredStylesBundle({
  stylesheets = DEFAULT_DEFERRED_STYLESHEETS,
  loadAfter = 'idle',
  timerMs = 100
}: DeferredStylesProps) {
  const [stylesLoaded, setStylesLoaded] = useState(false);

  useEffect(() => {
    if (stylesLoaded) return;

    const loadDeferredStyles = () => {
      // Check if styles are already loaded
      const existingLinks = Array.from(document.head.querySelectorAll('link[rel="stylesheet"]'))
        .map(link => (link as HTMLLinkElement).href);
      
      stylesheets.forEach((href) => {
        // Skip if already loaded
        if (existingLinks.some(existing => existing.includes(href))) return;
        
        // Create non-blocking stylesheet link
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'style';
        link.href = href;
        
        // Switch to stylesheet after load
        link.onload = () => {
          link.rel = 'stylesheet';
          link.onload = null; // Prevent memory leaks
        };
        
        // Fallback for browsers without preload support
        link.onerror = () => {
          const fallbackLink = document.createElement('link');
          fallbackLink.rel = 'stylesheet';
          fallbackLink.href = href;
          document.head.appendChild(fallbackLink);
        };
        
        document.head.appendChild(link);
      });
      
      setStylesLoaded(true);
    };

    switch (loadAfter) {
      case 'load':
        if (document.readyState === 'complete') {
          loadDeferredStyles();
        } else {
          window.addEventListener('load', loadDeferredStyles, { once: true });
        }
        break;
        
      case 'idle':
        if ('requestIdleCallback' in window) {
          requestIdleCallback(loadDeferredStyles, { timeout: 2000 });
        } else {
          setTimeout(loadDeferredStyles, timerMs);
        }
        break;
        
      case 'interaction':
        const interactionEvents = ['mousedown', 'touchstart', 'keydown', 'wheel'];
        const handleInteraction = () => {
          loadDeferredStyles();
          interactionEvents.forEach(event => {
            document.removeEventListener(event, handleInteraction);
          });
        };
        
        interactionEvents.forEach(event => {
          document.addEventListener(event, handleInteraction, { 
            once: true, 
            passive: true 
          });
        });
        
        // Fallback timer in case no interaction happens
        setTimeout(loadDeferredStyles, 3000);
        break;
        
      case 'timer':
        setTimeout(loadDeferredStyles, timerMs);
        break;
        
      default:
        loadDeferredStyles();
    }

    // Cleanup function
    return () => {
      // Remove event listeners if component unmounts
      if (loadAfter === 'load') {
        window.removeEventListener('load', loadDeferredStyles);
      }
    };
  }, [stylesheets, loadAfter, timerMs, stylesLoaded]);

  return null; // This component doesn't render anything visible
}

/**
 * Critical CSS Optimizer - Analyzes and optimizes critical path CSS
 */
export function CriticalCSSOptimizer() {
  useEffect(() => {
    // Only run in development or when performance monitoring is enabled
    if (process.env.NODE_ENV !== 'development' && !process.env.NEXT_PUBLIC_ENABLE_PERF_MONITORING) {
      return;
    }

    // Analyze unused CSS in the critical path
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
        } catch (e) {
          // Cross-origin stylesheets or other access issues
          console.warn('Unable to analyze stylesheet:', e);
        }
      });

      // Report findings for optimization
      console.group('Critical CSS Analysis');
      console.log(`Used selectors: ${usedSelectors.size}`);
      console.log(`Unused selectors: ${unusedSelectors.length}`);
      
      if (unusedSelectors.length > 0) {
        console.warn('Consider removing unused CSS:', unusedSelectors.slice(0, 10));
      }
      console.groupEnd();
    };

    // Run analysis after DOM is fully loaded
    if (document.readyState === 'complete') {
      setTimeout(analyzeCriticalCSS, 1000);
    } else {
      window.addEventListener('load', () => {
        setTimeout(analyzeCriticalCSS, 1000);
      });
    }
  }, []);

  return null;
}

/**
 * CSS Loading Strategy Component - Manages the complete CSS loading lifecycle
 */
export function CSSLoadingStrategy() {
  return (
    <>
      <DeferredStylesBundle 
        loadAfter="idle"
        timerMs={100}
      />
      <CriticalCSSOptimizer />
    </>
  );
}

export default DeferredStylesBundle;