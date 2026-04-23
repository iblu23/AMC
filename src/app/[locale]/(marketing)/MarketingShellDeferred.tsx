'use client';

import Footer from '@/components/Footer';
import ChatWidget from '@/components/ChatWidget';

interface MarketingShellDeferredProps {
    year?: number;
    showChat: boolean;
}

/** Single below-fold chunk: footer + chat (both were separate next/dynamic imports). */
export default function MarketingShellDeferred({ year, showChat }: MarketingShellDeferredProps) {
    return (
        <>
            <Footer year={year} />
            {showChat ? <ChatWidget /> : null}
        </>
    );
}
