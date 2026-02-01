/**
 * Enhanced accessibility utilities with modern ARIA patterns and advanced screen reader support
 * Implements WCAG 2.1 AA compliance and latest accessibility best practices
 */

// Screen reader announcement priorities
export type AnnouncementPriority = 'polite' | 'assertive' | 'off';

// Focus management types
export type FocusTarget = HTMLElement | string | (() => HTMLElement | null);

// Color contrast ratios
export const CONTRAST_RATIOS = {
    AA_NORMAL: 4.5,
    AA_LARGE: 3,
    AAA_NORMAL: 7,
    AAA_LARGE: 4.5,
} as const;

/**
 * Enhanced screen reader announcement with better lifecycle management
 */
export const announceToScreenReader = (
    message: string,
    priority: AnnouncementPriority = 'polite',
    options: {
        delay?: number;
        cleanup?: number;
        atomic?: boolean;
        relevant?: string;
    } = {}
): void => {
    const { delay = 0, cleanup = 1000, atomic = true, relevant = 'all' } = options;

    const announce = () => {
        const announcement = document.createElement('div');
        announcement.setAttribute('role', 'status');
        announcement.setAttribute('aria-live', priority);
        announcement.setAttribute('aria-atomic', atomic ? 'true' : 'false');
        announcement.setAttribute('aria-relevant', relevant);
        announcement.className =
            'sr-only absolute -m-1 h-1 w-1 overflow-hidden whitespace-nowrap border-0 p-0 clip-[rect(0,0,0,0)]';
        announcement.textContent = message;

        // Add unique ID for tracking
        const id = `announcement-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        announcement.id = id;

        document.body.appendChild(announcement);

        // Clean up after specified time
        setTimeout(() => {
            const element = document.getElementById(id);
            if (element && element.parentNode) {
                element.parentNode.removeChild(element);
            }
        }, cleanup);
    };

    if (delay > 0) {
        setTimeout(announce, delay);
    } else {
        announce();
    }
};

/**
 * Enhanced focus trap with better keyboard navigation
 */
export const createFocusTrap = (
    element: HTMLElement,
    options: {
        initialFocus?: FocusTarget;
        returnFocusOnDeactivate?: boolean;
        escapeDeactivates?: boolean;
        clickOutsideDeactivates?: boolean;
        allowOutsideClick?: boolean;
    } = {}
) => {
    const {
        initialFocus,
        returnFocusOnDeactivate = true,
        escapeDeactivates = true,
        clickOutsideDeactivates = true,
        allowOutsideClick = false,
    } = options;

    let previousActiveElement: HTMLElement | null = null;
    let isActive = false;

    const getFocusableElements = (): HTMLElement[] => {
        const focusableSelectors = [
            'a[href]',
            'button:not([disabled])',
            'textarea:not([disabled])',
            'input:not([disabled]):not([type="hidden"])',
            'select:not([disabled])',
            '[tabindex]:not([tabindex="-1"])',
            '[contenteditable="true"]',
            'audio[controls]',
            'video[controls]',
            'iframe',
            'embed',
            'object',
            'summary',
            'dialog',
        ].join(', ');

        return Array.from(element.querySelectorAll<HTMLElement>(focusableSelectors)).filter(
            (el) => {
                // Additional visibility checks
                const style = window.getComputedStyle(el);
                return (
                    style.display !== 'none' &&
                    style.visibility !== 'hidden' &&
                    !el.hasAttribute('aria-hidden') &&
                    el.offsetParent !== null
                );
            }
        );
    };

    const getInitialFocusElement = (): HTMLElement | null => {
        if (typeof initialFocus === 'string') {
            return element.querySelector(initialFocus);
        }
        if (typeof initialFocus === 'function') {
            return initialFocus();
        }
        if (initialFocus instanceof HTMLElement) {
            return initialFocus;
        }

        // Default: first focusable element or the container itself
        const focusableElements = getFocusableElements();
        return focusableElements[0] || element;
    };

    const handleKeyDown = (e: KeyboardEvent): void => {
        if (!isActive) return;

        const focusableElements = getFocusableElements();
        const firstElement = focusableElements[0];
        const lastElement = focusableElements[focusableElements.length - 1];

        if (e.key === 'Tab') {
            if (focusableElements.length === 0) {
                e.preventDefault();
                return;
            }

            if (e.shiftKey) {
                if (document.activeElement === firstElement) {
                    e.preventDefault();
                    lastElement?.focus();
                }
            } else {
                if (document.activeElement === lastElement) {
                    e.preventDefault();
                    firstElement?.focus();
                }
            }
        } else if (e.key === 'Escape' && escapeDeactivates) {
            e.preventDefault();
            deactivate();
        }
    };

    const handleClick = (e: MouseEvent): void => {
        if (!isActive || allowOutsideClick) return;

        const target = e.target as Node;
        if (!element.contains(target) && clickOutsideDeactivates) {
            e.preventDefault();
            deactivate();
        }
    };

    const activate = (): void => {
        if (isActive) return;

        previousActiveElement = document.activeElement as HTMLElement;
        isActive = true;

        document.addEventListener('keydown', handleKeyDown, true);
        document.addEventListener('click', handleClick, true);

        // Set initial focus
        const initialElement = getInitialFocusElement();
        if (initialElement) {
            initialElement.focus();
            announceToScreenReader('Dialog opened', 'assertive');
        }
    };

    const deactivate = (): void => {
        if (!isActive) return;

        isActive = false;

        document.removeEventListener('keydown', handleKeyDown, true);
        document.removeEventListener('click', handleClick, true);

        // Return focus
        if (returnFocusOnDeactivate && previousActiveElement) {
            previousActiveElement.focus();
            announceToScreenReader('Dialog closed', 'assertive');
        }

        previousActiveElement = null;
    };

    return { activate, deactivate, isActive: () => isActive };
};

/**
 * Enhanced color contrast checker with WCAG 2.1 compliance
 */
export const checkColorContrast = (
    foreground: string,
    background: string,
    fontSize: number = 16,
    isBold: boolean = false
): {
    ratio: number;
    level: 'AAA' | 'AA' | 'Fail';
    passes: {
        AA: boolean;
        AAA: boolean;
    };
} => {
    // Convert colors to RGB values
    const getRGB = (color: string): [number, number, number] => {
        const div = document.createElement('div');
        div.style.color = color;
        document.body.appendChild(div);
        const rgb = window.getComputedStyle(div).color;
        document.body.removeChild(div);

        const match = rgb.match(/\d+/g);
        return match ? [parseInt(match[0]), parseInt(match[1]), parseInt(match[2])] : [0, 0, 0];
    };

    // Calculate relative luminance
    const getLuminance = (r: number, g: number, b: number): number => {
        const [rs, gs, bs] = [r, g, b].map((c) => {
            c = c / 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    };

    const fgRGB = getRGB(foreground);
    const bgRGB = getRGB(background);

    const fgLuminance = getLuminance(fgRGB[0], fgRGB[1], fgRGB[2]);
    const bgLuminance = getLuminance(bgRGB[0], bgRGB[1], bgRGB[2]);

    const lighter = Math.max(fgLuminance, bgLuminance);
    const darker = Math.min(fgLuminance, bgLuminance);
    const ratio = (lighter + 0.05) / (darker + 0.05);

    // Determine required contrast based on text size
    const isLargeText = fontSize >= 18 || (fontSize >= 14 && isBold);
    const aaRequired = isLargeText ? CONTRAST_RATIOS.AA_LARGE : CONTRAST_RATIOS.AA_NORMAL;
    const aaaRequired = isLargeText ? CONTRAST_RATIOS.AAA_LARGE : CONTRAST_RATIOS.AAA_NORMAL;

    const passesAA = ratio >= aaRequired;
    const passesAAA = ratio >= aaaRequired;

    return {
        ratio: Math.round(ratio * 100) / 100,
        level: passesAAA ? 'AAA' : passesAA ? 'AA' : 'Fail',
        passes: {
            AA: passesAA,
            AAA: passesAAA,
        },
    };
};

/**
 * Enhanced keyboard navigation utilities
 */
export const createKeyboardNavigation = (
    container: HTMLElement,
    options: {
        direction?: 'horizontal' | 'vertical' | 'grid';
        loop?: boolean;
        skipDisabled?: boolean;
        activateOnFocus?: boolean;
    } = {}
) => {
    const {
        direction = 'horizontal',
        loop = true,
        skipDisabled = true,
        activateOnFocus = false,
    } = options;

    const getNavigableElements = (): HTMLElement[] => {
        return Array.from(
            container.querySelectorAll<HTMLElement>(
                '[role="menuitem"], [role="tab"], [role="option"], button, a[href]'
            )
        ).filter((el) => {
            if (
                skipDisabled &&
                (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true')
            ) {
                return false;
            }
            const style = window.getComputedStyle(el);
            return style.display !== 'none' && style.visibility !== 'hidden';
        });
    };

    const getCurrentIndex = (): number => {
        const elements = getNavigableElements();
        return elements.findIndex((el) => el === document.activeElement);
    };

    const focusElement = (element: HTMLElement): void => {
        element.focus();
        if (activateOnFocus) {
            element.click();
        }
    };

    const handleKeyDown = (e: KeyboardEvent): void => {
        const elements = getNavigableElements();
        const currentIndex = getCurrentIndex();

        if (currentIndex === -1) return;

        let nextIndex = currentIndex;

        switch (e.key) {
            case 'ArrowRight':
                if (direction === 'horizontal' || direction === 'grid') {
                    e.preventDefault();
                    nextIndex = currentIndex + 1;
                    if (nextIndex >= elements.length) {
                        nextIndex = loop ? 0 : currentIndex;
                    }
                }
                break;

            case 'ArrowLeft':
                if (direction === 'horizontal' || direction === 'grid') {
                    e.preventDefault();
                    nextIndex = currentIndex - 1;
                    if (nextIndex < 0) {
                        nextIndex = loop ? elements.length - 1 : currentIndex;
                    }
                }
                break;

            case 'ArrowDown':
                if (direction === 'vertical' || direction === 'grid') {
                    e.preventDefault();
                    if (direction === 'grid') {
                        // Calculate grid navigation (assuming equal width items)
                        const containerRect = container.getBoundingClientRect();
                        const currentRect = elements[currentIndex].getBoundingClientRect();
                        const itemWidth = currentRect.width;
                        const itemsPerRow = Math.floor(containerRect.width / itemWidth);
                        nextIndex = currentIndex + itemsPerRow;
                        if (nextIndex >= elements.length) {
                            nextIndex = loop ? currentIndex % itemsPerRow : currentIndex;
                        }
                    } else {
                        nextIndex = currentIndex + 1;
                        if (nextIndex >= elements.length) {
                            nextIndex = loop ? 0 : currentIndex;
                        }
                    }
                }
                break;

            case 'ArrowUp':
                if (direction === 'vertical' || direction === 'grid') {
                    e.preventDefault();
                    if (direction === 'grid') {
                        const containerRect = container.getBoundingClientRect();
                        const currentRect = elements[currentIndex].getBoundingClientRect();
                        const itemWidth = currentRect.width;
                        const itemsPerRow = Math.floor(containerRect.width / itemWidth);
                        nextIndex = currentIndex - itemsPerRow;
                        if (nextIndex < 0) {
                            nextIndex = loop
                                ? elements.length - itemsPerRow + (currentIndex % itemsPerRow)
                                : currentIndex;
                            if (nextIndex >= elements.length) nextIndex = elements.length - 1;
                        }
                    } else {
                        nextIndex = currentIndex - 1;
                        if (nextIndex < 0) {
                            nextIndex = loop ? elements.length - 1 : currentIndex;
                        }
                    }
                }
                break;

            case 'Home':
                e.preventDefault();
                nextIndex = 0;
                break;

            case 'End':
                e.preventDefault();
                nextIndex = elements.length - 1;
                break;

            case 'Enter':
            case ' ':
                if (!activateOnFocus) {
                    e.preventDefault();
                    elements[currentIndex].click();
                }
                break;
        }

        if (nextIndex !== currentIndex && elements[nextIndex]) {
            focusElement(elements[nextIndex]);
        }
    };

    container.addEventListener('keydown', handleKeyDown);

    return {
        destroy: () => {
            container.removeEventListener('keydown', handleKeyDown);
        },
    };
};

/**
 * Live region manager for dynamic content updates
 */
export class LiveRegionManager {
    private static instance: LiveRegionManager;
    private regions: Map<string, HTMLElement> = new Map();

    private constructor() {}

    static getInstance(): LiveRegionManager {
        if (!LiveRegionManager.instance) {
            LiveRegionManager.instance = new LiveRegionManager();
        }
        return LiveRegionManager.instance;
    }

    createRegion(
        id: string,
        level: AnnouncementPriority = 'polite',
        atomic: boolean = false
    ): HTMLElement {
        if (this.regions.has(id)) {
            return this.regions.get(id)!;
        }

        const region = document.createElement('div');
        region.id = `live-region-${id}`;
        region.setAttribute('aria-live', level);
        region.setAttribute('aria-atomic', atomic ? 'true' : 'false');
        region.className =
            'sr-only absolute -m-1 h-1 w-1 overflow-hidden whitespace-nowrap border-0 p-0 clip-[rect(0,0,0,0)]';

        document.body.appendChild(region);
        this.regions.set(id, region);

        return region;
    }

    announce(regionId: string, message: string, clear: boolean = true): void {
        const region = this.regions.get(regionId);
        if (!region) return;

        if (clear) {
            region.textContent = '';
            // Force screen readers to notice the change
            setTimeout(() => {
                region.textContent = message;
            }, 10);
        } else {
            region.textContent += (region.textContent ? ' ' : '') + message;
        }
    }

    removeRegion(id: string): void {
        const region = this.regions.get(id);
        if (region && region.parentNode) {
            region.parentNode.removeChild(region);
            this.regions.delete(id);
        }
    }

    clear(regionId: string): void {
        const region = this.regions.get(regionId);
        if (region) {
            region.textContent = '';
        }
    }

    clearAll(): void {
        this.regions.forEach((region) => {
            region.textContent = '';
        });
    }
}

/**
 * Reduced motion detection and handling
 */
export const prefersReducedMotion = (): boolean => {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export const createMotionMediaQuery = (callback: (matches: boolean) => void): (() => void) => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => callback(e.matches);

    mediaQuery.addEventListener('change', handler);
    callback(mediaQuery.matches); // Initial call

    return () => mediaQuery.removeEventListener('change', handler);
};

/**
 * High contrast mode detection
 */
export const prefersHighContrast = (): boolean => {
    return (
        window.matchMedia('(prefers-contrast: more)').matches ||
        window.matchMedia('(-ms-high-contrast: active)').matches
    );
};

/**
 * Enhanced skip link functionality
 */
export const createSkipLink = (
    target: string | HTMLElement,
    text: string = 'Skip to main content'
): HTMLAnchorElement => {
    const skipLink = document.createElement('a');
    skipLink.href = typeof target === 'string' ? `#${target}` : '#';
    skipLink.textContent = text;
    skipLink.className =
        'skip-link sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:rounded focus:shadow-lg';

    skipLink.addEventListener('click', (e) => {
        e.preventDefault();
        const targetElement = typeof target === 'string' ? document.getElementById(target) : target;

        if (targetElement) {
            // Temporarily make target focusable if it isn't already
            const originalTabIndex = targetElement.getAttribute('tabindex');
            if (
                !originalTabIndex &&
                !targetElement.matches('a[href], button, input, textarea, select')
            ) {
                targetElement.setAttribute('tabindex', '-1');
            }

            targetElement.focus();
            targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });

            // Announce to screen readers
            announceToScreenReader(`Skipped to ${text.toLowerCase()}`, 'assertive');

            // Restore original tabindex
            if (!originalTabIndex && targetElement.getAttribute('tabindex') === '-1') {
                targetElement.removeAttribute('tabindex');
            }
        }
    });

    return skipLink;
};

