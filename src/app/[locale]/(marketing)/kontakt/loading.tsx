import PageIntroBackground from '@/components/PageIntroBackground';
import { LuxuryRouteLoading } from '@/components/loading/LuxuryRouteLoading';

/**
 * Contact route skeleton.
 *
 * The live page dynamically imports `Contact` (form + map). Skeleton matches
 * the shell padding so the contact form drops into place without shifting.
 */
export default function ContactLoading() {
    return (
        <div
            className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="kontakt"
        >
            <PageIntroBackground />
            <LuxuryRouteLoading variant="staff" />
        </div>
    );
}
