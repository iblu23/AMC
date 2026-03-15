import AdminSessionManager from '@/components/admin/AdminSessionManager';

export default async function LocalizedAdminLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;

    return <AdminSessionManager locale={locale}>{children}</AdminSessionManager>;
}
