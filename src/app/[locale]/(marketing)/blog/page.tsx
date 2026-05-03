import { permanentRedirect } from 'next/navigation';

export default async function BlogPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    permanentRedirect(`/${locale}/aktualnosci`);
}
