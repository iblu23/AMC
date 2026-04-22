'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const AdminDashboard = dynamic(() => import('@/components/admin/AdminDashboard'), {
    ssr: false,
    loading: () => <AdminSkeleton />,
});

export default function AdminPage() {
    return <AdminDashboard />;
}
