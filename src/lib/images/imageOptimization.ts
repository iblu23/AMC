/**
 * Advanced Image Optimization Utilities for LCP Enhancement
 * Implements modern image formats, responsive loading, and preload strategies
 */

export interface ImageOptimizationOptions {
  width?: number;
  height?: number;
  quality?: number;
  format?: 'avif' | 'webp' | 'png' | 'jpg' | 'auto';
  blur?: boolean;
  priority?: 'high' | 'low' | 'auto';
  loading?: 'eager' | 'lazy';
  responsive?: boolean;
  sizes?: string;
}

export interface ResponsiveImageSet {
  avif?: string;
  webp?: string;
  fallback: string;
  srcset: string;
  sizes: string;
}

// Cached format support — detected once per page load, never re-computed
let _formatSupportPromise: Promise<{ avif: boolean; webp: boolean }> | null = null;

/**
 * Detects browser support for modern image formats.
 * Result is cached for the lifetime of the page — canvas created once only.
 */
export function detectImageFormatSupport(): Promise<{
  avif: boolean;
  webp: boolean;
}> {
  if (_formatSupportPromise) return _formatSupportPromise;

  _formatSupportPromise = new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve({ avif: false, webp: false });
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      resolve({ avif: false, webp: false });
      return;
    }

    const webpTest = canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
    // Release canvas immediately after use
    canvas.width = 0;
    canvas.height = 0;

    const avifTest = new Promise<boolean>((resolveAvif) => {
      const img = new Image();
      img.onload = () => resolveAvif(true);
      img.onerror = () => resolveAvif(false);
      img.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAABcAAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQAMAAAAABNjb2xybmNseAACAAIABoAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAAB9tZGF0EgAKCBgABogQEDQgMgkQAAAAB8dSLfI=';
    });

    avifTest.then((avif) => resolve({ avif, webp: webpTest }));
  });

  return _formatSupportPromise;
}

/**
 * Generates optimized image URLs for Next.js Image Optimization API
 */
export function getOptimizedImageUrl(
  src: string,
  options: ImageOptimizationOptions = {}
): string {
  const {
    width = 800,
    quality = 75,
    format: _format = 'auto'
  } = options;
  
  // Handle absolute URLs and relative paths
  const imageSrc = src.startsWith('/') ? src : `/${src}`;
  
  // Build Next.js Image Optimization API URL
  const params = new URLSearchParams({
    url: imageSrc,
    w: width.toString(),
    q: quality.toString()
  });
  
  return `/_next/image?${params.toString()}`;
}

/**
 * Creates a complete responsive image set with modern formats
 */
export async function generateResponsiveImageSet(
  src: string,
  options: ImageOptimizationOptions = {}
): Promise<ResponsiveImageSet> {
  const {
    quality = 75,
    responsive = true,
    sizes = '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'
  } = options;
  
  const widths = responsive ? [360, 640, 768, 1024, 1280, 1920] : [800];
  const formatSupport = await detectImageFormatSupport();
  
  // Generate srcsets for each format
  const avifSrcset = widths
    .map(w => `${getOptimizedImageUrl(src, { ...options, width: w, quality: quality - 10, format: 'avif' })} ${w}w`)
    .join(', ');
    
  const webpSrcset = widths
    .map(w => `${getOptimizedImageUrl(src, { ...options, width: w, quality, format: 'webp' })} ${w}w`)
    .join(', ');
    
  const fallbackSrcset = widths
    .map(w => `${getOptimizedImageUrl(src, { ...options, width: w, quality: quality + 5 })} ${w}w`)
    .join(', ');
  
  return {
    avif: formatSupport.avif ? avifSrcset : undefined,
    webp: formatSupport.webp ? webpSrcset : undefined,
    fallback: getOptimizedImageUrl(src, options),
    srcset: fallbackSrcset,
    sizes
  };
}

// Track injected preload links by original src so they can be released
const _preloadLinks = new Map<string, HTMLLinkElement>();

/**
 * Release a previously injected preload <link> for the given src.
 * Call this when the image is no longer needed (e.g. modal close, component unmount).
 */
export function releasePreloadLink(src: string): void {
  const link = _preloadLinks.get(src);
  if (link) {
    link.parentNode?.removeChild(link);
    _preloadLinks.delete(src);
  }
}

