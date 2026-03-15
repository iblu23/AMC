'use client';

import { useParams, useSearchParams } from 'next/navigation';
import AdminLogin from '@/components/admin/AdminLogin';
import { buildAdminSeoSchema } from '@/lib/adminSeoSchema';

export default function AdminLoginPage() {
    const params = useParams<{ locale?: string }>();
    const searchParams = useSearchParams();
    const locale =
        params?.locale === 'en' || params?.locale === 'de' || params?.locale === 'pl'
            ? params.locale
            : 'pl';
    const reason = searchParams.get('reason') ?? undefined;

    const schema = buildAdminSeoSchema({
        locale,
        pagePath: '/admin/login',
        pageName: 'AMC Admin Login',
        pageDescription: 'Secure login page for the AMC administration panel.',
    });

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
            />
            <AdminLogin reason={reason} />
        </>
    );
}
