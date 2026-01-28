import { motion } from 'framer-motion';
import { Shield, Sparkles, HeartPulse } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Services = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();



    const services = [
        {
            icon: <Sparkles className="text-purple-500" size={32} />,
            key: 'plasticSurgery',
            color: 'plum'
        },
        {
            icon: <Shield className="text-blue-500" size={32} />,
            key: 'generalSurgery',
            color: 'amethyst'
        },
        {
            icon: <HeartPulse className="text-rose-500" size={32} />,
            key: 'aestheticMedicine',
            color: 'lavender'
        }
    ];

    return (
        <section id="uslugi" className="py-16 bg-slate-50 dark:bg-slate-900/50 rounded-[3rem] overflow-hidden mx-4 sm:mx-6 lg:mx-8 mb-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
                    <div className="max-w-2xl">
                        <h2 className="text-sm font-bold text-primary uppercase tracking-[0.3em] mb-4">{t('services.section.tag')}</h2>
                        <h3 className="text-4xl md:text-5xl font-black text-foreground dark:text-white leading-tight">
                            {t('services.section.title')} <br />
                            <span className="text-gradient">{t('services.section.titleHighlight')}</span>
                        </h3>
                    </div>
                    <Link to="/zabiegi" className="btn-premium inline-flex items-center gap-3 px-8 py-4 bg-primary/80 text-white rounded-full font-bold uppercase tracking-widest text-sm border border-primary/20 transition-all">
                        {t('services.section.allButton')}
                    </Link>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {services.map((service, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ type: "spring", stiffness: 600, damping: 20, delay: index * 0.1 }}
                            whileHover={{
                                scale: 1.05,
                                zIndex: 10
                            }}
                            role="button"
                            tabIndex={0}
                            aria-label={t(`proceduresDetailed.categories.${service.key}.title`)}
                            className="group relative bg-white dark:bg-[#201526] border border-primary/10 p-10 rounded-[2.5rem] cursor-pointer ring-2 ring-primary/5 group-hover:ring-primary/30 transition-all duration-300"
                            onClick={() => navigate(`/zabiegi#${service.key}`)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    navigate(`/zabiegi#${service.key}`);
                                }
                            }}
                        >
                            <div
                                className="relative w-16 h-16 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center mb-8 ring-1 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300"
                            >
                                <div className="absolute inset-0 bg-primary/40 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full" />
                                <motion.div
                                    animate={{ y: [0, -6, 0] }}
                                    whileHover={{ rotate: 15, scale: 1.1 }}
                                    transition={{
                                        y: { duration: 3.5, repeat: Infinity, ease: "easeInOut" },
                                        rotate: { type: "spring", stiffness: 300, damping: 10 }
                                    }}
                                    className="relative z-10 flex items-center justify-center text-primary group-hover:text-white transition-colors duration-500"
                                >
                                    {service.icon}
                                </motion.div>
                            </div>
                            <div>
                                <h4 className="text-2xl font-bold text-foreground dark:text-white mb-4 subpixel-antialiased">{t(`proceduresDetailed.categories.${service.key}.title`)}</h4>
                                <p className="text-slate-700 dark:text-slate-300 leading-relaxed mb-8">
                                    {t(`proceduresDetailed.categories.${service.key}.description`)}
                                </p>
                            </div>
                            <Link to={`/zabiegi#${service.key}`} className="relative flex items-center gap-2 text-primary font-bold group-hover:gap-4 transition-all duration-300">
                                {t('services.learnMore')} <span>→</span>
                            </Link>
                            <div className="absolute inset-0 rounded-[2.5rem] bg-gradient-to-br from-primary/5 via-transparent to-primary/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Services;
