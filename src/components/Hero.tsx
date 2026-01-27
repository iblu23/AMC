import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const Hero = () => {
    const { t } = useTranslation();

    return (
        <section id="start" className="relative min-h-[90vh] flex items-center justify-center overflow-hidden bg-gradient-medical">
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-400/10 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative z-10">
                <div className="text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/50 dark:bg-slate-800/50 backdrop-blur-md border border-white/20 dark:border-white/10 shadow-sm mb-8"
                    >
                        <Sparkles size={16} className="text-primary" />
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200 uppercase tracking-widest">{t('hero.tagline')}</span>
                    </motion.div>

                    <motion.h1
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.8 }}
                        className="text-6xl md:text-8xl font-black text-slate-900 dark:text-white mb-8 tracking-tighter leading-[1.1]"
                    >
                        {t('hero.headline.line1Start')}{' '}
                        <span className="text-gradient">{t('hero.headline.highlight')}</span>{' '}
                        <br />
                        {t('hero.headline.line2')}
                    </motion.h1>

                    <motion.p
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                        className="text-xl md:text-2xl text-slate-600 dark:text-slate-400 mb-12 max-w-3xl mx-auto leading-relaxed"
                    >
                        {t('hero.description')}
                    </motion.p>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.4 }}
                        className="flex flex-col sm:flex-row gap-6 justify-center"
                    >
                        <Link
                            to="/kontakt"
                            className="px-10 py-5 bg-primary text-white rounded-full hover:bg-primary/90 hover:scale-105 active:scale-95 transition-all font-bold text-lg shadow-2xl shadow-primary/30"
                        >
                            {t('hero.primaryCta')}
                        </Link>
                        <Link
                            to="/nasze-centrum"
                            className="px-10 py-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-slate-200 dark:border-slate-800 rounded-full hover:border-primary transition-all font-bold text-lg"
                        >
                            {t('hero.secondaryCta')}
                        </Link>
                    </motion.div>
                </div>
            </div>

            {/* Float decorations */}
            <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce opacity-50 dark:text-white">
                <div className="w-6 h-10 rounded-full border-2 border-slate-400 dark:border-slate-600 flex justify-center p-1">
                    <div className="w-1.5 h-1.5 bg-slate-400 dark:bg-slate-600 rounded-full animate-scroll" />
                </div>
            </div>
        </section>
    );
};

export default Hero;
