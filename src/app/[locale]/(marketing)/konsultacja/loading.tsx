import PageIntroBackground from '@/components/PageIntroBackground';
import { LuxuryRouteLoading } from '@/components/loading/LuxuryRouteLoading';

/**
 * Consultation route skeleton — applies to both /konsultacja and the
 * /konsultacje redirect target. The CTA in the landing header points at
 * `/konsultacje`, which 308s to `/konsultacja`; this skeleton renders the
 * moment Next.js commits the segment, before `ConsultationPage` hydrates.
 */
export default function ConsultationLoading() {
    return (
        <div
            className="bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="konsultacja"
        >
            <PageIntroBackground />
            <LuxuryRouteLoading variant="staff" />
        </div>
    );
}
