import type { Metadata } from 'next';
import { permanentRedirect } from 'next/navigation';
import { buildRedirectAliasMetadata } from '@/lib/redirectAliasMetadata';

function newsHubPath(locale: string): string {
    return locale === 'pl' ? '/aktualnosci' : '/news';
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    return buildRedirectAliasMetadata(locale, newsHubPath(locale));
}

export default async function BlogPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    permanentRedirect(`/${locale}${newsHubPath(locale)}`);
}
