'use client';

/**
 * Bundle file that holds the actual CSS imports for non-critical styles.
 * This is loaded via dynamic(() => import(...), { ssr: false }) to ensure
 * these CSS files are never render-blocking. They load after hydration.
 *
 * Deferred styles:
 * - components.deferred.css: .btn-premium*, .security-pillar-card*,
 *   .luxury-loader-* (route-transition overlay) — interactive-only or
 *   never above the fold on any marketing route.
 * - utilities.deferred.css: CSS Containment helpers + cross-browser
 *   compatibility layer (@supports fallbacks, vendor-prefix variants).
 * - feature-components.css: Gallery grids, staff portraits, liquid icons,
 *   prism buttons, parallax effects — all below-fold or interaction-only.
 * - motion.css: View Transitions API, route animations, keyframes —
 *   only needed after JS hydrates and user navigates.
 * - procedures-glass.css: --pg-* token layer and .pg-* utilities used
 *   only on procedure detail/listing views, below the fold on first paint.
 *
 * Import order matters: more-specific layers (component deferred, utilities
 * deferred) load first so they don't override the later feature/motion
 * rules, then the three visual feature sheets.
 */
import '../../styles/components.deferred.css';
import '../../styles/utilities.deferred.css';
import '../../styles/responsive.css';
import '../../styles/feature-components.css';
import '../../styles/motion.css';
import '../../styles/procedures-glass.css';

export default function DeferredStylesBundle() {
    return null;
}
