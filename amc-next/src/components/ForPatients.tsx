'use client';

import { memo } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList, Bed, Coffee } from 'lucide-react';
import { useTranslations } from 'next-intl';
import SectionIntroBackground from './SectionIntroBackground';
import { GlassPanel } from './shared/GlassPanel';

const ForPatients = memo(() => {
    const t = useTranslations();

    // Split title segments like in OurCenterContent
    const introTitleSegments = `${t('patients.title')} ${t('patients.titleHighlight')}`
        .split(' ')
        .map((segment) => segment.trim())
        .filter(Boolean);

    const info = [
        {
            icon: <ClipboardList className="text-blue-500" size={32} />,
            key: 'prep',
        },
        {
            icon: <Bed className="text-emerald-500" size={32} />,
            key: 'recovery',
        },
        {
            icon: <Coffee className="text-amber-500" size={32} />,
            key: 'stay',
        },
    ];

    return (
        <section id="dla-pacjentow" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="for-patients" />
                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <GlassPanel className="max-w-4xl mx-auto" showDecorations={false} hoverScale={1.01} hoverY={-2}>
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
                                                        {introTitleSegments.map(
                                                            (segment, index) => (
                                                                <span key={segment + index}>
                                                                    <span>{segment}</span>
                                                                    {index <
                                                                        introTitleSegments.length -
                                                                            1 && <span> </span>}
                                                                </span>
                                                            )
                                                        )}
                                                    </span>
                                                </motion.h1>

                                                <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                                    <span className="text-black font-bold drop-shadow-sm">
                                                        {t('patients.subtitle')}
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

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {info.map((item, index) => (
                        <motion.div
                            key={index}
                            whileHover={{
                                scale: 1.05,
                                zIndex: 10,
                            }}
                            className="group relative bg-white dark:bg-[#201526] p-8 rounded-3xl text-center cursor-pointer border border-primary/10 ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                        >
                            <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300">
                                {item.icon}
                            </div>
                            <h3 className="font-script text-xl font-medium text-primary mb-4 uppercase tracking-wide">
                                {t(`patients.items.${item.key}.title`)}
                            </h3>
                            <p className="text-slate-700 dark:text-slate-300 text-sm leading-relaxed">
                                {t(`patients.items.${item.key}.desc`)}
                            </p>
                            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
});

ForPatients.displayName = 'ForPatients';
export default ForPatients;
