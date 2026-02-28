import { redirect } from 'next/navigation';

interface PageProps {
    params: Promise<{ id: string; locale: string }>;
}

export default async function NewsArticleEditPage({ params }: PageProps) {
    const { id, locale } = await params;
    redirect(`/${locale}/admin/news/create?edit=${encodeURIComponent(id)}`);
}
