'use client';

/**
 * Bundle file that holds the actual CSS imports for non-critical styles.
 * This is loaded via dynamic(() => import(...), { ssr: false }) to ensure
 * these CSS files are never render-blocking. They load after hydration.
 *
 * Deferred styles:
 * - feature-components.css: Gallery grids, staff portraits, liquid icons,
 *   prism buttons, parallax effects — all below-fold or interaction-only
 * - motion.css: View Transitions API, route animations, keyframes —
 *   only needed after JS hydrates and user navigates
 */
import '../../styles/feature-components.css';
import '../../styles/motion.css';

export default function DeferredStylesBundle() {
    return null;
}
