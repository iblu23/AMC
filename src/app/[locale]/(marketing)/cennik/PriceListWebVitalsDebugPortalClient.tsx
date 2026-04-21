'use client';

import dynamic from 'next/dynamic';

const PriceListWebVitalsDebugPortal = dynamic(
    () =>
        import('@/components/performance/PriceListWebVitalsDebugPortal').then((mod) => ({
            default: mod.PriceListWebVitalsDebugPortal,
        })),
    { ssr: false }
);

type PriceListWebVitalsDebugPortalClientProps = {
    enabled: boolean;
};

export function PriceListWebVitalsDebugPortalClient({
    enabled,
}: PriceListWebVitalsDebugPortalClientProps) {
    if (!enabled) {
        return null;
    }

    return <PriceListWebVitalsDebugPortal />;
}
