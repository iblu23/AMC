'use client';

import { useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { usePriceList } from '@/hooks/useApi';
import SectionIntroBackground from './SectionIntroBackground';
import { GlassPanel } from './shared/GlassPanel';

const Pricing = () => {
    const t = useTranslations();
    const { data: prices, loading, error } = usePriceList();

    return (
        <section id="cennik" className="py-6 bg-transparent relative">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section
                    data-bp="pricing-intro"
                    className="relative pt-12 pb-16 overflow-visible bg-transparent"
                >
                    <SectionIntroBackground pageKey="price-list" />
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
                                                        {t('pricing.title')}{' '}
                                                        {t('pricing.titleHighlight')}
                                                    </span>
                                                </motion.h1>

                                                <motion.p className="text-sm sm:text-base md:text-lg max-w-2xl mx-auto leading-relaxed text-center">
                                                    <span className="text-black font-bold drop-shadow-sm">
                                                        {t('pricing.subtitle')}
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

                <div data-bp="pricing-list" className="space-y-12">
                    {loading && (
                        <div className="text-center py-8">
                            <div className="inline-block w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}
                    {error && <div className="text-center py-8 text-red-500">{error}</div>}
                    {prices &&
                        prices.map((cat, idx) => (
                            <div key={idx}>
                                <h3 className="text-2xl font-normal text-primary mb-6 border-b border-primary/10 pb-2">
                                    {cat.category}
                                </h3>
                                <div className="space-y-4">
                                    {cat.items.map((item, i) => (
                                        <div
                                            key={i}
                                            className="flex justify-between items-center group"
                                        >
                                            <span className="text-[#5a4565] group-hover:text-primary transition-colors">
                                                {item.name}
                                            </span>
                                            <div className="flex-grow mx-4 border-b border-dotted border-primary/10" />
                                            <span className="font-normal text-primary">
                                                {item.price}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                </div>

                <div data-bp="pricing-cta" className="mt-16 text-center">
                    <button className="bg-primary text-primary-foreground px-10 py-4 rounded-full font-normal shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all hover:scale-105">
                        {t('pricing.downloadButton')}
                    </button>
                </div>
            </div>
        </section>
    );
};

export default Pricing;
