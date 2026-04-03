'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import Script from 'next/script';

// Import split components
import FacilityStats from './OurCenter/FacilityStats';
import FounderSection from './OurCenter/FounderSection';
import FivePillarsSection from './OurCenter/FivePillarsSection';
import TechnologyFeatures from './OurCenter/TechnologyFeatures';
import CenterGallery from './OurCenter/CenterGallery';
import SectionIntroPanel from './SectionIntroPanel';

type OurCenterContentProps = {
    cspNonce?: string;
};

const OurCenterContent = ({ cspNonce }: OurCenterContentProps) => {
    const { t } = useTranslation();
    const introHeadlineColor = 'rgb(119, 82, 98)';

    const introTitleSegments = t('ourCenter.intro.title')
        .split(/\s+/)
        .map((segment) => segment.trim())
        .filter(Boolean);

    // Format the title for display
    const formattedTitle = (
        <span
            style={{
                color: introHeadlineColor,
            }}
        >
            {introTitleSegments.map((segment, index) => (
                <span key={segment + index} className="block">
                    {segment}
                </span>
            ))}
        </span>
    );

    return (
        <div className="space-y-8">
            {/* 1. Intro - Luxurious Glass Panel Design */}
            <section
                data-bp="center-intro"
                className="relative pt-12 pb-16 overflow-visible bg-transparent"
            >
                <SectionIntroPanel title={formattedTitle} />
            </section>

            {/* 1b. Founder & Owner Section */}
            <FounderSection />

            {/* 2. Social Media Feed Section */}
            <section data-bp="video-social" className="py-12 overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="max-w-4xl mx-auto">
                        {/* Premium Glass Panel Video Container */}
                        <motion.div
                            className="relative group"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-3xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.2) 0%, rgba(139, 92, 246, 0.08) 40%, transparent 70%)',
                                }}
                            />

                            {/* Layer 1: Secondary warmth glow */}
                            <div
                                className="absolute -inset-3 rounded-[2rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.15) 0%, transparent 50%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <div className="relative rounded-[2rem] overflow-hidden">
                                {/* Gradient border effect */}
                                <div className="absolute inset-0 rounded-[2rem] p-px">
                                    <div
                                        className="w-full h-full rounded-[2rem]"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                        }}
                                    />
                                </div>

                                {/* Glass background layers */}
                                <div
                                    className="relative rounded-[2rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                    style={{
                                        boxShadow:
                                            '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                    }}
                                >
                                    {/* Subtle inner glow */}
                                    <div
                                        className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                        }}
                                    />

                                    {/* Video container */}
                                    <div className="relative w-full h-full aspect-video overflow-hidden rounded-[2rem]">
                                        <div className="h-full w-full overflow-y-auto">
                                            <div
                                                className="embedsocial-hashtag"
                                                data-ref="8f77b6938ab3af33baf6e87e397c2dede283b513"
                                                data-lazyload="yes"
                                            />
                                        </div>
                                        <Script
                                            id="EmbedSocialHashtagScript"
                                            nonce={cspNonce}
                                            src="https://embedsocial.com/cdn/ht.js"
                                            strategy="lazyOnload"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Corner accent decorations */}
                            <div className="absolute top-4 left-4 w-8 h-8 border-l-2 border-t-2 border-primary/30 rounded-tl-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <div className="absolute top-4 right-4 w-8 h-8 border-r-2 border-t-2 border-primary/30 rounded-tr-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <div className="absolute bottom-4 left-4 w-8 h-8 border-l-2 border-b-2 border-primary/30 rounded-bl-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <div className="absolute bottom-4 right-4 w-8 h-8 border-r-2 border-b-2 border-primary/30 rounded-br-lg opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* 3. Five Pillars of Safety */}
            <FivePillarsSection />

            {/* 4. Facility Stats */}
            <FacilityStats />

            {/* 5. Technology Grid */}
            <section className="relative overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                        <TechnologyFeatures />
                        <CenterGallery />
                    </div>
                </div>
            </section>
        </div>
    );
};

export default OurCenterContent;
