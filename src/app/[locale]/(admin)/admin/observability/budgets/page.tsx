'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const ObservabilityBudgetsDashboard = dynamic(
    () =>
        import('@/components/admin/observability/ObservabilityDashboardBundle').then(
            (module) => module.ObservabilityBudgetsDashboard
        ),
    {
        ssr: false,
        loading: () => <AdminSkeleton />,
    }
);

export default function ObservabilityBudgetsPage() {
    return <ObservabilityBudgetsDashboard />;
}
