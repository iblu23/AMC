import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const AboutSection = () => {
    const { t } = useTranslation();

    return (
        <motion.div
            data-bp="about"
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative group h-full flex flex-col"
            whileHover={{
                scale: 1.005,
                y: -4,
                transition: { duration: 0.4, ease: 'easeOut' },
            }}
            style={{ willChange: 'transform' }}
        >
            {/* Layer 1: Glow effect — matches Hero */}
            <div className="absolute -inset-4 rounded-[2.5rem] blur-2xl group-hover:blur-3xl transition-all duration-500" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: '0.2' }} />

            {/* Layer 2: Glass Panel Container — matches Hero */}
            <div className="relative rounded-[2rem] bg-white/40 dark:bg-black/20 backdrop-blur-xl shadow-2xl border border-white/40 dark:border-white/10 transition-all duration-500 overflow-hidden flex-1">

                {/* Inner Shimmer — matches Hero */}
                <div className="absolute inset-0 bg-gradient-to-br from-white/40 via-transparent to-transparent opacity-50 pointer-events-none" />

                <div className="relative z-10 flex h-full items-start justify-center px-6 py-10 sm:px-10 sm:py-12 md:p-12">

                    {/* Decorative top accent line — matches Hero */}
                    <motion.div
                        className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.5, delay: 0.2 }}
                    />

                    <div className="space-y-6 relative z-10 w-full">
                        {/* Top decorative line */}
                        <motion.div
                            className="h-[1px] w-24 bg-primary/40 leading-none mb-6"
                            initial={{ width: 0, opacity: 0 }}
                            whileInView={{ width: 96, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                        />

                        <div className="space-y-2">
                            <motion.h2
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, delay: 0.1 }}
                                className="text-xs font-normal text-primary uppercase tracking-[0.3em] group-hover:scale-105 transition-transform duration-300"
                            >
                                {t('home.about.tag')}
                            </motion.h2>
                            <motion.h3
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, delay: 0.2 }}
                                className="font-script text-3xl md:text-4xl font-semibold tracking-tight text-foreground group-hover:scale-[1.02] transition-transform duration-300"
                            >
                                {t('home.about.title')}
                            </motion.h3>
                        </div>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.3 }}
                            className="space-y-4 text-sm md:text-base leading-relaxed text-foreground/70 font-light"
                        >
                            <p>
                                {t('home.about.paragraph1')}
                            </p>
                            <p>
                                {t('home.about.paragraph2')}
                            </p>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.4 }}
                        >
                            <Link
                                to="/nasze-centrum"
                                className="btn-premium inline-flex items-center gap-3 self-start rounded-full bg-primary/80 px-6 py-3 text-xs font-normal uppercase tracking-widest text-white transition shadow-lg shadow-primary/20 hover:bg-primary/90 hover:shadow-primary/30 hover:scale-105 transform group-hover:bg-primary/90 group-hover:shadow-primary/30"
                            >
                                {t('buttons.readMore')} <ArrowRight size={16} />
                            </Link>
                        </motion.div>

                        {/* Bottom decorative line */}
                        <motion.div
                            className="h-[1px] w-24 bg-primary/40 leading-none mt-6"
                            initial={{ width: 0, opacity: 0 }}
                            whileInView={{ width: 96, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.3 }}
                        />
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default AboutSection;
