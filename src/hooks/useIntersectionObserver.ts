import { useEffect, useRef, useState, RefObject } from 'react';

interface UseIntersectionObserverOptions {
    threshold?: number;
    root?: Element | null;
    rootMargin?: string;
    freezeOnceVisible?: boolean;
}

/**
 * Optimized Intersection Observer hook for lazy loading and animations
 * with better performance on mobile devices
 */
export const useIntersectionObserver = (
    options: UseIntersectionObserverOptions = {}
): [RefObject<HTMLElement | null>, boolean] => {
    const { threshold = 0.1, root = null, rootMargin = '0px', freezeOnceVisible = false } = options;

    const elementRef = useRef<HTMLElement | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const element = elementRef.current;
        if (!element) return;

        // If already visible and freeze is enabled, don't observe
        if (freezeOnceVisible && isVisible) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                const isIntersecting = entry.isIntersecting;
                setIsVisible(isIntersecting);

                // Unobserve if freezeOnceVisible and now visible
                if (freezeOnceVisible && isIntersecting && element) {
                    observer.unobserve(element);
                }
            },
            { threshold, root, rootMargin }
        );

        observer.observe(element);

        return () => {
            if (element) {
                observer.unobserve(element);
            }
        };
    }, [threshold, root, rootMargin, freezeOnceVisible, isVisible]);

    return [elementRef, isVisible];
};
