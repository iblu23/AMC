'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const ObservabilityAssetsDashboard = dynamic(
    () =>
        import('@/components/admin/observability/ObservabilityDashboardBundle').then(
            (module) => module.ObservabilityAssetsDashboard
        ),
    {
        ssr: false,
        loading: () => <AdminSkeleton />,
    }
);

export default function ObservabilityAssetsPage() {
    return <ObservabilityAssetsDashboard />;
}
