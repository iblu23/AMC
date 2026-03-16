'use client';

import { useSearchParams } from 'next/navigation';
import AdminLogin from '@/components/admin/AdminLogin';

export default function AdminLoginPage() {
    const searchParams = useSearchParams();
    const reason = searchParams.get('reason') ?? undefined;

    return (
        <>
            <AdminLogin reason={reason} />
        </>
    );
}
