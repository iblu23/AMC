import { permanentRedirect } from 'next/navigation';

export default async function ServicesPage({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {
    const { locale } = await params;
    permanentRedirect(`/${locale}/nasze-centrum`);
}
