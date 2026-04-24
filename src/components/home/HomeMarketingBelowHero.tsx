'use client';

import type { ReactNode } from 'react';
import GalleryAboutSection from '@/components/landing/GalleryAboutSection';
import PartnersClient, { type PartnerLogoData } from '@/components/PartnersClient';

export type HomeMarketingBelowHeroProps = {
    /** Server-composed featured/news/testimonials; must not be imported here (uses `next/headers`). */
    children?: ReactNode;
    partnerLogos: PartnerLogoData[];
    partnerCopy: {
        label: string;
        title: string;
        description: string;
    };
};

/**
 * Single below-the-fold client boundary for the marketing homepage.
 * Bundles gallery + partners in one async chunk so shared modules (motion
 * primitives, framer-motion, scroll narrative) are not duplicated across
 * multiple `next/dynamic` graphs. Deferred server sections are passed as
 * `children` from the App Router page so they stay in the server graph.
 */
export default function HomeMarketingBelowHero({
    children,
    partnerLogos,
    partnerCopy,
}: HomeMarketingBelowHeroProps) {
    return (
        <>
            <div className="content-defer">
                <GalleryAboutSection />
            </div>
            {children}
            <div className="content-defer-sm">
                <PartnersClient partnerLogos={partnerLogos} copy={partnerCopy} />
            </div>
        </>
    );
}
