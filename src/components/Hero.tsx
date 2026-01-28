import { motion } from 'framer-motion';
import { Sparkles, Wand2, HeartPulse, Syringe, Ear, Bone } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MagneticButton } from './MagneticButton';

const Hero = () => {
    const { t } = useTranslation();

    const specialties = [
        { icon: Wand2, labelKey: 'home.specialties.aestheticMedicine' },
        { icon: HeartPulse, labelKey: 'home.specialties.cosmeticSurgery' },
        { icon: Syringe, labelKey: 'home.specialties.generalSurgery' },
        { icon: Ear, labelKey: 'home.specialties.laryngology' },
        { icon: Bone, labelKey: 'home.specialties.orthopedics' }
    ];

    return (
        <section id="start" className="relative min-h-screen flex items-center justify-center overflow-hidden bg-background pt-32">
            {/* Background Decorations */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse" style={{ animationDelay: '2s' }} />
            </div>

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 relative z-10">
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
                        <MagneticButton
                            to="/kontakt"
                            variant="primary"
                            className="px-10 py-5 bg-primary text-white rounded-full hover:bg-primary/90 hover:scale-105 active:scale-95 transition-all font-bold text-lg shadow-2xl shadow-primary/30"
                        >
                            {t('hero.primaryCta')}
                        </MagneticButton>
                        <MagneticButton
                            to="/nasze-centrum"
                            variant="secondary"
                            className="px-10 py-5 bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-2 border-slate-200 dark:border-slate-800 rounded-full hover:border-primary hover:shadow-lg transition-all font-bold text-lg"
                        >
                            {t('hero.secondaryCta')}
                        </MagneticButton>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.6 }}
                        className="mt-14 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 max-w-3xl mx-auto"
                        style={{ perspective: "1000px" }}
                    >
                        {specialties.map((item) => {
                            const IconComponent = item.icon;
                            return (
                                <motion.div
                                    key={item.labelKey}
                                    whileHover={{
                                        scale: 1.1,
                                        rotateX: 5,
                                        rotateY: 5,
                                        boxShadow: "0px 20px 40px -10px rgba(0,0,0,0.2)",
                                        zIndex: 10
                                    }}
                                    transition={{ type: "spring", stiffness: 400, damping: 15 }}
                                    style={{ transformStyle: "preserve-3d" }}
                                    className="group relative flex flex-col items-center gap-3 rounded-3xl bg-white/70 dark:bg-slate-900/70 border border-white/40 dark:border-white/10 shadow-xl shadow-primary/5 backdrop-blur-md px-3 py-5 cursor-pointer"
                                >
                                    <div
                                        className="relative w-10 h-10 rounded-2xl overflow-hidden ring-2 ring-primary/10 group-hover:ring-primary/40 transition-all duration-300"
                                        style={{ transform: "translateZ(30px)" }}
                                    >
                                        <div className="absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-[#201526]/60">
                                            <IconComponent className="w-5 h-5 text-primary" aria-hidden />
                                        </div>
                                    </div>
                                    <p
                                        className="text-center text-xs font-semibold tracking-wide uppercase text-[#5a4565] dark:text-slate-300 transition-colors group-hover:text-primary"
                                        style={{ transform: "translateZ(20px)" }}
                                    >
                                        {t(item.labelKey)}
                                    </p>
                                    <div
                                        className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/10 via-transparent to-[#d7c1e4]/25 opacity-0 group-hover:opacity-100 transition duration-300"
                                        style={{ transform: "translateZ(0px)" }}
                                    />
                                </motion.div>
                            );
                        })}
                    </motion.div>
                </div>
            </div>

        </section>
    );
};

export default Hero;
