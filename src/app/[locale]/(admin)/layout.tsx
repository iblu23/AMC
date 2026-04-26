import { buildAdminSeoSchema } from '@/lib/adminSeoSchema';
import { serializeJsonLd } from '@/lib/jsonLd';
import { headers } from 'next/headers';
import AdminSessionManager from '@/components/admin/AdminSessionManager';
import { resolveCspNonceFromHeaders } from '@/lib/security/cspNonce';
import { AdminProviders } from '../adminProviders';

export default async function AdminLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    const cspNonce = resolveCspNonceFromHeaders(await headers());
    const schema = buildAdminSeoSchema({
        locale,
        pagePath: '/admin',
        pageName: 'AMC Admin Workspace',
        pageDescription:
            'Administrative workspace for content editing and SEO implementation settings.',
        includeSeoSettings: true,
    });

    return (
        <AdminProviders>
            <div className="min-h-screen bg-gray-100">
                <script
                    nonce={cspNonce}
                    suppressHydrationWarning
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
                />
                <AdminSessionManager locale={locale}>{children}</AdminSessionManager>
            </div>
        </AdminProviders>
    );
}
