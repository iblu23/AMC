'use client';

import { use, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface PageProps {
    params: Promise<{ id: string; locale: string }>;
}

export default function NewsArticleEditPage({ params }: PageProps) {
    const { id, locale } = use(params);
    const router = useRouter();

    useEffect(() => {
        router.replace(`/${locale}/admin/news/create?edit=${encodeURIComponent(id)}`);
    }, [id, locale, router]);

    return (
        <div className="flex min-h-[60vh] items-center justify-center" aria-busy="true">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600" />
        </div>
    );
}
