'use client';

import dynamic from 'next/dynamic';
import { use } from 'react';

const NewsArticleEditor = dynamic(
    () => import('@/components/admin/news-editor/NewsArticleEditor'),
    {
        ssr: false,
        loading: () => (
            <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
            </div>
        ),
    }
);

interface PageProps {
    params: Promise<{ id: string; locale: string }>;
}

export default function NewsArticleEditPage({ params }: PageProps) {
    const { id } = use(params);

    return (
        <div className="min-h-screen bg-gray-50 py-6 dark:bg-gray-950">
            <NewsArticleEditor articleId={id} />
        </div>
    );
}
