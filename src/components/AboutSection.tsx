import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GlassPanel } from './shared/GlassPanel';

const AboutSection = () => {
    const { t } = useTranslation();

    return (
        <GlassPanel
            data-bp="about"
            className="h-full"
            showDecorations={true}
            hoverScale={1.01}
            hoverY={-2}
        >
            <div className="relative z-10 flex h-full items-start justify-center w-full">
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
                                        <motion.p
                                            initial={{ opacity: 0, y: 20 }}
                                            whileInView={{ opacity: 1, y: 0 }}
                                            viewport={{ once: true }}
                                            transition={{ duration: 0.8, delay: 0.1 }}
                                            className="text-xs font-normal text-primary uppercase tracking-[0.08em] group-hover:scale-105 transition-transform duration-300"
                                        >
                                            {t('home.about.tag')}
                                        </motion.p>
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
                                        <p>{t('home.about.paragraph1')}</p>
                                        <p>{t('home.about.paragraph2')}</p>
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
        </GlassPanel>
    );
};

export default AboutSection;
