'use client';

import AboutSection from '@/components/AboutSection';
import FeaturedGallery from '@/components/FeaturedGallery';
import { TeamPhotosCarousel } from '@/components/TeamPhotosCarousel';

export interface GalleryAboutLazyProps {
    localizeHref: (href: string) => string;
}

/**
 * Single below-fold lazy chunk: about copy, team carousel, and featured gallery.
 * Loaded once when GalleryAboutSection becomes visible (see parent dynamic()).
 */
export default function GalleryAboutLazy({ localizeHref }: GalleryAboutLazyProps) {
    return (
        <>
            <div className="h-full max-w-5xl mx-auto w-full">
                <AboutSection />
            </div>
            <div data-bp="about-team-carousel" className="w-full max-w-5xl mx-auto">
                <TeamPhotosCarousel localizeHref={localizeHref} />
            </div>
            <div className="w-full max-w-5xl mx-auto aspect-[16/11] max-h-[78vh]">
                <FeaturedGallery />
            </div>
        </>
    );
}
