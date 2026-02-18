'use client';

import dynamic from 'next/dynamic';

const ConsentBanner = dynamic(() => import('./consent-banner'), { ssr: false });

export default function ConsentBannerWrapper() {
    return <ConsentBanner />;
}
