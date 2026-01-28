import { useState, ImgHTMLAttributes } from 'react';

interface OptimizedImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src: string;
  alt: string;
  priority?: boolean;
  className?: string;
}

/**
 * Optimized image component with lazy loading and modern format support
 * Automatically generates WebP and AVIF sources when available
 */
export const OptimizedImage = ({ 
  src, 
  alt, 
  priority = false, 
  className = '',
  ...props 
}: OptimizedImageProps) => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  // Generate modern format URLs
  const webpSrc = src.replace(/\.(jpg|jpeg|png)$/i, '.webp');
  const avifSrc = src.replace(/\.(jpg|jpeg|png)$/i, '.avif');

  return (
    <picture>
      {/* AVIF format - best compression */}
      <source srcSet={avifSrc} type="image/avif" />
      
      {/* WebP format - good compression, wide support */}
      <source srcSet={webpSrc} type="image/webp" />
      
      {/* Fallback to original format */}
      <img
        src={src}
        alt={alt}
        className={`${className} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-300`}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        onError={() => setError(true)}
        {...props}
      />
      
      {/* Loading placeholder */}
      {!loaded && !error && (
        <div className={`${className} bg-slate-200 dark:bg-slate-700 animate-pulse`} />
      )}
    </picture>
  );
};
