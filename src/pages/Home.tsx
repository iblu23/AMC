import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import aestheticMedicineIcon from '../../icons/aesthetic medicine.png';
import cosmeticSurgeryIcon from '../../icons/cosmetic surgery.png';
import generalSurgeryIcon from '../../icons/general surgery.png';
import laryngologyIcon from '../../icons/laryngology.png';
import orthopedicsIcon from '../../icons/orthopedics.png';
import drSliwinskiPortrait from '../../icons/artursliwinskiopis.png';
import Hero from '../components/Hero';

const Home = () => {
    const { t } = useTranslation();

    const specialties = [
        { src: aestheticMedicineIcon, labelKey: 'home.specialties.aestheticMedicine' },
        { src: cosmeticSurgeryIcon, labelKey: 'home.specialties.cosmeticSurgery' },
        { src: generalSurgeryIcon, labelKey: 'home.specialties.generalSurgery' },
        { src: laryngologyIcon, labelKey: 'home.specialties.laryngology' },
        { src: orthopedicsIcon, labelKey: 'home.specialties.orthopedics' }
    ];

    const featuredProcedures = [
        {
            translationKey: 'augmentation',
            image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi'
        },
        {
            translationKey: 'rhinoplasty',
            image: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi'
        },
        {
            translationKey: 'liposuction',
            image: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi'
        },
        {
            translationKey: 'facelift',
            image: 'https://images.unsplash.com/photo-1527613426441-4da17471b66d?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
            link: '/zabiegi'
        }
    ];

    return (
        <div className="pt-16">
            {/* Hero Section */}
            <Hero />

            {/* Section 1: About AMC Plastic Surgery Clinic */}
            <section className="py-16 bg-white dark:bg-slate-950">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 mb-12"
                    >
                        {specialties.map((item) => (
                            <div
                                key={item.labelKey}
                                className="group relative flex flex-col items-center gap-4 rounded-3xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-xl shadow-primary/5 backdrop-blur-md px-4 py-6"
                            >
                                <div className="relative w-16 h-16 rounded-2xl overflow-hidden ring-2 ring-primary/10 group-hover:ring-primary/40 transition">
                                    <img
                                        src={item.src}
                                        alt={t(item.labelKey)}
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <p className="text-center text-xs font-semibold tracking-wide uppercase text-slate-600 dark:text-slate-300">
                                    {t(item.labelKey)}
                                </p>
                                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 via-transparent to-blue-500/10 opacity-0 group-hover:opacity-100 transition" />
                            </div>
                        ))}
                    </motion.div>

                    {/* Two-column grid layout */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* Left Panel - Statistics & Highlights */}
                        <motion.div
                            initial={{ opacity: 0, x: -40 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8 }}
                            className="relative overflow-hidden rounded-[2.5rem] shadow-2xl min-h-[400px]"
                        >
                            <img
                                src={drSliwinskiPortrait}
                                alt="Dr n. med. Artur Śliwiński"
                                className="w-full h-full object-cover object-top absolute inset-0"
                            />
                            {/* Overlay gradient for better text readability if we decide to add text over image later, or just for style */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent" />
                        </motion.div>

                        {/* Right Panel - About AMC */}
                        <motion.div
                            initial={{ opacity: 0, x: 40 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8 }}
                            className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-slate-950 to-slate-900 text-white shadow-2xl"
                        >
                            <div className="relative z-10 flex min-h-[400px] items-center justify-end px-6 py-12">
                                <div className="w-full rounded-[2rem] border border-white/15 bg-slate-900/75 p-8 backdrop-blur-xl shadow-2xl">
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <h2 className="text-xs font-bold text-primary uppercase tracking-[0.3em]">
                                                {t('home.about.tag')}
                                            </h2>
                                            <h3 className="text-3xl md:text-4xl font-black tracking-tight">
                                                {t('home.about.title')}
                                            </h3>
                                        </div>
                                        <div className="space-y-4 text-sm md:text-base leading-relaxed text-slate-100/90">
                                            <p>
                                                {t('home.about.paragraph1')}
                                            </p>
                                            <p>
                                                {t('home.about.paragraph2')}
                                            </p>
                                        </div>
                                        <Link
                                            to="/nasze-centrum"
                                            className="inline-flex items-center gap-3 self-start rounded-full bg-white/10 px-6 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-white/20"
                                        >
                                            {t('buttons.readMore')} <ArrowRight size={16} />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* Section 2: We Especially Recommend */}
            <section className="py-24 bg-slate-50 dark:bg-slate-900">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="text-center mb-16">
                        <h2 className="text-sm font-bold text-primary uppercase tracking-[0.3em] mb-4">
                            {t('home.recommended.tag')}
                        </h2>
                        <h3 className="text-4xl md:text-5xl font-black text-slate-900 dark:text-white mb-6">
                            {t('home.recommended.title.regular')} <span className="text-gradient">{t('home.recommended.title.highlight')}</span>
                        </h3>
                        <p className="text-lg text-slate-600 dark:text-slate-400 max-w-3xl mx-auto">
                            {t('home.recommended.subtitle')}
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {featuredProcedures.map((procedure, index) => (
                            <motion.div
                                key={procedure.translationKey}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ delay: index * 0.1 }}
                            >
                                <Link
                                    to={procedure.link}
                                    className="group block bg-white dark:bg-slate-800 rounded-[2rem] overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]"
                                >
                                    <div className="relative h-64 overflow-hidden">
                                        <img
                                            src={procedure.image}
                                            alt={t(`home.recommended.procedures.${procedure.translationKey}.title`)}
                                            className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                                    </div>
                                    <div className="p-6">
                                        <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-3 group-hover:text-primary transition-colors">
                                            {t(`home.recommended.procedures.${procedure.translationKey}.title`)}
                                        </h4>
                                        <p className="text-slate-600 dark:text-slate-400 text-sm leading-relaxed mb-4">
                                            {t(`home.recommended.procedures.${procedure.translationKey}.description`)}
                                        </p>
                                        <div className="flex items-center gap-2 text-primary font-bold text-sm group-hover:gap-4 transition-all">
                                            {t('buttons.seeMore')} <ArrowRight size={16} />
                                        </div>
                                    </div>
                                </Link>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

        </div>
    );
};

export default Home;
