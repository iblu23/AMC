import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { StaffModal } from '../components/StaffModal';
import { StaffCarousel } from '../components/StaffCarousel';

interface StaffMember {
    name: string;
    role: string;
    image: string;
    bio: string;
    isArturSliwinski: boolean;
}

const StaffPage = () => {
    const { t } = useTranslation();
    const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);

    // Split title segments like in OurCenterContent
    const introTitleSegments = `Our Team`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    // Team images from public folder - referenced directly by URL
    const teamImages = useMemo(() => {
        return [
            '/team/artursliwinski.jpg',
            '/team/1_1283.jpg',
            '/team/2_6751.jpg',
            '/team/2G9A1827-2_wjhbebsize-2781.jpg',
            '/team/2G9A1827_2_websize_4111.jpg',
            '/team/3_357.jpg',
            '/team/4_5279.jpg',
            '/team/5_2540.jpg',
            '/team/t2-3936.jpg',
            '/team/t3-8831.jpg',
            '/team/t4-7361.jpg',
        ];
    }, []);

    const specialists: StaffMember[] = teamImages
        .map((image, index) => {
            // Check if this is Artur Śliwiński's image
            const isArturSliwinski = image.includes('artursliwinski');

            return {
                name: isArturSliwinski
                    ? t('staff.arturSliwinski.name')
                    : `${t('staff.member.name')} ${index + 1}`,
                role: isArturSliwinski ? t('staff.arturSliwinski.role') : t('staff.member.role'),
                image,
                bio: isArturSliwinski ? t('staff.arturSliwinski.bio') : t('staff.member.bio'),
                isArturSliwinski,
            };
        })
        .sort((a, b) => {
            // Move Artur Śliwiński to the top
            if (a.isArturSliwinski) return -1;
            if (b.isArturSliwinski) return 1;
            return 0;
        });

    return (
        <div className="pt-32 pb-[83.2px] min-h-screen bg-background">
            <div className="max-w-[1920px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-6 pb-8 overflow-visible">
                    {/* Background Decorations - Copied from Hero */}
                    <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                        <div
                            className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDelay: '2s' }}
                        />
                    </div>

                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <motion.div
                            className="relative group w-full"
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Interior Glass Panel */}
                                    <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                        <div className="relative z-10 space-y-3">
                                            {/* Top decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                animate={{ width: 80, opacity: 1 }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <motion.h1 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight leading-tight text-center group-hover:scale-[1.02] transition-transform duration-300">
                                                <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {introTitleSegments.map((segment, index) => (
                                                        <span key={segment + index}>
                                                            <span>{segment}</span>
                                                            {index <
                                                                introTitleSegments.length - 1 && (
                                                                <span> </span>
                                                            )}
                                                        </span>
                                                    ))}
                                                </span>
                                            </motion.h1>

                                            <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed subpixel-antialiased text-center">
                                                <span className="text-slate-800 dark:text-slate-200 drop-shadow-sm font-medium">
                                                    {t('staff.subtitle')}
                                                </span>
                                            </motion.p>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                animate={{ width: 80, opacity: 1 }}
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
                                            animate={{ x: '200%' }}
                                            transition={{
                                                duration: 1.5,
                                                delay: 0.5,
                                                ease: 'easeInOut',
                                            }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </section>

                {/* Staff Carousel */}
                <StaffCarousel specialists={specialists} onSelectStaff={setSelectedStaff} />
            </div>

            <StaffModal selectedItem={selectedStaff} onClose={() => setSelectedStaff(null)} />
        </div>
    );
};

export default StaffPage;
