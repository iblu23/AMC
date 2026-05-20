import type { CSSProperties } from 'react';

/** Shared glass surface tokens — aligned with SectionIntroPanel / DESIGN.md */

export const LOCAL_SEO_PLUM = 'rgba(46, 25, 43, 0.85)';
export const LOCAL_SEO_PLUM_MUTED = 'rgba(46, 25, 43, 0.72)';
export const LOCAL_SEO_PLUM_SOFT = 'rgba(46, 25, 43, 0.58)';

export const LOCAL_SEO_GLASS_SURFACE_STYLE: CSSProperties = {
    background: `linear-gradient(
        160deg,
        rgba(255, 253, 250, 0.76) 0%,
        rgba(252, 248, 242, 0.72) 45%,
        rgba(250, 245, 238, 0.68) 100%
    )`,
    backdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
    WebkitBackdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
    border: '1px solid rgba(206, 163, 120, 0.18)',
    boxShadow: '0 1px 0 rgba(255,255,255,0.92) inset, 0 8px 32px rgba(0,0,0,0.05)',
};

export const LOCAL_SEO_DECORATIVE_LINE =
    'linear-gradient(90deg, transparent 0%, rgba(174, 145, 157, 0.5) 12%, rgba(174, 145, 159, 0.5) 24%, rgba(151, 124, 137, 0.5) 36%, rgba(143, 116, 129, 0.5) 48%, rgba(134, 104, 119, 0.5) 60%, rgba(119, 82, 98, 0.5) 72%, rgba(91, 59, 74, 0.5) 84%, rgba(63, 33, 46, 0.5) 92%, transparent 100%)';
