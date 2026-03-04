import { LuxuryRouteLoading } from '@/components/loading/LuxuryRouteLoading';

/**
 * Next.js route-level loading boundary for all /[locale]/admin/* routes.
 * Shown instantly on navigation before any data fetching begins.
 */
export default function AdminLoading() {
    return <LuxuryRouteLoading variant="admin" />;
}