/**
 * Preloads critical images with modern format support.
 * Injects a single tracked <link rel="preload"> per src — call releasePreloadLink() to clean up.
 */
export function preloadCriticalImage(
  src: string,
  options: ImageOptimizationOptions = {}
): void {
  if (typeof document === 'undefined') return;

  const {
    width = 800,
    quality = 85,
    priority = 'high'
  } = options;

  // Already tracked — do not duplicate
  if (_preloadLinks.has(src)) return;

  // Reserve slot immediately to prevent concurrent calls from duplicating
  _preloadLinks.set(src, null as unknown as HTMLLinkElement);

  detectImageFormatSupport().then(({ avif, webp }) => {
    // Slot may have been released while detection was pending
    if (!_preloadLinks.has(src)) return;

    let format: string;
    let mimeType: string;

    if (avif) {
      format = 'avif';
      mimeType = 'image/avif';
    } else if (webp) {
      format = 'webp';
      mimeType = 'image/webp';
    } else {
      format = 'auto';
      mimeType = src.endsWith('.png') ? 'image/png' : 'image/jpeg';
    }

    const optimizedUrl = getOptimizedImageUrl(src, {
      width,
      quality,
      format: format as ImageOptimizationOptions['format']
    });

    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = optimizedUrl;
    link.type = mimeType;
    link.fetchPriority = priority;

    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      link.media = '(max-width: 768px)';
    }

    document.head.appendChild(link);
    _preloadLinks.set(src, link);
  });
}

/**
 * Calculates optimal image dimensions based on viewport and DPR
 */
export function getOptimalImageSize(
  containerWidth: number,
  containerHeight?: number,
  maxWidth: number = 1920
): { width: number; height?: number } {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const scaledWidth = Math.min(containerWidth * dpr, maxWidth);
  
  // Round to nearest performance-optimal size
  const optimalWidths = [360, 414, 640, 750, 828, 1080, 1200, 1440, 1536, 1920, 2048];
  const width = optimalWidths.find(w => w >= scaledWidth) || maxWidth;
  
  if (containerHeight) {
    const height = Math.round((containerHeight / containerWidth) * width);
    return { width, height };
  }
  
  return { width };
}

// Cache blur placeholder results — canvas created once per unique key
const _blurPlaceholderCache = new Map<string, string>();

/**
 * Generates blur placeholder data URL.
 * Results are cached by input key — canvas is created once and released immediately.
 */
export function generateBlurPlaceholder(
  width: number = 10,
  height: number = 10,
  color: string = 'rgba(255, 253, 250, 0.8)'
): string {
  if (typeof document === 'undefined') return '';

  const cacheKey = `${width}x${height}:${color}`;
  const cached = _blurPlaceholderCache.get(cacheKey);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, color);
  gradient.addColorStop(0.5, color.replace(/[\d.]+\)$/g, '0.6)'));
  gradient.addColorStop(1, color.replace(/[\d.]+\)$/g, '0.4)'));

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.1);

  // Release GPU texture backing immediately — Safari holds canvas GPU memory until cleared
  canvas.width = 0;
  canvas.height = 0;

  _blurPlaceholderCache.set(cacheKey, dataUrl);
  return dataUrl;
}

/**
 * LCP-specific image optimization for hero elements.
 * Returns a cancel function — call it on component unmount to prevent stale timers.
 */
export function optimizeForLCP(src: string, dimensions: { width: number; height: number }): () => void {
  preloadCriticalImage(src, {
    width: dimensions.width,
    height: dimensions.height,
    quality: 85,
    priority: 'high',
    loading: 'eager'
  });

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  if (viewportWidth > 768) {
    const mobileSrc = `${src}__mobile_${Math.round(dimensions.width * 0.6)}`;
    if (!_preloadLinks.has(mobileSrc)) {
      timerId = setTimeout(() => {
        timerId = null;
        preloadCriticalImage(src, {
          width: Math.round(dimensions.width * 0.6),
          quality: 75,
          priority: 'low'
        });
      }, 100);
    }
  }

  return () => {
    if (timerId !== null) {
      clearTimeout(timerId);
      timerId = null;
    }
  };
}

export default {
  detectImageFormatSupport,
  getOptimizedImageUrl,
  generateResponsiveImageSet,
  preloadCriticalImage,
  getOptimalImageSize,
  generateBlurPlaceholder,
  optimizeForLCP
};