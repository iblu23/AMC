import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { StaffModal } from '../components/StaffModal';

const StaffPage = () => {
    const { t } = useTranslation();
    const [selectedStaff, setSelectedStaff] = useState<(typeof specialists)[0] | null>(null);

    // Split title segments like in OurCenterContent
    const introTitleSegments = `${t('staff.title')} ${t('staff.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const teamImages = useMemo(() => {
        const imports = import.meta.glob('../../team/*.jpg', {
            eager: true,
            import: 'default',
        }) as Record<string, string>;

        return Object.keys(imports)
            .sort()
            .map((key) => imports[key]);
    }, []);

    const specialists = teamImages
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
        <div className="pt-32 pb-24 min-h-screen bg-background">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                {/* Intro & Mission Section - copied from OurCenterContent */}
                <section className="relative pb-8 overflow-visible">
                    <div className="max-w-7xl mx-auto text-center px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                        <motion.h1
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="text-4xl sm:text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent mb-4 sm:mb-4 tracking-normal leading-[1.2] text-center overflow-visible py-3 sm:py-4 min-h-[1.2em] px-2"
                        >
                            {introTitleSegments.map((segment, index) => (
                                <span key={segment + index}>
                                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                        {segment}
                                    </span>
                                    {index < introTitleSegments.length - 1 && (
                                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                            {' '}
                                        </span>
                                    )}
                                </span>
                            ))}
                        </motion.h1>
                        <motion.p
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
                            className="text-base sm:text-xl md:text-2xl text-slate-700 dark:text-slate-300 mb-2 max-w-2xl sm:max-w-3xl mx-auto leading-relaxed subpixel-antialiased text-center px-4"
                        >
                            {t('staff.subtitle')}
                        </motion.p>
                    </div>
                </section>

                {/* Team Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {specialists.map((member, i) => (
                        <motion.div
                            key={i}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: i * 0.1 }}
                            className="group relative overflow-hidden rounded-3xl bg-[#f4eef8] dark:bg-[#1d101f] border border-[#e1d3eb]/60 dark:border-[#3a2444] shadow-lg cursor-pointer h-[500px]"
                            onClick={() => setSelectedStaff(member)}
                        >
                            <img
                                src={member.image}
                                alt={member.name}
                                className="w-full h-80 object-cover transition-all duration-500 transform"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center p-6 backdrop-blur-sm">
                                <button className="px-6 py-2 bg-white/20 backdrop-blur-sm border border-white/30 text-white rounded-full font-medium text-sm hover:bg-white/30 transition-all duration-300">
                                    Read More
                                </button>
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 p-6 bg-white/70 dark:bg-[#271732] transition-all duration-500 group-hover:bg-black/50">
                                <h3 className="text-slate-900 dark:text-white font-normal text-xl group-hover:text-white transition-colors duration-500">
                                    {member.name}
                                </h3>
                                <p className="text-primary font-medium group-hover:text-white/90 transition-colors duration-500">
                                    {member.role}
                                </p>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>

            <StaffModal selectedItem={selectedStaff} onClose={() => setSelectedStaff(null)} />
        </div>
    );
};

export default StaffPage;
