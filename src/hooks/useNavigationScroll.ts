import { useState, useEffect, useRef, useCallback } from 'react';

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

    // Check if navigation is scrollable
    const checkScrollable = useCallback(() => {
        if (!navRef.current) return;

        const { scrollHeight, clientHeight } = navRef.current;
        const isScrollable = scrollHeight > clientHeight + 10; // 10px buffer

        setScrollState((prev) => ({
            ...prev,
            isScrollable,
            scrollHeight,
            clientHeight,
        }));
    }, []);

    // Handle scroll events
    const handleScroll = useCallback(() => {
        if (!navRef.current) return;

        const scrollTop = navRef.current.scrollTop;

        setScrollState((prev) => ({
            ...prev,
            scrollTop,
            isScrolling: true,
        }));

        // Clear existing timeout
        if (scrollTimeoutRef.current) {
            clearTimeout(scrollTimeoutRef.current);
        }

        // Set scrolling to false after scroll ends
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
            const navElement = navRef.current;
            const atTop = navElement.scrollTop <= 0;
            const atBottom =
                navElement.scrollTop + navElement.clientHeight >= navElement.scrollHeight - 1;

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

    // Prevent background scroll when menu is open and scrollable
    const preventBackgroundScroll = useCallback(
        (e: WheelEvent) => {
            if (!isMenuOpen || !scrollState.isScrollable || !navRef.current) return;

            const navElement = navRef.current;
            const { scrollTop, scrollHeight, clientHeight } = navElement;

            // Prevent background scroll when at boundaries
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

    // Re-check scrollability when window resizes
    useEffect(() => {
        const handleResize = () => {
            checkScrollable();
        };

        window.addEventListener('resize', handleResize, { passive: true });
        return () => window.removeEventListener('resize', handleResize);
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
