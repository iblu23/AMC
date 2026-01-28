import { motion } from 'framer-motion';
import { Shield, Sparkles, HeartPulse } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Services = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const services = [
        {
            icon: <Sparkles className="text-[#6f4d7c]" />,
            key: 'plasticSurgery',
            color: 'plum'
        },
        {
            icon: <Shield className="text-[#8c6a99]" />,
            key: 'generalSurgery',
            color: 'amethyst'
        },
        {
            icon: <HeartPulse className="text-[#b99cc9]" />,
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
                    <Link to="/zabiegi" className="btn-premium inline-flex items-center gap-3 px-8 py-4 bg-primary/80 text-white rounded-full font-bold uppercase tracking-widest text-sm shadow-lg shadow-primary/20 transition-all">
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
                            transition={{ delay: index * 0.1 }}
                            className="group panel-glass-hover p-10 rounded-[2.5rem] cursor-pointer"
                            onClick={() => navigate(`/zabiegi#${service.key}`)}
                        >
                            <div className="w-16 h-16 rounded-2xl bg-white/40 dark:bg-white/10 shadow-xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform backdrop-blur">
                                {service.icon}
                            </div>
                            <h4 className="text-2xl font-bold text-foreground dark:text-white mb-4">{t(`proceduresDetailed.categories.${service.key}.title`)}</h4>
                            <p className="text-[#5a4565] dark:text-[#cdb7d9] leading-relaxed mb-8">
                                {t(`proceduresDetailed.categories.${service.key}.description`)}
                            </p>
                            <Link to={`/zabiegi#${service.key}`} className="flex items-center gap-2 text-primary font-bold group-hover:gap-4 transition-all">
                                {t('services.learnMore')} <span>→</span>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Services;
