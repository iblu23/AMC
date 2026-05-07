import PageIntroBackground from '@/components/PageIntroBackground';
import { LuxuryRouteLoading } from '@/components/loading/LuxuryRouteLoading';

/**
 * News/articles route skeleton.
 *
 * Mounts during the gap between Link click and the `NewsPageClient` chunk
 * arriving with hydrated content.
 */
export default function NewsLoading() {
    return (
        <div
            className="bg-transparent min-h-screen relative overflow-hidden"
            data-route-loading="aktualnosci"
        >
            <PageIntroBackground />
            <LuxuryRouteLoading variant="blog" />
        </div>
    );
}
