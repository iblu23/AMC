import PageIntroBackground from '@/components/PageIntroBackground';
import { PageSkeleton } from '@/components/SkeletonLoader';

/**
 * Procedures listing route skeleton.
 *
 * Renders instantly when a user clicks the procedures nav pill, before the
 * RSC payload that awaits `listProceduresInService` finishes streaming.
 * Geometry mirrors the live `pt-32 pb-24` shell so swap-in is layout-stable.
 */
export default function ProceduresLoading() {
    return (
        <div
            className="pt-32 pb-24 bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="zabiegi"
        >
            <PageIntroBackground />
            <PageSkeleton />
        </div>
    );
}
