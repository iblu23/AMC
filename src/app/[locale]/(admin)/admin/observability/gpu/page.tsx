'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const ObservabilityGpuDashboard = dynamic(
    () => import('@/components/admin/observability/ObservabilityGpuDashboard'),
    {
        ssr: false,
        loading: () => <AdminSkeleton />,
    }
);

export default function ObservabilityGpuPage() {
    return <ObservabilityGpuDashboard />;
}
