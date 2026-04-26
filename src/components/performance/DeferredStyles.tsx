'use client';

import dynamic from 'next/dynamic';

// Imports CSS as an async webpack chunk — no render-blocking <link> on SSR.
// CSS files: feature-components, motion, procedures-glass, components.deferred, utilities.deferred.
const DeferredCSSImport = dynamic(() => import('./DeferredCSSImport'), {
    ssr: false,
    loading: () => null,
});

export function DeferredStylesLoader() {
    return <DeferredCSSImport />;
}
