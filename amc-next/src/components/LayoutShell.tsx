'use client';

import dynamic from 'next/dynamic';

const LandingHeader = dynamic(() => import('@/components/LandingHeader'), { ssr: false });
const Footer = dynamic(() => import('@/components/Footer'), { ssr: false });
const ChatWidget = dynamic(() => import('@/components/ChatWidget'), { ssr: false });

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <LandingHeader />
      <div className="pt-20">
        {children}
      </div>
      <Footer />
      <ChatWidget />
    </>
  );
}
