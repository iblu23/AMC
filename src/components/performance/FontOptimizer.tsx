'use client';

import { useEffect } from 'react';

/**
 * Font Optimizer - Advanced font loading strategies for LCP optimization
 * Implements strategic preloading, fallback optimization, and FOUT/FOIT prevention
 */

interface FontMetrics {
  family: string;
  weight: string;
  style: string;
  ascent?: number;
  descent?: number;
  lineGap?: number;
  sizeAdjust?: string;
}

const CRITICAL_FONT_METRICS: FontMetrics[] = [
  {
    family: 'Poltawski Nowy',
    weight: '700',
    style: 'normal',
    ascent: 1042,
    descent: -258,
    lineGap: 0,
    sizeAdjust: '93.2%'
  },
  {
    family: 'Lato',
    weight: '400',
    style: 'normal',
    ascent: 987,
    descent: -213,
    lineGap: 0,
    sizeAdjust: '96.8%'
  },
  {
    family: 'Lato',
    weight: '500',
    style: 'normal',
    ascent: 987,
    descent: -213,
    lineGap: 0,
    sizeAdjust: '96.8%'
  }
];

/**
 * Generates optimal font fallback CSS with metric adjustments
 */
function generateFallbackFontCSS(): string {
  const fallbackCSS = CRITICAL_FONT_METRICS.map(font => {
    const familyName = font.family.replace(/\s+/g, '');
    
    return `
      @font-face {
        font-family: '${familyName}Fallback';
        font-style: ${font.style};
        font-weight: ${font.weight};
        font-display: swap;
        ascent-override: ${font.ascent || 90}%;
        descent-override: ${font.descent || -20}%;
        line-gap-override: ${font.lineGap || 0}%;
        size-adjust: ${font.sizeAdjust || '100%'};
        src: local('Arial'), local('Helvetica'), local('sans-serif');
      }
    `;
  }).join('\n');

  return `
    <style data-font-fallback>
      ${fallbackCSS}
      
      /* Critical font loading states */
      .font-loading {
        font-family: 'LatofFallback', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
      }
      
      .font-loaded-heading {
        font-family: var(--font-poltawski-nowy), 'PoltawskiNowyFallback', serif;
      }
      
      .font-loaded-body {
        font-family: var(--font-lato), 'LatoFallback', sans-serif;
      }
      
      /* Prevent layout shift during font swap */
      h1, h2, h3, h4, h5, h6 {
        font-family: var(--font-poltawski-nowy), 'PoltawskiNowyFallback', serif;
      }
      
      body, p, span, div {
        font-family: var(--font-lato), 'LatoFallback', sans-serif;
      }
    </style>
  `;
}

/**
 * Preloads critical font files with optimal strategies
 */
function preloadCriticalFonts(): void {
  if (typeof document === 'undefined') return;

  const criticalFonts = [
    // Heading font - highest priority (used in hero)
    {
      href: '/_next/static/media/PoltawskiNowy-Bold.woff2',
      weight: '700',
      priority: 'high' as const
    },
    // Body font - regular weight
    {
      href: '/_next/static/media/Lato-Regular.woff2', 
      weight: '400',
      priority: 'high' as const
    },
    // Body font - medium weight (buttons, CTAs)
    {
      href: '/_next/static/media/Lato-Medium.woff2',
      weight: '500', 
      priority: 'low' as const
    }
  ];

  criticalFonts.forEach(({ href, weight, priority }, index) => {
    // Check if already preloaded
    const existing = document.querySelector(`link[rel="preload"][href*="${href}"]`);
    if (existing) return;

    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'font';
    link.type = 'font/woff2';
    link.crossOrigin = 'anonymous';
    link.fetchPriority = priority;
    link.href = href;
    
    // Add to head with appropriate timing
    if (priority === 'high') {
      document.head.insertBefore(link, document.head.firstChild);
    } else {
      // Defer lower priority fonts slightly
      setTimeout(() => document.head.appendChild(link), index * 50);
    }
  });
}

/**
 * Implements font loading detection and optimization
 */
function implementFontLoadingStrategy(): void {
  if (typeof document === 'undefined' || !('fonts' in document)) return;

  const documentFonts = (document as any).fonts;
  
  // Track font loading states
  const fontLoadPromises = CRITICAL_FONT_METRICS.map(font => {
    const fontFace = `${font.weight} ${font.style} ${font.family}`;
    
    return documentFonts.load(fontFace).then(() => {
      // Font loaded successfully
      document.documentElement.classList.add(`font-loaded-${font.family.toLowerCase().replace(/\s+/g, '-')}`);
      return { font: font.family, status: 'loaded' };
    }).catch(() => {
      // Font loading failed - fallback is already in place
      console.warn(`Font loading failed: ${fontFace}`);
      return { font: font.family, status: 'failed' };
    });
  });

  // Set timeout for font loading
  const fontTimeout = new Promise(resolve => {
    setTimeout(() => resolve({ status: 'timeout' }), 3000);
  });

  // Race between font loading and timeout
  Promise.race([
    Promise.allSettled(fontLoadPromises),
    fontTimeout
  ]).then(() => {
    // Remove font loading class after fonts are ready or timeout
    document.documentElement.classList.remove('font-loading');
    document.documentElement.classList.add('fonts-ready');
  });

  // Set initial loading state
  document.documentElement.classList.add('font-loading');
}

/**
 * Main Font Optimizer Component
 */
export function FontOptimizer() {
  useEffect(() => {
    // Inject fallback CSS immediately
    const fallbackCSS = generateFallbackFontCSS();
    document.head.insertAdjacentHTML('beforeend', fallbackCSS);

    // Preload critical fonts
    preloadCriticalFonts();

    // Implement loading strategy
    implementFontLoadingStrategy();

    // Cleanup function
    return () => {
      // Remove our injected styles if component unmounts
      const fallbackStyle = document.querySelector('[data-font-fallback]');
      if (fallbackStyle) {
        fallbackStyle.remove();
      }
    };
  }, []);

  return null; // This component doesn't render anything visible
}

/**
 * Font Performance Monitor - Tracks font loading performance
 */
export function FontPerformanceMonitor() {
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return;
    
    const documentFonts = (document as any).fonts;
    const startTime = performance.now();

    documentFonts.ready.then(() => {
      const loadTime = performance.now() - startTime;
      const fontsCount = documentFonts.size;
      
      // Report font loading performance
      if (process.env.NODE_ENV === 'development') {
        console.log(`Font loading completed in ${loadTime.toFixed(2)}ms`);
        
        // Check for layout shift potential
        console.log(`Total fonts loaded: ${fontsCount}`);
        
        if (loadTime > 1000) {
          console.warn('Font loading is slow - consider reducing font variants or optimizing preloading');
        }
      }
      
      // Send to analytics (if available)
      if (typeof window !== 'undefined' && (window as any).gtag) {
        (window as any).gtag('event', 'font_load_complete', {
          event_category: 'Performance',
          value: Math.round(loadTime),
          custom_parameter_fonts_count: fontsCount
        });
      }
    });
  }, []);

  return null;
}

export default FontOptimizer;