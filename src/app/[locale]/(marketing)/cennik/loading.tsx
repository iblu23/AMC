import PageIntroBackground from '@/components/PageIntroBackground';
import { PriceListSkeletonShell } from '@/components/pricing/PriceListSkeletonShell';

/**
 * Price-list route skeleton.
 *
 * The live page already wraps `_PriceListServer` in a Suspense boundary that
 * renders `PriceListSkeletonShell` while orchestrator data resolves. This
 * `loading.tsx` ensures the same skeleton appears the *moment* the user
 * clicks the nav pill — without waiting for the RSC payload that carries
 * the JSON-LD/preload-hints/QueryProviders shell.
 */
export default function PriceListLoading() {
    return (
        <div
            className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-x-hidden"
            data-route-loading="cennik"
        >
            <PageIntroBackground />
            <section
                className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32 py-12"
                aria-busy="true"
                aria-live="polite"
            >
                <PriceListSkeletonShell />
            </section>
        </div>
    );
}
