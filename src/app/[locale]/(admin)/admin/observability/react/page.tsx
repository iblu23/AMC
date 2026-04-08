'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const ObservabilityReactDashboard = dynamic(
    () => import('@/components/admin/observability/ObservabilityReactDashboard'),
    {
        ssr: false,
        loading: () => <AdminSkeleton />,
    }
);

export default function ObservabilityReactPage() {
    return <ObservabilityReactDashboard />;
}
