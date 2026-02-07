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
                scale: 1.02,
                y: -5,
                transition: { duration: 0.3, ease: 'easeOut' },
            }}
        >
            <div className="absolute -inset-1 rounded-[2.5rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: 'var(--glow-opacity, 0.35)' }} />

            <div className="absolute -inset-[2px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[2.5rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

            <div className="relative overflow-hidden rounded-[2.5rem] surface-elevated shadow-xl group-hover:shadow-2xl transition-all duration-300 flex-1">
                <div className="relative z-10 flex h-full items-start justify-center p-6 md:p-12">
                    <div className="w-full h-full rounded-[2rem] surface-glass p-8 shadow-xl group-hover:shadow-2xl transition-all duration-300 overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-tl from-primary/5 via-transparent to-accent/5 pointer-events-none" />

                        <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 dark:via-white/5 to-transparent group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />

                        <div className="space-y-6 relative z-10">
                            <div className="space-y-2">
                                <motion.h2
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.1 }}
                                    className="text-xs font-normal text-muted-foreground uppercase tracking-[0.3em] group-hover:scale-105 transition-transform duration-300"
                                >
                                    {t('home.about.tag')}
                                </motion.h2>
                                <motion.h3
                                    initial={{ opacity: 0, y: 20 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.2 }}
                                    className="text-3xl md:text-4xl font-black tracking-tight text-foreground group-hover:scale-105 transition-transform duration-300"
                                >
                                    {t('home.about.title')}
                                </motion.h3>
                            </div>
                            <motion.div
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.8, delay: 0.3 }}
                                className="space-y-4 text-sm md:text-base leading-relaxed text-muted-foreground"
                            >
                                <p className="group-hover:text-muted-foreground transition-colors duration-300">
                                    {t('home.about.paragraph1')}
                                </p>
                                <p className="group-hover:text-muted-foreground transition-colors duration-300">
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
                        </div>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default AboutSection;
