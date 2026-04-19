import { useState, useEffect, useRef, useCallback } from 'react';
import { domBatch } from '@/lib/performance/domBatch';

interface UseNavigationScrollOptions {
    isMenuOpen: boolean;
    enableHoverScroll?: boolean;
    enableTouchScroll?: boolean;
}

interface ScrollState {
    isScrollable: boolean;
    isScrolling: boolean;
    scrollTop: number;
    scrollHeight: number;
    clientHeight: number;
}

interface UseNavigationScrollReturn {
    navRef: React.RefObject<HTMLElement>;
    scrollState: ScrollState;
    isHovering: boolean;
    isScrollable: boolean;
    scrollToItem: (index: number) => void;
    checkScrollable: () => void;
}

export const useNavigationScroll = ({
    isMenuOpen,
    enableHoverScroll = true,
    enableTouchScroll = true,
}: UseNavigationScrollOptions): UseNavigationScrollReturn => {
    const navRef = useRef<HTMLElement>(null!);
    const [scrollState, setScrollState] = useState<ScrollState>({
        isScrollable: false,
        isScrolling: false,
        scrollTop: 0,
        scrollHeight: 0,
        clientHeight: 0,
    });
    const [isHovering, setIsHovering] = useState(false);
    const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const touchStartY = useRef(0);
    const isDragging = useRef(false);

    /**
     * Cached geometry.
     *
     * Wheel and touch handlers previously read `scrollTop`, `scrollHeight`, and
     * `clientHeight` directly inside the event handler. Because those handlers
     * could also call `preventDefault()` — a write — each read forced a
     * synchronous layout in the middle of the event loop.
     *
     * We mirror the three values into a ref that is only refreshed:
     *   - inside a FastDOM `measure()` phase from `checkScrollable`
     *   - from a `ResizeObserver` (which already fires off-frame)
     *   - from the passive `scroll` handler (scrollTop only — read-only field)
     *
     * Wheel/touch handlers now read the ref and never touch the DOM.
     */
    const geometryRef = useRef<{
        scrollTop: number;
        scrollHeight: number;
        clientHeight: number;
        isScrollable: boolean;
    }>({ scrollTop: 0, scrollHeight: 0, clientHeight: 0, isScrollable: false });

    const checkScrollable = useCallback(() => {
        if (!navRef.current) return;

        domBatch.measureThenMutate(
            () => {
                const node = navRef.current;
                if (!node) return null;
                const scrollHeight = node.scrollHeight;
                const clientHeight = node.clientHeight;
                const scrollTop = node.scrollTop;
                return { scrollHeight, clientHeight, scrollTop };
            },
            (measured) => {
                if (!measured) return;
                const isScrollable = measured.scrollHeight > measured.clientHeight + 10;
                geometryRef.current = {
                    scrollTop: measured.scrollTop,
                    scrollHeight: measured.scrollHeight,
                    clientHeight: measured.clientHeight,
                    isScrollable,
                };
                setScrollState((prev) => {
                    if (
                        prev.isScrollable === isScrollable &&
                        prev.scrollHeight === measured.scrollHeight &&
                        prev.clientHeight === measured.clientHeight
                    ) {
                        return prev;
                    }
                    return {
                        ...prev,
                        isScrollable,
                        scrollHeight: measured.scrollHeight,
                        clientHeight: measured.clientHeight,
                    };
                });
            }
        );
    }, []);

    const handleScroll = useCallback(() => {
        if (!navRef.current) return;

        // scrollTop is the only DOM read here. It does not force a layout when
        // style is already clean — the browser tracks it per scroll frame.
        const scrollTop = navRef.current.scrollTop;
        geometryRef.current.scrollTop = scrollTop;

        setScrollState((prev) => {
            if (prev.scrollTop === scrollTop && prev.isScrolling) return prev;
            return { ...prev, scrollTop, isScrolling: true };
        });

        if (scrollTimeoutRef.current) {
            clearTimeout(scrollTimeoutRef.current);
        }

        scrollTimeoutRef.current = setTimeout(() => {
            setScrollState((prev) => ({ ...prev, isScrolling: false }));
        }, 150);
    }, []);

    // Handle mouse hover for desktop
    const handleMouseEnter = useCallback(() => {
        if (!enableHoverScroll) return;
        setIsHovering(true);
    }, [enableHoverScroll]);

    const handleMouseLeave = useCallback(() => {
        if (!enableHoverScroll) return;
        setIsHovering(false);
        isDragging.current = false;
    }, [enableHoverScroll]);

    // Handle touch events for mobile
    const handleTouchStart = useCallback(
        (e: TouchEvent) => {
            if (!enableTouchScroll) return;
            touchStartY.current = e.touches[0].clientY;
            isDragging.current = true;
        },
        [enableTouchScroll]
    );

    const handleTouchMove = useCallback(
        (e: TouchEvent) => {
            if (!enableTouchScroll || !isDragging.current || !navRef.current) return;

            const touchY = e.touches[0].clientY;
            const deltaY = touchStartY.current - touchY;
            const { scrollTop, scrollHeight, clientHeight } = geometryRef.current;
            const atTop = scrollTop <= 0;
            const atBottom = scrollTop + clientHeight >= scrollHeight - 1;

            if ((atTop && deltaY < 0) || (atBottom && deltaY > 0)) {
                e.preventDefault();
            }

            touchStartY.current = touchY;
        },
        [enableTouchScroll]
    );

    const handleTouchEnd = useCallback(() => {
        if (!enableTouchScroll) return;
        isDragging.current = false;
    }, [enableTouchScroll]);

    const preventBackgroundScroll = useCallback(
        (e: WheelEvent) => {
            if (!isMenuOpen || !scrollState.isScrollable || !navRef.current) return;

            const { scrollTop, scrollHeight, clientHeight } = geometryRef.current;

            if (
                (scrollTop === 0 && e.deltaY < 0) ||
                (scrollTop + clientHeight >= scrollHeight && e.deltaY > 0)
            ) {
                e.preventDefault();
            }
        },
        [isMenuOpen, scrollState.isScrollable]
    );

    // Setup event listeners
    useEffect(() => {
        const navElement = navRef.current;
        if (!navElement) return;

        // Check scrollability on mount and when menu opens/closes
        checkScrollable();

        // Add scroll listener
        navElement.addEventListener('scroll', handleScroll, { passive: true });

        // Mouse events for desktop hover scrolling
        if (enableHoverScroll) {
            navElement.addEventListener('mouseenter', handleMouseEnter);
            navElement.addEventListener('mouseleave', handleMouseLeave);
        }

        // Touch events for mobile
        if (enableTouchScroll) {
            navElement.addEventListener('touchstart', handleTouchStart, { passive: true });
            navElement.addEventListener('touchmove', handleTouchMove, { passive: false });
            navElement.addEventListener('touchend', handleTouchEnd, { passive: true });
        }

        // Prevent background scroll
        if (isMenuOpen && scrollState.isScrollable) {
            document.addEventListener('wheel', preventBackgroundScroll, { passive: false });
            document.body.style.overflow = 'hidden';
        }

        return () => {
            navElement.removeEventListener('scroll', handleScroll);
            navElement.removeEventListener('mouseenter', handleMouseEnter);
            navElement.removeEventListener('mouseleave', handleMouseLeave);
            navElement.removeEventListener('touchstart', handleTouchStart);
            navElement.removeEventListener('touchmove', handleTouchMove);
            navElement.removeEventListener('touchend', handleTouchEnd);
            document.removeEventListener('wheel', preventBackgroundScroll);
            document.body.style.overflow = '';

            if (scrollTimeoutRef.current) {
                clearTimeout(scrollTimeoutRef.current);
            }
        };
    }, [
        isMenuOpen,
        scrollState.isScrollable,
        enableHoverScroll,
        enableTouchScroll,
        handleScroll,
        handleMouseEnter,
        handleMouseLeave,
        handleTouchStart,
        handleTouchMove,
        handleTouchEnd,
        preventBackgroundScroll,
        checkScrollable,
    ]);

    // Re-check scrollability when the window resizes or the nav itself changes size.
    // ResizeObserver is strictly better than `resize` for container-owned geometry
    // because it fires off-frame and only when the observed box changes.
    useEffect(() => {
        const handleResize = () => {
            checkScrollable();
        };

        window.addEventListener('resize', handleResize, { passive: true });

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined' && navRef.current) {
            resizeObserver = new ResizeObserver(() => {
                checkScrollable();
            });
            resizeObserver.observe(navRef.current);
        }

        return () => {
            window.removeEventListener('resize', handleResize);
            resizeObserver?.disconnect();
        };
    }, [checkScrollable]);

    // Smooth scroll to top when menu opens
    useEffect(() => {
        if (isMenuOpen && navRef.current) {
            navRef.current.scrollTo({
                top: 0,
                behavior: 'smooth',
            });
        }
    }, [isMenuOpen]);

    // Scroll to specific item (utility function)
    const scrollToItem = useCallback((index: number) => {
        if (!navRef.current) return;

        const items = navRef.current.querySelectorAll('a, button');
        const targetItem = items[index];

        if (targetItem) {
            targetItem.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });
        }
    }, []);

    return {
        navRef,
        scrollState,
        isHovering,
        isScrollable: scrollState.isScrollable,
        scrollToItem,
        checkScrollable,
    };
};
