'use client';

import dynamic from 'next/dynamic';
import { AdminSkeleton } from '@/components/SkeletonLoader';

const AdminApp = dynamic(() => import('@/components/admin/AdminApp'), {
    ssr: false,
    loading: () => <AdminSkeleton />,
});

export default function AdminPage() {
    return <AdminApp />;
}
