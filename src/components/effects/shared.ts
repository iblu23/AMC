/**
 * Shared types and constants for PhotoEffects modules
 */

// Theme-driven color tokens via CSS custom properties
export const LUXE = {
    get primary() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--primary-hex').trim() ||
            '#B29B89'
        );
    },
    get light() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() ||
            '#c4ad9d'
        );
    },
    get dark() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--warm-hex').trim() ||
            '#a08a78'
        );
    },
    get deepDark() {
        return (
            getComputedStyle(document.documentElement)
                .getPropertyValue('--muted-foreground-hex')
                .trim() || '#8a7568'
        );
    },
    get champagne() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() ||
            '#d5c8bc'
        );
    },
    get roseGold() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() ||
            '#c9a89a'
        );
    },
    get blush() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--accent-hex').trim() ||
            '#e8d5cc'
        );
    },
    get teal() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--secondary-hex').trim() ||
            '#7fb2a8'
        );
    },
    get cream() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--primary-hex').trim() ||
            '#faf8f6'
        );
    },
    get gold() {
        return (
            getComputedStyle(document.documentElement).getPropertyValue('--warm-hex').trim() ||
            '#c8a882'
        );
    },
};

export interface PhotoEffectProps {
    src: string;
    alt: string;
    className?: string;
    onClick?: () => void;
    index?: number;
    aspectRatio?: string;
    priority?: boolean;
    sizes?: string;
    width?: number;
    height?: number;
    blurDataURL?: string;
    children?: React.ReactNode;
}
