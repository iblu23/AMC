'use client';

import dynamic from 'next/dynamic';

const AdminDashboard = dynamic(() => import('@/components/admin/AdminDashboard'), {
    ssr: false,
    loading: () => (
        <div className="min-h-screen flex items-center justify-center bg-[#F4F6F8]">
            <div className="flex flex-col items-center gap-4">
                <div className="animate-spin rounded-full h-10 w-10 border-2 border-[#E2E6EA] border-t-[#1D5394]" />
                <p className="text-sm text-[#8FA0B4] tracking-wide uppercase font-medium">
                    Loading
                </p>
            </div>
        </div>
    ),
});

export default function AdminPage() {
    return <AdminDashboard />;
}
