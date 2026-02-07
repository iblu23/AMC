import { useTranslation } from 'react-i18next';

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
            <section data-bp="center-intro" className="relative pb-12 overflow-visible bg-transparent">
                <SectionIntroBackground pageKey="our-center" />
                <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32 text-center relative z-10">
                    <SectionHeader
                        title={formattedTitle}
                        subtitle={t('ourCenter.intro.mission')}
                        className="max-w-[1200px]"
                    />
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
