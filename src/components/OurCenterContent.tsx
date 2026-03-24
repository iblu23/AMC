'use client';

import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Script from 'next/script';

// Import split components
import FacilityStats from './OurCenter/FacilityStats';
import SafetyPillars from './OurCenter/SafetyPillars';
import TechnologyFeatures from './OurCenter/TechnologyFeatures';
import CenterGallery from './OurCenter/CenterGallery';
import SectionIntroBackground from './SectionIntroBackground';

type OurCenterContentProps = {
    cspNonce?: string;
};

const OurCenterContent = ({ cspNonce }: OurCenterContentProps) => {
    const { t } = useTranslation();

    const introTitleSegments = t('ourCenter.intro.title')
        .split('.')
        .map((segment) => segment.trim())
        .filter(Boolean);

    // Format the title for display
    const formattedTitle = (
        <>
            {introTitleSegments.map((segment, index) => (
                <span key={segment + index}>
                    {segment}
                    {index < introTitleSegments.length - 1 && <span>.</span>}
                    {index === introTitleSegments.length - 1 && <span>.</span>}
                    {index === 1 && <br className="block" />}
                </span>
            ))}
        </>
    );

    return (
        <div className="space-y-8">
            {/* 1. Intro & Mission - Luxurious Glass Panel Design */}
            <section
                data-bp="center-intro"
                className="relative pt-12 pb-16 overflow-visible bg-transparent"
            >
                <SectionIntroBackground pageKey="our-center" />
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                    {/* Outer ambient glow */}
                    <div className="relative max-w-4xl mx-auto">
                        {/* Layer 0: Deep ambient glow */}
                        <div
                            className="absolute -inset-8 rounded-[3rem] blur-3xl"
                            style={{
                                background:
                                    'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.15) 0%, rgba(139, 92, 246, 0.05) 40%, transparent 70%)',
                            }}
                        />

                        {/* Layer 1: Secondary warmth glow */}
                        <div
                            className="absolute -inset-4 rounded-[2.5rem] blur-2xl"
                            style={{
                                background:
                                    'radial-gradient(ellipse at 30% 20%, rgba(206, 162, 119, 0.12) 0%, transparent 50%)',
                            }}
                        />

                        {/* Main Glass Panel Container */}
                        <motion.div
                            className="relative group"
                            initial={{ opacity: 0, y: 40 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                        >
                            {/* Glass panel frame with purple gradient border */}
                            <div className="relative rounded-[2rem]">
                                {/* Purple gradient border frame */}
                                <div className="absolute -inset-[20px] rounded-[2rem] bg-gradient-to-r from-primary/70 via-primary/50 to-primary/70 opacity-[0.35] group-hover:opacity-[0.45] transition-opacity duration-300 pointer-events-none" />
                                {/* Inner glow border */}
                                <div
                                    className="absolute -inset-[16px] rounded-[2rem] blur-sm pointer-events-none"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(206, 162, 119, 0.15) 50%, rgba(139, 92, 246, 0.2) 100%)',
                                    }}
                                />

                                {/* Glass background layers */}
                                <div
                                    className="relative rounded-[2rem] bg-white dark:bg-gray-900 backdrop-blur-xl border border-white/30 dark:border-white/10"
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

                                    {/* Content */}
                                    <div className="relative z-10 px-6 py-10 md:px-12 md:py-14">
                                        {/* Top decorative element - logo */}
                                        <motion.div
                                            className="flex justify-center mb-8"
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            whileInView={{ opacity: 1, scale: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.6, delay: 0.2 }}
                                        >
                                            <div className="relative w-12 h-12 md:w-14 md:h-14">
                                                <Image
                                                    src="/Kwiatek.png"
                                                    alt="Art Medical Center"
                                                    fill
                                                    className="object-contain p-1"
                                                    sizes="(max-width: 768px) 48px, 56px"
                                                />
                                                {/* Subtle glow behind logo */}
                                                <div
                                                    className="absolute inset-0 -z-10 w-full h-full rounded-full blur-2xl"
                                                    style={{
                                                        background:
                                                            'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                    }}
                                                />
                                            </div>
                                        </motion.div>

                                        {/* Welcome text - refined */}
                                        <motion.p
                                            className="text-xs sm:text-sm tracking-[0.25em] uppercase mb-6"
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.6, delay: 0.3 }}
                                        >
                                            <span
                                                className="text-transparent bg-clip-text bg-gradient-to-r from-primary/80 via-primary to-primary/80"
                                                style={{ color: 'var(--primary)' }}
                                            >
                                                {t('ourCenter.intro.welcome')}
                                            </span>
                                        </motion.p>

                                        {/* Main title - elegant typography */}
                                        <motion.h1
                                            className="font-script text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight leading-[1.25] text-center mb-8"
                                            initial={{ opacity: 0, y: 25 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.7, delay: 0.4 }}
                                        >
                                            <span className="text-foreground">
                                                {formattedTitle}
                                            </span>
                                        </motion.h1>

                                        {/* Decorative line with gradient */}
                                        <motion.div
                                            className="flex justify-center mb-8"
                                            initial={{ opacity: 0, scaleX: 0 }}
                                            whileInView={{ opacity: 1, scaleX: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.8, delay: 0.5 }}
                                        >
                                            <div className="h-px w-24 relative overflow-hidden">
                                                <div
                                                    className="absolute inset-0"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 30%, rgba(206, 162, 119, 0.5) 70%, transparent 100%)',
                                                    }}
                                                />
                                            </div>
                                        </motion.div>

                                        {/* Mission statement - elegant typography */}
                                        <motion.p
                                            className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center"
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.7, delay: 0.6 }}
                                        >
                                            <span className="text-foreground/85">
                                                {t('ourCenter.intro.mission')}
                                            </span>
                                        </motion.p>

                                        {/* Bottom decorative element */}
                                        <motion.div
                                            className="flex justify-center mt-10"
                                            initial={{ opacity: 0 }}
                                            whileInView={{ opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.6, delay: 0.7 }}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/30" />
                                                <div className="w-1.5 h-1.5 rounded-full bg-primary/40" />
                                                <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/30" />
                                            </div>
                                        </motion.div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* 2 & 3. Combined Video & Safety Section */}
            <section data-bp="video-safety" className="py-12 overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                        {/* Video Side */}
                        <div className="lg:col-span-7 flex flex-col">
                            {/* Premium Glass Panel Header - Matching TechnologyFeatures pattern */}
                            <motion.div
                                initial={{ opacity: 0, y: 30 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                                className="relative group mb-8"
                            >
                                {/* Outer glow - TechnologyFeatures pattern */}
                                <div
                                    className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-700 -z-10"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, rgba(139, 92, 246, 0.08) 0%, rgba(206, 162, 119, 0.06) 50%, rgba(255, 255, 255, 0.04) 100%)',
                                        opacity: '0.2',
                                    }}
                                />

                                {/* Gradient border - TechnologyFeatures pattern */}
                                <div className="absolute inset-0 rounded-[2.5rem] -z-10">
                                    <div className="w-full h-full rounded-[2.5rem] p-px">
                                        <div className="w-full h-full rounded-[2.5rem] bg-gradient-to-br from-white/30 via-white/10 to-white/20 dark:from-white/15 dark:via-white/05 dark:to-white/10" />
                                    </div>
                                </div>

                                {/* Main glass panel - TechnologyFeatures pattern */}
                                <div className="relative rounded-[2.5rem] bg-gradient-to-br from-white/35 via-white/20 to-white/30 dark:from-white/08 dark:via-white/04 dark:to-white/06 backdrop-blur-[20px] shadow-xl border border-white/15 dark:border-white/05 transition-all duration-500 overflow-hidden">
                                    {/* Inner shimmer */}
                                    <div className="absolute inset-0 bg-gradient-to-br from-white/20 via-transparent to-transparent opacity-20 pointer-events-none" />

                                    {/* Header content */}
                                    <div className="relative z-10 px-6 py-8 space-y-3">
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true, amount: 0.2 }}
                                            transition={{ duration: 0.6, delay: 0.15 }}
                                            className="flex items-center justify-center gap-3"
                                        >
                                            <div className="h-px w-8 bg-gradient-to-r from-transparent to-primary/20" />
                                            <span className="text-xs uppercase tracking-[0.2em] text-foreground/40 font-medium text-center">
                                                {t('ourCenter.safety.subtitle')}
                                            </span>
                                            <div className="h-px w-8 bg-gradient-to-l from-transparent to-primary/20" />
                                        </motion.div>

                                        <motion.h3
                                            initial={{ opacity: 0, y: 15 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true, amount: 0.2 }}
                                            transition={{
                                                duration: 0.6,
                                                delay: 0.25,
                                                ease: [0.22, 1, 0.36, 1],
                                            }}
                                            className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center leading-tight"
                                        >
                                            <span className="bg-gradient-to-r from-foreground via-foreground/80 to-foreground bg-clip-text text-transparent">
                                                {t('ourCenter.safety.title')
                                                    .split('\n')
                                                    .map((line, index, array) => (
                                                        <span key={line + index}>
                                                            {line}
                                                            {index < array.length - 1 && <br />}
                                                        </span>
                                                    ))}
                                            </span>
                                        </motion.h3>
                                    </div>
                                </div>
                            </motion.div>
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

                        {/* Pillars Side */}
                        <SafetyPillars />
                    </div>
                </div>
            </section>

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
