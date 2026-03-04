/**
 * Premium Loading Components
 *
 * A comprehensive loading overlay system for the AMC luxury medical platform.
 * Features:
 * - Full-screen overlay with glassmorphism design
 * - Customizable animation variants (ripple, pulse, orbit, wave, minimal)
 * - Progress indicators (circular, bar, dots, percent)
 * - WCAG accessibility compliance (ARIA live regions, focus management)
 * - Reduced motion support
 * - DOM readiness and critical asset detection
 * - Timeout safeguards
 */

export { PremiumLoadingOverlay, default } from './PremiumLoadingOverlay';
export type {
    LoadingAnimationVariant,
    LoadingProgressStyle,
    LoadingOverlayConfig,
    PremiumLoadingOverlayProps,
} from './PremiumLoadingOverlay';

export { LuxuryRouteLoading } from './LuxuryRouteLoading';

export { TextSkeleton, CardSkeleton, GallerySkeleton, ListSkeleton } from './ContentSkeleton';
