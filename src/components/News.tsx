import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Calendar, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { newsItems, sortNewsByDate, NewsItem } from '../data/newsData';
import { NewsModal } from './NewsModal';

const News = () => {
    const { t } = useTranslation();
    const [selectedItem, setSelectedItem] = useState<NewsItem | null>(null);

    const topNewsItems = useMemo(() => sortNewsByDate(newsItems).slice(0, 3), []);

    return (
        <section id="aktualnosci" className="py-6 bg-background text-primary">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <motion.div
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    whileHover={{
                        scale: 1.01,
                        y: -2,
                        transition: { duration: 0.3, ease: 'easeOut' },
                    }}
                    className="group relative mb-6"
                >
                    {/* Layer 1: Glow effect */}
                    <div className="absolute -inset-1 bg-gradient-to-r from-[#B29B89]/20 via-[#c4ad9d]/20 to-[#a08a78]/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                    {/* Layer 2: Gradient border */}
                    <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#B29B89] to-accent dark:from-[#c4ad9d] dark:via-[#B29B89] dark:to-[#a08a78] rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                    {/* Layer 3: Main panel */}
                    <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                        <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                            {/* Layer 4: Interior Glass Panel */}
                            <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="text-center md:text-left">
                                        {/* Top decorative line for mobile */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto md:mx-0 mb-3"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent, #B29B89, #a08a78, #c4ad9d, #B29B89, transparent)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            whileInView={{ width: 80, opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.8, delay: 0.2 }}
                                        />
                                        <h2 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                            <span className="text-slate-600 dark:text-slate-400 drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                {t('news.title')}
                                            </span>
                                        </h2>
                                        {/* Bottom decorative line for mobile */}
                                        <motion.div
                                            className="h-[2px] w-20 mx-auto md:mx-0 mt-3"
                                            style={{
                                                background:
                                                    'linear-gradient(90deg, transparent, #c4ad9d, #B29B89, #a08a78, #c4ad9d, transparent)',
                                            }}
                                            initial={{ width: 0, opacity: 0 }}
                                            whileInView={{ width: 80, opacity: 1 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.8, delay: 0.3 }}
                                        />
                                    </div>
                                    <a
                                        href="/aktualnosci"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-6 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('news.seeAll')} <ArrowRight size={16} />
                                    </a>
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
                                    transition={{ duration: 1.5, delay: 0.5, ease: 'easeInOut' }}
                                />
                            </div>
                        </div>
                    </div>
                </motion.div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {topNewsItems.map((item) => (
                        <div
                            key={item.key}
                            onClick={() => setSelectedItem(item)}
                            className="group cursor-pointer block bg-card rounded-3xl shadow-lg border border-primary/10 hover:border-primary/30 transition-colors"
                        >
                            <div className="relative overflow-hidden rounded-3xl aspect-[4/3] mb-6">
                                <img
                                    src={item.image}
                                    alt={t(`news.items.${item.key}.title`)}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-background to-transparent opacity-60" />
                                <div className="absolute bottom-4 left-4 flex items-center gap-2 text-xs font-normal bg-primary/40 backdrop-blur-md px-3 py-1 rounded-full border border-white/20">
                                    <Calendar size={12} className="text-primary" />
                                    {item.date}
                                </div>
                            </div>
                            <h3 className="px-6 text-xl font-normal mb-3 text-slate-600 dark:text-slate-400 group-hover:text-primary transition-colors">
                                {t(`news.items.${item.key}.title`)}
                            </h3>
                            <p className="px-6 text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-4">
                                {t(`news.items.${item.key}.excerpt`)}
                            </p>
                            <span className="px-6 pb-6 text-sm font-medium text-primary flex items-center gap-2 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                                {t('news.readMore')} <ArrowRight size={16} />
                            </span>
                        </div>
                    ))}
                </div>

                <NewsModal selectedItem={selectedItem} onClose={() => setSelectedItem(null)} />
            </div>
        </section>
    );
};

export default News;
