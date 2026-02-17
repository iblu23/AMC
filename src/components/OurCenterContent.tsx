import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

// Import split components
import FacilityStats from './OurCenter/FacilityStats';
import SafetyPillars from './OurCenter/SafetyPillars';
import TechnologyFeatures from './OurCenter/TechnologyFeatures';
import CenterGallery from './OurCenter/CenterGallery';
import SectionHeader from './shared/SectionHeader';
import SectionIntroBackground from './SectionIntroBackground';

const OurCenterContent = () => {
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
            {/* 1. Intro & Mission */}
            <section
                data-bp="center-intro"
                className="relative pt-12 pb-16 overflow-visible bg-transparent"
            >
                <SectionIntroBackground pageKey="our-center" />
                <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                    <motion.div
                        className="relative group w-full"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        whileHover={{
                            scale: 1.01,
                            y: -2,
                            transition: { duration: 0.3, ease: 'easeOut' },
                        }}
                    >
                        {/* Layer 0: Beige glow (behind purple) */}
                        <div
                            className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                opacity: '0.18',
                            }}
                        />

                        {/* Layer 1: Glow effect */}
                        <div
                            className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                            style={{
                                background:
                                    'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                opacity: 'var(--glow-opacity, 0.35)',
                            }}
                        />

                        {/* Layer 2: Gradient border */}
                        <div
                            className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300"
                            style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                        />

                        {/* Layer 3: Main panel */}
                        <div
                            className="relative overflow-hidden bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300"
                            style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                        >
                            <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                <div
                                    className="relative bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full"
                                    style={{ borderRadius: 'var(--glass-radius, 2rem)' }}
                                >
                                    {/* Layer 5: Inner Glass Panel */}
                                    <div
                                        className="w-full bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden"
                                        style={{
                                            borderRadius: 'calc(var(--glass-radius, 2rem) * 0.75)',
                                        }}
                                    >
                                        <div className="relative z-10 space-y-3">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <motion.h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center group-hover:scale-[1.02] transition-transform duration-300">
                                                <span className="text-black font-black drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {formattedTitle}
                                                </span>
                                            </motion.h1>

                                            <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                                <span className="text-black font-bold drop-shadow-sm">
                                                    {t('ourCenter.intro.mission')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.3 }}
                                            />
                                        </div>

                                        {/* Shimmer effect inside panel */}
                                        <motion.div
                                            className="absolute inset-0 pointer-events-none"
                                            style={{
                                                background:
                                                    'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                            }}
                                            initial={{ x: '-100%' }}
                                            whileInView={{ x: '200%' }}
                                            viewport={{ once: true }}
                                            transition={{
                                                duration: 1.5,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* 2 & 3. Combined Video & Safety Section */}
            <section data-bp="video-safety" className="py-12 overflow-hidden bg-transparent">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
                        {/* Video Side */}
                        <div className="lg:col-span-7 flex flex-col">
                            <div className="mb-1.5">
                                <SectionHeader
                                    title="RIGOROUS PROCEDURES THAT PROTECT YOUR HEALTH"
                                    enableHover={true}
                                    showTopLine={true}
                                    showBottomLine={true}
                                />
                            </div>
                            <div className="relative flex-1">
                                <div className="absolute -inset-4 bg-primary/20 blur-[80px] rounded-[2.5rem]" />
                                <div className="relative w-full h-full rounded-[2rem] overflow-hidden border border-primary/10 aspect-video">
                                    <iframe
                                        className="absolute inset-0 h-full w-full"
                                        src="https://www.youtube.com/embed/XbMxDeFye3Y?rel=0"
                                        title={t('ourCenter.video.title')}
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                        allowFullScreen
                                    />
                                </div>
                            </div>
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
