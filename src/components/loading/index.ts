/**
 * Loading Components
 *
 * Unified loading system for the AMC luxury medical platform.
 * Features:
 * - ThinkingOverlay: global fullscreen overlay with cycling thought-phrases
 * - Glassmorphism design aligned to DESIGN.md token authority
 * - WCAG AAA accessibility (ARIA live regions, focus management, reduced motion)
 * - Route-level and component-level skeleton loaders
 */

export { ThinkingOverlay, default } from './ThinkingOverlay';
export type {
    ThinkingOverlayConfig,
    ThinkingOverlayProps,
    PhraseRotationMode,
} from './ThinkingOverlay';

export { LuxuryRouteLoading } from './LuxuryRouteLoading';

export { LoadingBar, LoadingBarContainer } from './LoadingBar';
export type { LoadingBarProps, LoadingBarVariant, LoadingBarSize } from './LoadingBar';

export { TextSkeleton, CardSkeleton, GallerySkeleton, ListSkeleton } from './ContentSkeleton';
