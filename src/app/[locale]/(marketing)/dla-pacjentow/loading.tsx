import PageIntroBackground from '@/components/PageIntroBackground';
import { LuxuryRouteLoading } from '@/components/loading/LuxuryRouteLoading';

/**
 * Patient information route skeleton.
 *
 * Matches the live page's `pt-32 pb-24` outer geometry so the swap to the
 * real `ForPatientsSection` content does not shift layout.
 */
export default function ForPatientsLoading() {
    return (
        <div
            className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="dla-pacjentow"
        >
            <PageIntroBackground />
            <LuxuryRouteLoading variant="blog" />
        </div>
    );
}
