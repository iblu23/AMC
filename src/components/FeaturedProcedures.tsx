import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { OptimizedImage } from './OptimizedImage';
import { adminApi, type Procedure } from '../services/adminApi';
import { GlassPanel } from './shared/GlassPanel';
import { fetchWithRetry } from '../utils/fetchWithRetry';

const ProcedureSkeletonCard = () => (
    <div className="animate-pulse bg-card rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-lg border border-primary/10">
        <div className="h-48 sm:h-64 bg-primary/5" />
        <div className="p-4 sm:p-6 space-y-3">
            <div className="h-5 bg-primary/10 rounded w-3/4" />
            <div className="space-y-2">
                <div className="h-3 bg-primary/5 rounded w-full" />
                <div className="h-3 bg-primary/5 rounded w-5/6" />
            </div>
            <div className="h-4 bg-primary/10 rounded w-1/3 mt-2" />
        </div>
    </div>
);

const FeaturedProcedures = () => {
    const { t, i18n } = useTranslation();
    const currentLang = (i18n.resolvedLanguage || i18n.language || 'pl').split('-')[0];
    const [procedures, setProcedures] = useState<Procedure[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);

    useEffect(() => {
        loadFeaturedProcedures();
    }, [currentLang]);

    const loadFeaturedProcedures = async () => {
        setLoadError(false);
        setLoading(true);
        try {
            const response = await fetchWithRetry(() =>
                adminApi.getFeaturedProcedures(4, currentLang)
            );
            setProcedures(response.data || []);
        } catch (error) {
            console.error('Failed to load featured procedures:', error);
            setLoadError(true);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <section className="py-6 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8 mt-8">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <ProcedureSkeletonCard key={i} />
                        ))}
                    </div>
                </div>
            </section>
        );
    }

    if (loadError) {
        return (
            <section className="py-6 bg-transparent relative z-10">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                    <div className="flex flex-col items-center justify-center py-12 gap-4">
                        <p className="text-muted-foreground text-sm">
                            {t('errors.loadFailed', 'Nie udało się załadować zabiegów.')}
                        </p>
                        <button
                            onClick={loadFeaturedProcedures}
                            className="px-4 py-2 bg-primary text-white rounded-lg text-sm hover:bg-primary/90 transition-colors"
                        >
                            {t('buttons.retry', 'Spróbuj ponownie')}
                        </button>
                    </div>
                </div>
            </section>
        );
    }

    if (procedures.length === 0) {
        return null;
    }

    return (
        <section className="py-6 bg-transparent relative z-10">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-20">
                <GlassPanel className="mb-6 sm:mb-8">
                    <div className="space-y-8">
                        <motion.div
                            className="h-[2px] w-48 mx-auto mb-6"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                transformOrigin: 'center',
                            }}
                            initial={{ scaleX: 0, opacity: 0 }}
                            whileInView={{ scaleX: 1, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        />

                        <p className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center group-hover:scale-105 transition-transform duration-300">
                            {t('home.recommended.tag')}
                        </p>

                        <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold text-foreground tracking-tight leading-tight text-center group-hover:scale-[1.02] transition-transform duration-300">
                            {t('home.recommended.title.regular')}{' '}
                            <span className="text-foreground drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                {t('home.recommended.title.highlight')}
                            </span>
                        </h3>

                        <p className="text-base sm:text-lg md:text-xl max-w-2xl mx-auto leading-relaxed font-light text-foreground/70 text-center">
                            {t('home.recommended.subtitle')}
                        </p>

                        <motion.div
                            className="h-[2px] w-48 mx-auto mt-6"
                            style={{
                                background:
                                    'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 25%, var(--line-color-2-hex) 75%, transparent 100%)',
                                transformOrigin: 'center',
                            }}
                            initial={{ scaleX: 0, opacity: 0 }}
                            whileInView={{ scaleX: 1, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.9, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
                        />
                    </div>
                </GlassPanel>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
                    {procedures.map((procedure, index) => (
                        <motion.div
                            key={procedure.id}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <Link
                                to={`/zabiegi#${procedure.slug}`}
                                className="group block bg-card rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-lg border border-primary/10 active:border-primary/30 sm:hover:border-primary/30 transition-all duration-300 active:scale-[0.98] sm:hover:scale-[1.02]"
                            >
                                <div className="relative h-48 sm:h-64 overflow-hidden">
                                    <OptimizedImage
                                        src={
                                            procedure.image_url || '/images/procedures/default.png'
                                        }
                                        alt={procedure.name}
                                        priority={index < 2}
                                        decoding="async"
                                        width="800"
                                        height="600"
                                        className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-700"
                                    />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
                                </div>
                                <div className="p-4 sm:p-6">
                                    <h4 className="text-lg sm:text-xl font-medium sm:font-normal text-foreground mb-2 sm:mb-3 group-hover:text-primary transition-colors leading-tight">
                                        {procedure.name}
                                    </h4>
                                    <p className="text-muted-foreground text-sm leading-relaxed mb-3 sm:mb-4 line-clamp-3">
                                        {procedure.description ||
                                            t('home.recommended.defaultDescription')}
                                    </p>
                                    <div className="flex items-center gap-2 text-primary font-medium text-sm group-hover:gap-4 transition-all">
                                        {t('buttons.seeMore')} <ArrowRight size={16} />
                                    </div>
                                </div>
                            </Link>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default FeaturedProcedures;
