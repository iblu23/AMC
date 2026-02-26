import { AdminSkeleton } from '@/components/SkeletonLoader';

/**
 * Next.js route-level loading boundary for all /[locale]/admin/* routes.
 * Shown instantly on navigation before any data fetching begins.
 */
export default function AdminLoading() {
    return <AdminSkeleton />;
}
