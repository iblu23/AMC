'use client';

import { useEffect } from 'react';

/**
 * LCP Image Preloader - Optimizes the discovery time for hero images
 * Implements responsive preloading based on viewport size to ensure
 * the correct image variant is loaded for the user's device.
 */
export function LCPImagePreloader() {
    useEffect(() => {
        // Only run on client-side
        if (typeof window === 'undefined') return;
        
        const preloadLCPImage = () => {
            // Check if we already have the image preloaded
            const existingPreload = document.querySelector('link[rel="preload"][href*="Kwiatek"]');
            if (existingPreload) return;
            
            // Responsive image selection based on viewport
            const isHighDPI = window.devicePixelRatio > 1.5;
            const viewportWidth = window.innerWidth;
            
            let imageSrc = '/Kwiatek.png';
            
            // If we have optimized variants, use them
            if (isHighDPI && viewportWidth > 768) {
                // Try to load high-DPI version if available
                imageSrc = '/_next/image?url=%2FKwiatek.png&w=112&q=85';
            } else if (viewportWidth <= 768) {
                // Mobile-optimized version
                imageSrc = '/_next/image?url=%2FKwiatek.png&w=64&q=75';
            } else {
                // Desktop standard version
                imageSrc = '/_next/image?url=%2FKwiatek.png&w=80&q=80';
            }
            
            // Create and inject the preload link
            const link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'image';
            link.href = imageSrc;
            link.fetchPriority = 'high';
            link.setAttribute('data-lcp-preloader', 'true');
            
            // Add format-specific type hints for better browser optimization
            if (imageSrc.includes('avif')) {
                link.type = 'image/avif';
            } else if (imageSrc.includes('webp')) {
                link.type = 'image/webp';
            } else {
                link.type = 'image/png';
            }
            
            document.head.appendChild(link);
            
            // Optional: Preload critical background gradients as data URIs
            const gradientPreload = document.createElement('link');
            gradientPreload.rel = 'preload';
            gradientPreload.as = 'image';
            gradientPreload.href = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMSIgaGVpZ2h0PSIxIiB2aWV3Qm94PSIwIDAgMSAxIiBmaWxsPSJub25lIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciPgogIDxkZWZzPgogICAgPGxpbmVhckdyYWRpZW50IGlkPSJncmFkaWVudCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIxMDAlIiB5Mj0iMTAwJSI+CiAgICAgIDxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9InJnYmEoMjU1LDI1MywyNTAsMC44NCkiIC8+CiAgICAgIDxzdG9wIG9mZnNldD0iNDUlIiBzdG9wLWNvbG9yPSJyZ2JhKDI1MiwyNDgsMjQyLDAuODApIiAvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9InJnYmEoMjUwLDI0NSwyMzgsMC43NikiIC8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSIxIiBmaWxsPSJ1cmwoI2dyYWRpZW50KSIgLz4KPC9zdmc+';
            gradientPreload.type = 'image/svg+xml';
            gradientPreload.setAttribute('data-gradient-preload', 'true');
            
            document.head.appendChild(gradientPreload);
        };
        
        // Run immediately for the fastest possible preload
        preloadLCPImage();
        
        // Clean up any duplicate preloads on resize
        const handleResize = () => {
            const duplicatePreloads = document.querySelectorAll('link[data-lcp-preloader="true"]');
            if (duplicatePreloads.length > 1) {
                // Remove all but the first one
                for (let i = 1; i < duplicatePreloads.length; i++) {
                    duplicatePreloads[i].remove();
                }
            }
        };
        
        window.addEventListener('resize', handleResize, { passive: true });
        
        return () => {
            window.removeEventListener('resize', handleResize);
        };
    }, []);
    
    return null; // This component doesn't render anything
}

export default LCPImagePreloader;