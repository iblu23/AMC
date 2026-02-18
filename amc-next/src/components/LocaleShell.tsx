'use client';

import dynamic from 'next/dynamic';
import LandingHeader from '@/components/LandingHeader';

const Footer = dynamic(() => import('@/components/Footer'));
const Partners = dynamic(() => import('@/components/Partners'));
const ChatWidget = dynamic(() => import('@/components/ChatWidget'), { ssr: false });
const PremiumBackground = dynamic(() => import('@/components/PremiumBackground'), { ssr: false });

export default function LocaleShell({ children }: { children: React.ReactNode }) {
    return (
        <>
            <PremiumBackground />
            <LandingHeader />
            <main id="main-content" tabIndex={-1} className="relative z-10">
                {children}
            </main>
            <Partners />
            <Footer />
            <ChatWidget />
        </>
    );
}
