import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { buildRedirectAliasMetadata } from '@/lib/redirectAliasMetadata';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return buildRedirectAliasMetadata(locale, '/nasze-centrum');
}

export default async function ServicesPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    permanentRedirect(`/${locale}/nasze-centrum`);
}
