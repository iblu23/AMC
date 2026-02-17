/**
 * Resource hints for optimizing page load performance
 * Implements preload, prefetch, preconnect, and dns-prefetch
 */

interface ResourceHint {
    href: string;
    as?: string;
    type?: string;
    crossOrigin?: 'anonymous' | 'use-credentials';
    media?: string;
}

/**
 * Add preload hint for critical resources
 */
export function preload(resource: ResourceHint): HTMLLinkElement {
    const existing = document.head.querySelector<HTMLLinkElement>(
        `link[rel="preload"][href="${resource.href}"]`
    );
    if (existing) return existing;

    const link = document.createElement('link');
    link.rel = 'preload';
    link.href = resource.href;

    if (resource.as) link.as = resource.as;
    if (resource.type) link.type = resource.type;
    if (resource.crossOrigin) link.crossOrigin = resource.crossOrigin;
    if (resource.media) link.media = resource.media;

    document.head.appendChild(link);
    return link;
}

/**
 * Add prefetch hint for future navigation resources
 */
export function prefetch(
    href: string,
    crossOrigin?: 'anonymous' | 'use-credentials'
): HTMLLinkElement {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = href;

    if (crossOrigin) link.crossOrigin = crossOrigin;

    document.head.appendChild(link);
    return link;
}

/**
 * Add preconnect hint for external domains
 */
export function preconnect(href: string, crossOrigin?: boolean): HTMLLinkElement {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = href;

    if (crossOrigin) link.crossOrigin = 'anonymous';

    document.head.appendChild(link);
    return link;
}

/**
 * Add DNS prefetch for external domains
 */
export function dnsPrefetch(href: string): HTMLLinkElement {
    const link = document.createElement('link');
    link.rel = 'dns-prefetch';
    link.href = href;

    document.head.appendChild(link);
    return link;
}

/**
 * Preload critical fonts
 */
export function preloadFonts(fonts: Array<{ href: string; type?: string }>): void {
    fonts.forEach((font) => {
        preload({
            href: font.href,
            as: 'font',
            type: font.type || 'font/woff2',
            crossOrigin: 'anonymous',
        });
    });
}

/**
 * Preload critical images
 */
export function preloadImages(images: Array<{ href: string; type?: string }>): void {
    images.forEach((image) => {
        preload({
            href: image.href,
            as: 'image',
            type: image.type,
        });
    });
}

/**
 * Preload critical CSS
 */
export function preloadCSS(href: string, media?: string): void {
    preload({
        href,
        as: 'style',
        media,
    });
}

/**
 * Preload critical JavaScript
 */
export function preloadScript(href: string): void {
    preload({
        href,
        as: 'script',
    });
}

/**
 * Setup resource hints for common external services
 */
export function setupCommonResourceHints(): void {
    // Preconnect to common CDNs and APIs
    const externalDomains = [
        'https://fonts.googleapis.com',
        'https://fonts.gstatic.com',
        'https://cdn.jsdelivr.net',
    ];

    externalDomains.forEach((domain) => {
        preconnect(domain, true);
        dnsPrefetch(domain);
    });
}

/**
 * Preload hero images and critical above-the-fold content
 */
export function preloadCriticalAssets(assets: {
    images?: string[];
    fonts?: Array<{ href: string; type?: string }>;
    styles?: string[];
    scripts?: string[];
}): void {
    if (assets.images) {
        preloadImages(assets.images.map((href) => ({ href })));
    }

    if (assets.fonts) {
        preloadFonts(assets.fonts);
    }

    if (assets.styles) {
        assets.styles.forEach((href) => preloadCSS(href));
    }

    if (assets.scripts) {
        assets.scripts.forEach((href) => preloadScript(href));
    }
}

/**
 * Prefetch next page resources
 */
export function prefetchNextPage(resources: string[]): void {
    // Use requestIdleCallback if available
    if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
            resources.forEach((href) => prefetch(href, 'anonymous'));
        });
    } else {
        setTimeout(() => {
            resources.forEach((href) => prefetch(href, 'anonymous'));
        }, 1000);
    }
}

/**
 * Module preload for ES modules
 */
export function modulePreload(href: string): HTMLLinkElement {
    const link = document.createElement('link');
    link.rel = 'modulepreload';
    link.href = href;

    document.head.appendChild(link);
    return link;
}

/**
 * Prerender next page (experimental)
 */
export function prerender(href: string): HTMLLinkElement {
    const link = document.createElement('link');
    link.rel = 'prerender';
    link.href = href;

    document.head.appendChild(link);
    return link;
}

/**
 * Remove resource hint
 */
export function removeResourceHint(link: HTMLLinkElement): void {
    link.parentNode?.removeChild(link);
}

/**
 * Clear all resource hints of a specific type
 */
export function clearResourceHints(rel: string): void {
    document.querySelectorAll(`link[rel="${rel}"]`).forEach((link) => {
        link.parentNode?.removeChild(link);
    });
}

/**
 * Smart prefetch based on connection quality
 */
export function smartPrefetch(resources: string[]): void {
    // Check connection quality
    const connection =
        (navigator as any).connection ||
        (navigator as any).mozConnection ||
        (navigator as any).webkitConnection;

    if (!connection) {
        // No connection API, prefetch conservatively
        prefetchNextPage(resources.slice(0, 3));
        return;
    }

    const { effectiveType, saveData } = connection;

    // Don't prefetch on slow connections or data saver mode
    if (saveData || effectiveType === 'slow-2g' || effectiveType === '2g') {
        return;
    }

    // Prefetch more on fast connections
    if (effectiveType === '4g') {
        prefetchNextPage(resources);
    } else {
        prefetchNextPage(resources.slice(0, 5));
    }
}

export default {
    preload,
    prefetch,
    preconnect,
    dnsPrefetch,
    preloadFonts,
    preloadImages,
    preloadCSS,
    preloadScript,
    setupCommonResourceHints,
    preloadCriticalAssets,
    prefetchNextPage,
    modulePreload,
    prerender,
    removeResourceHint,
    clearResourceHints,
    smartPrefetch,
};
