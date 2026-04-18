'use client';

import dynamic from 'next/dynamic';

/**
 * Client-side wrapper that dynamically imports the actual CSS bundle
 * with ssr: false. This ensures the CSS files (feature-components, motion)
 * are NOT included in the initial server-rendered HTML as render-blocking
 * <link> tags. They load only after hydration, keeping them off the
 * critical render path.
 */
const DeferredStylesInner = dynamic(() => import('./DeferredStylesBundle'), {
    ssr: false,
    loading: () => null,
});

export function DeferredStylesLoader() {
    return <DeferredStylesInner />;
}
