'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import Footer from '@/components/Footer';

interface MarketingShellProps {
    year?: number;
}

const Partners = dynamic(() => import('@/components/Partners'), {
    ssr: false,
    loading: () => null,
});

const ChatWidget = dynamic(() => import('@/components/ChatWidget'), {
    ssr: false,
    loading: () => null,
});

export default function MarketingShell({ year }: MarketingShellProps) {
    return (
        <>
            <Suspense fallback={null}>
                <Partners />
            </Suspense>
            <Suspense fallback={null}>
                <Footer year={year} />
            </Suspense>
            <Suspense fallback={null}>
                <ChatWidget />
            </Suspense>
        </>
    );
}
