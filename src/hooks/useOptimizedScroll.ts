import { useEffect, useState } from 'react';

/**
 * Optimized scroll hook with requestAnimationFrame throttling
 * for better performance across all browsers
 */
export const useOptimizedScroll = (threshold: number = 20) => {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        let ticking = false;
        
        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    setScrolled(window.scrollY > threshold);
                    ticking = false;
                });
                ticking = true;
            }
        };

        // Initial check
        handleScroll();

        // Add passive listener for better scroll performance
        window.addEventListener('scroll', handleScroll, { passive: true });
        
        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, [threshold]);

    return scrolled;
};
