import { useState, useEffect, useRef, useMemo, memo, useCallback } from 'react';
import { m, useMotionValueEvent, useScroll } from 'framer-motion';
import { Shield, Sparkles, HeartPulse, Ear, Bone, Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { adminApi, type Specialty } from '../services/adminApi';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { GlassPanel } from './shared/GlassPanel';

interface ServiceItem {
    icon: React.ReactNode;
    key: string;
    color: string;
    panelImage: string | null;
}

// Icon and color mapping for each specialty label_key
const specialtyMeta: Record<string, { icon: React.ReactNode; key: string; color: string }> = {
    'home.specialties.cosmeticSurgery': {
        icon: <Sparkles className="text-primary" size={32} />,
        key: 'plasticSurgery',
        color: 'plum',
    },
    'home.specialties.generalSurgery': {
        icon: <Shield className="text-blue-500" size={32} />,
        key: 'generalSurgery',
        color: 'amethyst',
    },
    'home.specialties.aestheticMedicine': {
        icon: <HeartPulse className="text-rose-500" size={32} />,
        key: 'aestheticMedicine',
        color: 'lavender',
    },
    'home.specialties.laryngology': {
        icon: <Ear className="text-emerald-500" size={32} />,
        key: 'laryngology',
        color: 'emerald',
    },
    'home.specialties.orthopedics': {
        icon: <Bone className="text-amber-500" size={32} />,
        key: 'orthopedics',
        color: 'amber',
    },
    'home.specialties.aestheticGynecology': {
        icon: <Users className="text-pink-500" size={32} />,
        key: 'aestheticGynecology',
        color: 'pink',
    },
};

// Fallback static services (used when backend is unavailable)
const fallbackServices: ServiceItem[] = [
    {
        icon: <Sparkles className="text-primary" size={32} />,
        key: 'plasticSurgery',
        color: 'plum',
        panelImage: '/images/specialties/plastic-surgery.jpg',
    },
    {
        icon: <Shield className="text-blue-500" size={32} />,
        key: 'generalSurgery',
        color: 'amethyst',
        panelImage: '/images/specialties/general-surgery.jpg',
    },
    {
        icon: <HeartPulse className="text-rose-500" size={32} />,
        key: 'aestheticMedicine',
        color: 'lavender',
        panelImage: '/images/specialties/aesthetic-medicine.jpg',
    },
    {
        icon: <Ear className="text-emerald-500" size={32} />,
        key: 'laryngology',
        color: 'emerald',
        panelImage: '/images/specialties/laryngology.jpg',
    },
    {
        icon: <Bone className="text-amber-500" size={32} />,
        key: 'orthopedics',
        color: 'amber',
        panelImage: '/images/specialties/orthopedics.jpg',
    },
    {
        icon: <Users className="text-pink-500" size={32} />,
        key: 'aestheticGynecology',
        color: 'pink',
        panelImage: '/images/specialties/aesthetic-gynecology.jpg',
    },
];

const Services = memo(() => {
    const { t } = useTranslation();
    const scrollRef = useRef<HTMLDivElement>(null);
    const listRefs = useRef<Array<HTMLDivElement | null>>([]);
    const overflowRef = useRef<number[]>([]);
    const progressRef = useRef(0);
    const { shouldReduceAnimations } = usePerformanceMode();
    const [columnOffsets, setColumnOffsets] = useState<number[]>([]);

    const [services, setServices] = useState<ServiceItem[]>(fallbackServices);
    const { scrollYProgress } = useScroll({
        target: scrollRef,
        offset: ['start end', 'end start'],
    });

    // Fetch specialties from backend — auto-retries once on failure
    useEffect(() => {
        let cancelled = false;

        const mapSpecialties = (data: Specialty[]): ServiceItem[] =>
            data
                .filter((s) => s.is_active)
                .sort((a, b) => a.order_index - b.order_index)
                .map((s) => {
                    const meta = specialtyMeta[s.label_key];
                    if (!meta) return null;
                    return {
                        icon: meta.icon,
                        key: meta.key,
                        color: meta.color,
                        panelImage: s.panel_image_url || null,
                    };
                })
                .filter(Boolean) as ServiceItem[];

        const loadSpecialties = async (isRetry = false) => {
            try {
                const response = await adminApi.getSpecialties();
                if (cancelled) return;
                if (response.data && response.data.length > 0) {
                    const mapped = mapSpecialties(response.data);
                    if (mapped.length > 0) {
                        setServices(mapped);
                    }
                }
            } catch (err) {
                if (cancelled) return;
                console.warn('Failed to load specialties from backend, using fallback:', err);
                // Auto-retry once after 3 seconds
                if (!isRetry) {
                    setTimeout(() => loadSpecialties(true), 3000);
                }
            }
        };

        loadSpecialties();
        return () => {
            cancelled = true;
        };
    }, []);

    // Split services into 3 columns, each offset so different procedures are visible at the same time
    const columns = useMemo(() => {
        if (services.length === 0) return [[], [], []];
        const len = services.length;
        const repeats = 4; // enough items per column to scroll through
        const buildColumn = (offset: number) => {
            const col: ServiceItem[] = [];
            for (let i = 0; i < len * repeats; i++) {
                col.push(services[(i + offset) % len]);
            }
            return col;
        };
        // Offset each column by 2 so adjacent columns show different procedures
        return [buildColumn(0), buildColumn(2), buildColumn(4)];
    }, [services]);

    const getOffsets = useCallback((progress: number, overflows: number[]) => {
        return overflows.map((overflow, index) => {
            if (overflow <= 0) return 0;
            return index % 2 === 0 ? -overflow + overflow * progress : -overflow * progress;
        });
    }, []);

    const recalculateOverflows = useCallback(() => {
        const overflows = listRefs.current.map((list) => {
            if (!list?.parentElement) return 0;
            return Math.max(0, list.scrollHeight - list.parentElement.clientHeight);
        });

        overflowRef.current = overflows;

        if (shouldReduceAnimations) {
            setColumnOffsets(overflows.map(() => 0));
            return;
        }

        setColumnOffsets(getOffsets(progressRef.current, overflows));
    }, [getOffsets, shouldReduceAnimations]);

    useMotionValueEvent(scrollYProgress, 'change', (latest) => {
        progressRef.current = latest;
        if (shouldReduceAnimations) return;
        setColumnOffsets(getOffsets(latest, overflowRef.current));
    });

    useEffect(() => {
        listRefs.current = listRefs.current.slice(0, columns.length);
        recalculateOverflows();
        window.addEventListener('resize', recalculateOverflows, { passive: true });
        return () => {
            window.removeEventListener('resize', recalculateOverflows);
        };
    }, [columns.length, recalculateOverflows]);

    return (
        <section
            id="uslugi"
            data-bp="services"
            className="pt-20 pb-4 overflow-hidden bg-transparent"
        >
            <GlassPanel
                className="max-w-[1200px] mx-auto mb-14"
                showDecorations={true}
                hoverScale={1.01}
                hoverY={-2}
            >
                <div className="relative z-10 flex flex-col items-center justify-center w-full">
                    <div className="space-y-8 relative w-full">
                        {/* Top decorative line */}
                        <m.div
                            className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mb-6"
                            initial={{ width: 0, opacity: 0 }}
                            whileInView={{ width: 96, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.2 }}
                        />

                        <p className="font-sans text-xs font-normal text-primary uppercase tracking-[0.08em] text-center group-hover:scale-105 transition-transform duration-300">
                            {t('services.section.tag')}
                        </p>
                        <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                            <span className="text-foreground drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                {t('services.section.title')} {t('services.section.titleHighlight')}
                            </span>
                        </h3>

                        {/* Buttons */}
                        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                            <Link
                                href="/cennik"
                                className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                            >
                                {t('services.section.priceListButton')}
                            </Link>
                            <Link
                                href="/galeria"
                                className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                            >
                                {t('services.section.galleryButton')}
                            </Link>
                            <Link
                                href="/zabiegi"
                                className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                            >
                                {t('services.section.allButton')}
                            </Link>
                        </div>

                        {/* Bottom decorative line */}
                        <m.div
                            className="h-[1px] w-24 mx-auto bg-primary/40 leading-none mt-6"
                            initial={{ width: 0, opacity: 0 }}
                            whileInView={{ width: 96, opacity: 1 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, delay: 0.3 }}
                        />
                    </div>
                </div>
            </GlassPanel>

            {/* Column Scroll Gallery */}
            <div ref={scrollRef} className="col-scroll relative">
                {columns.map((colItems, colIndex) => (
                    <div key={colIndex} className="col-scroll__box">
                        <m.div
                            ref={(node) => {
                                listRefs.current[colIndex] = node;
                            }}
                            className="col-scroll__list"
                            style={
                                shouldReduceAnimations
                                    ? undefined
                                    : {
                                          y:
                                              columnOffsets[colIndex] ??
                                              (colIndex % 2 === 0
                                                  ? -(overflowRef.current[colIndex] ?? 0)
                                                  : 0),
                                      }
                            }
                        >
                            {colItems.map((service, itemIndex) => (
                                <figure
                                    key={`${service.key}-${colIndex}-${itemIndex}`}
                                    className="col-scroll__item"
                                >
                                    <Link href={`/zabiegi#${service.key}`}>
                                        <img
                                            className="col-scroll__img"
                                            src={
                                                service.panelImage ||
                                                `/images/specialties/${service.key}.jpg`
                                            }
                                            alt={t(
                                                `proceduresDetailed.categories.${service.key}.title`
                                            )}
                                            width={400}
                                            height={600}
                                            loading="lazy"
                                            decoding="async"
                                            draggable={false}
                                        />
                                        <div className="col-scroll__overlay" />
                                        <div className="col-scroll__caption">
                                            <div className="col-scroll__caption-title">
                                                {t(
                                                    `proceduresDetailed.categories.${service.key}.title`
                                                )}
                                            </div>
                                            <span className="col-scroll__caption-link">
                                                {t('services.learnMore')} <span>→</span>
                                            </span>
                                        </div>
                                    </Link>
                                </figure>
                            ))}
                        </m.div>
                    </div>
                ))}
            </div>
        </section>
    );
});

Services.displayName = 'Services';

export default Services;
