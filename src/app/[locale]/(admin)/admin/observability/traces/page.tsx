'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const ObservabilityTracesDashboard = dynamic(
    () => import('@/components/admin/observability/ObservabilityTracesDashboard'),
    {
        ssr: false,
        loading: () => <AdminSkeleton />,
    }
);

export default function ObservabilityTracesPage() {
    return <ObservabilityTracesDashboard />;
}
