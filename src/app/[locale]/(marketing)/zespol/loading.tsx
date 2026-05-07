import PageIntroBackground from '@/components/PageIntroBackground';
import { LuxuryRouteLoading } from '@/components/loading/LuxuryRouteLoading';

/**
 * Staff/team route skeleton.
 *
 * Renders instantly on nav click while the page awaits `listStaffInService`
 * and resolves Schema.org Physician JSON-LD blocks.
 */
export default function StaffLoading() {
    return (
        <div
            className="bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="zespol"
        >
            <PageIntroBackground />
            <LuxuryRouteLoading variant="staff" />
        </div>
    );
}
