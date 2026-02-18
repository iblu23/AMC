import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';

// Import split components
import FacilityStats from './OurCenter/FacilityStats';
import SafetyPillars from './OurCenter/SafetyPillars';
import TechnologyFeatures from './OurCenter/TechnologyFeatures';
import CenterGallery from './OurCenter/CenterGallery';
import SectionHeader from './shared/SectionHeader';
import SectionIntroBackground from './SectionIntroBackground';
import { GlassPanel } from './shared/GlassPanel';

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
                    <GlassPanel className="max-w-4xl mx-auto" showDecorations={false} hoverScale={1.01} hoverY={-2}>
                        <div className="relative z-10 space-y-4">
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
                    </GlassPanel>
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