/**
 * ARIA attributes helpers
 */
export const setARIAAttributes = (
    element: HTMLElement,
    attributes: Record<string, string | boolean | null>
): void => {
    Object.entries(attributes).forEach(([key, value]) => {
        const ariaKey = key.startsWith('aria-') ? key : `aria-${key}`;

        if (value === null || value === false) {
            element.removeAttribute(ariaKey);
        } else {
            element.setAttribute(ariaKey, String(value));
        }
    });
};

/**
 * Create accessible disclosure pattern (collapsible content)
 */
export const createDisclosure = (
    trigger: HTMLElement,
    content: HTMLElement,
    options: {
        expanded?: boolean;
        animate?: boolean;
    } = {}
): {
    toggle: () => void;
    expand: () => void;
    collapse: () => void;
    isExpanded: () => boolean;
} => {
    const { expanded = false, animate = true } = options;

    // Set up ARIA attributes
    const triggerId = trigger.id || `disclosure-trigger-${Date.now()}`;
    const contentId = content.id || `disclosure-content-${Date.now()}`;

    trigger.id = triggerId;
    content.id = contentId;

    setARIAAttributes(trigger, {
        'aria-controls': contentId,
        'aria-expanded': expanded,
    });

    setARIAAttributes(content, {
        'aria-labelledby': triggerId,
    });

    // Set initial state
    if (!expanded) {
        content.style.display = 'none';
    }

    const updateState = (isExpanded: boolean): void => {
        setARIAAttributes(trigger, { 'aria-expanded': isExpanded });

        if (animate && 'animate' in content) {
            // Use Web Animations API if available
            if (isExpanded) {
                content.style.display = '';
                content.animate(
                    [
                        { opacity: 0, height: '0px' },
                        { opacity: 1, height: `${content.scrollHeight}px` },
                    ],
                    {
                        duration: prefersReducedMotion() ? 0 : 200,
                        easing: 'ease-out',
                    }
                );
            } else {
                content
                    .animate(
                        [
                            { opacity: 1, height: `${content.scrollHeight}px` },
                            { opacity: 0, height: '0px' },
                        ],
                        {
                            duration: prefersReducedMotion() ? 0 : 200,
                            easing: 'ease-in',
                        }
                    )
                    .addEventListener('finish', () => {
                        content.style.display = 'none';
                    });
            }
        } else {
            content.style.display = isExpanded ? '' : 'none';
        }

        // Announce to screen readers
        announceToScreenReader(`Content ${isExpanded ? 'expanded' : 'collapsed'}`, 'polite');
    };

    const toggle = (): void => {
        const isExpanded = trigger.getAttribute('aria-expanded') === 'true';
        updateState(!isExpanded);
    };

    const expand = (): void => updateState(true);
    const collapse = (): void => updateState(false);
    const isExpanded = (): boolean => trigger.getAttribute('aria-expanded') === 'true';

    // Add click handler
    trigger.addEventListener('click', toggle);

    // Add keyboard support
    trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggle();
        }
    });

    return { toggle, expand, collapse, isExpanded };
};

// Export singleton instance
export const liveRegionManager = LiveRegionManager.getInstance();
