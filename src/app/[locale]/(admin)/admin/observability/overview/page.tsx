import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const ObservabilityOverviewDashboard = dynamic(
    () => import('@/components/observability/ObservabilityOverviewDashboard'),
    {
        loading: () => <AdminSkeleton />,
    }
);

export default function ObservabilityOverviewPage() {
    return (
        <Suspense fallback={<AdminSkeleton />}>
            <ObservabilityOverviewDashboard />
        </Suspense>
    );
}
