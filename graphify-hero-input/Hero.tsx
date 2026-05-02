'use client';

// framer-motion intentionally removed from this module.
// Decorative layers use CSS; see src/styles/components.css.

import { memo, useState, useEffect, useCallback } from 'react';
import { optimizeForLCP } from '@/lib/images/imageOptimization';
import FacialSilhouette from './FacialSilhouette';
import FuturisticHeroPanel from './FuturisticHeroPanel';

interface HeroProps {
    locale: 'pl' | 'en' | 'de';
    headlineLine1Start: string;
    headlineHighlight: string;
    headlineLine2: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
}

const Hero = memo(
    ({
        locale,
        headlineLine1Start,
        headlineHighlight,
        headlineLine2,
        description,
        primaryCta,
        secondaryCta,
    }: HeroProps) => {
        const activeLocale = locale;
    const localePrefix = `/${activeLocale}`;
    const localizeHref = useCallback((href: string) => `${localePrefix}${href}`, [localePrefix]);

    const [showFacialSilhouette, setShowFacialSilhouette] = useState(false);
    useEffect(() => {
        // Optimize critical images for LCP
        optimizeForLCP('/Kwiatek.png', { width: 80, height: 80 });
        
        // Defer non-critical rendering to avoid blocking LCP
        const rafId = requestAnimationFrame(() => {
          requestAnimationFrame(() => setShowFacialSilhouette(true));
        });
        return () => cancelAnimationFrame(rafId);
    }, []);

    return (
        <section
            id="start"
            data-bp="hero"
            className="relative isolate min-h-screen flex items-center justify-center pt-32 pb-0 overflow-hidden"
        >
            <div
                className="absolute inset-0 z-0 pointer-events-none"
                style={{
                    maskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
                    WebkitMaskImage: 'linear-gradient(to bottom, black 85%, transparent 100%)',
                }}
            >
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-100/40 via-transparent to-transparent dark:from-purple-900/20" />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-amber-50/50 via-transparent to-transparent dark:from-amber-900/10" />

                {showFacialSilhouette && <FacialSilhouette className="z-10" />}

                <div className="absolute inset-0 bg-gradient-to-b from-white/42 via-transparent to-white/48 dark:from-black/52 dark:to-black/56 pointer-events-none" />
            </div>

            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20 relative z-20 pointer-events-auto">
                <div className="text-center">
                    <FuturisticHeroPanel
                        headlineLine1Start={headlineLine1Start}
                        headlineHighlight={headlineHighlight}
                        headlineLine2={headlineLine2}
                        description={description}
                        primaryCta={primaryCta}
                        secondaryCta={secondaryCta}
                        localizeHref={localizeHref}
                    />
                </div>
            </div>
        </section>
    );
    }
);

Hero.displayName = 'Hero';

export default Hero;
