'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const Partners = dynamic(() => import('@/components/Partners'), {
    ssr: false,
    loading: () => null,
});

const Footer = dynamic(() => import('@/components/Footer'), {
    ssr: false,
    loading: () => null,
});

const ChatWidget = dynamic(() => import('@/components/ChatWidget'), {
    ssr: false,
    loading: () => null,
});

export default function MarketingShell() {
    return (
        <>
            <Suspense fallback={null}>
                <Partners />
            </Suspense>
            <Suspense fallback={null}>
                <Footer />
            </Suspense>
            <Suspense fallback={null}>
                <ChatWidget />
            </Suspense>
        </>
    );
}
