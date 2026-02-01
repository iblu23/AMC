export const announceToScreenReader = (
    message: string,
    priority: 'polite' | 'assertive' = 'polite'
): void => {
    const announcement = document.createElement('div');
    announcement.setAttribute('role', 'status');
    announcement.setAttribute('aria-live', priority);
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;

    document.body.appendChild(announcement);

    setTimeout(() => {
        document.body.removeChild(announcement);
    }, 1000);
};

export const trapFocus = (element: HTMLElement): ((e: KeyboardEvent) => void) => {
    const focusableElements = element.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    return (e: KeyboardEvent): void => {
        if (e.key !== 'Tab') return;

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
    };
};

export const getAriaLabel = (text: string, context?: string): string => {
    return context ? `${text}, ${context}` : text;
};

export const setPageTitle = (title: string): void => {
    document.title = title;
    announceToScreenReader(`Navigated to ${title}`);
};
