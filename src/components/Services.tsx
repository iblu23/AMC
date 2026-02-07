import { useState, useEffect, useRef, useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import {
    Shield,
    Sparkles,
    HeartPulse,
    Ear,
    Bone,
    Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { adminApi, type Specialty } from '../services/adminApi';

gsap.registerPlugin(ScrollTrigger);

interface ServiceItem {
    icon: React.ReactNode;
    key: string;
    color: string;
    panelImage: string | null;
}

const Services = memo(() => {
    const { t } = useTranslation();
    const scrollRef = useRef<HTMLDivElement>(null);

    // Icon and color mapping for each specialty label_key
    const specialtyMeta: Record<string, { icon: React.ReactNode; key: string; color: string }> = {
        'home.specialties.cosmeticSurgery': { icon: <Sparkles className="text-primary" size={32} />, key: 'plasticSurgery', color: 'plum' },
        'home.specialties.generalSurgery': { icon: <Shield className="text-blue-500" size={32} />, key: 'generalSurgery', color: 'amethyst' },
        'home.specialties.aestheticMedicine': { icon: <HeartPulse className="text-rose-500" size={32} />, key: 'aestheticMedicine', color: 'lavender' },
        'home.specialties.laryngology': { icon: <Ear className="text-emerald-500" size={32} />, key: 'laryngology', color: 'emerald' },
        'home.specialties.orthopedics': { icon: <Bone className="text-amber-500" size={32} />, key: 'orthopedics', color: 'amber' },
        'home.specialties.aestheticGynecology': { icon: <Users className="text-pink-500" size={32} />, key: 'aestheticGynecology', color: 'pink' },
    };

    // Fallback static services (used when backend is unavailable)
    const fallbackServices: ServiceItem[] = [
        { icon: <Sparkles className="text-primary" size={32} />, key: 'plasticSurgery', color: 'plum', panelImage: '/images/specialties/plastic-surgery.jpg' },
        { icon: <Shield className="text-blue-500" size={32} />, key: 'generalSurgery', color: 'amethyst', panelImage: '/images/specialties/general-surgery.jpg' },
        { icon: <HeartPulse className="text-rose-500" size={32} />, key: 'aestheticMedicine', color: 'lavender', panelImage: '/images/specialties/aesthetic-medicine.jpg' },
        { icon: <Ear className="text-emerald-500" size={32} />, key: 'laryngology', color: 'emerald', panelImage: '/images/specialties/laryngology.jpg' },
        { icon: <Bone className="text-amber-500" size={32} />, key: 'orthopedics', color: 'amber', panelImage: '/images/specialties/orthopedics.jpg' },
        { icon: <Users className="text-pink-500" size={32} />, key: 'aestheticGynecology', color: 'pink', panelImage: '/images/specialties/aesthetic-gynecology.jpg' },
    ];

    const [services, setServices] = useState<ServiceItem[]>(fallbackServices);

    // Fetch specialties from backend
    useEffect(() => {
        const loadSpecialties = async () => {
            try {
                const response = await adminApi.getSpecialties();
                if (response.data && response.data.length > 0) {
                    const mapped = response.data
                        .filter((s: Specialty) => s.is_active)
                        .sort((a: Specialty, b: Specialty) => a.order_index - b.order_index)
                        .map((s: Specialty) => {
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

                    if (mapped.length > 0) {
                        setServices(mapped);
                    }
                }
            } catch (err) {
                console.warn('Failed to load specialties from backend, using fallback:', err);
            }
        };
        loadSpecialties();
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
        return [
            buildColumn(0),
            buildColumn(2),
            buildColumn(4),
        ];
    }, [services]);

    // GSAP ScrollTrigger: columns scroll in opposite directions within the clipped container
    useEffect(() => {
        if (!scrollRef.current || services.length === 0) return;

        const ctx = gsap.context(() => {
            const section = scrollRef.current;
            const oddLists = gsap.utils.toArray<HTMLElement>('.col-scroll__box:nth-child(odd) .col-scroll__list');
            const evenLists = gsap.utils.toArray<HTMLElement>('.col-scroll__box:nth-child(even) .col-scroll__list');

            // Odd columns: start shifted up, scroll down into view
            oddLists.forEach((list) => {
                const overflow = list.scrollHeight - list.parentElement!.clientHeight;
                if (overflow <= 0) return;
                gsap.fromTo(list, { y: -overflow }, {
                    y: 0,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: section,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    },
                });
            });

            // Even columns: start at top, scroll up
            evenLists.forEach((list) => {
                const overflow = list.scrollHeight - list.parentElement!.clientHeight;
                if (overflow <= 0) return;
                gsap.fromTo(list, { y: 0 }, {
                    y: -overflow,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: section,
                        start: 'top bottom',
                        end: 'bottom top',
                        scrub: true,
                    },
                });
            });

        }, scrollRef);

        return () => ctx.revert();
    }, [services]);

    return (
        <section id="uslugi" data-bp="services" className="pt-20 pb-4 overflow-hidden bg-transparent">
            <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{
                    scale: 1.01,
                    y: -2,
                    transition: { duration: 0.3, ease: 'easeOut' },
                }}
                className="group relative max-w-[1200px] mx-auto mb-14"
            >
                {/* Layer 1: Glow effect */}
                <div className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300" style={{ background: 'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)', opacity: 'var(--glow-opacity, 0.35)' }} />

                {/* Layer 2: Gradient border */}
                <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                {/* Layer 3: Main panel */}
                <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                    <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                        {/* Layer 4: Interior Glass Panel */}
                        <div className="w-full rounded-[1rem] border border-white/40 dark:border-white/10 bg-white/40 dark:bg-slate-900/40 p-4 sm:p-5 backdrop-blur-xl shadow-xl group-hover:bg-white/50 dark:group-hover:bg-slate-900/50 transition-all duration-300 overflow-hidden">
                            <div className="relative z-10 space-y-3">
                                {/* Top decorative line */}
                                <motion.div
                                    className="h-[2px] w-20 mx-auto"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                                    }}
                                    initial={{ width: 0, opacity: 0 }}
                                    whileInView={{ width: 80, opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.2 }}
                                />

                                <h2 className="font-sans text-xs font-normal text-primary uppercase tracking-[0.3em] text-center group-hover:scale-105 transition-transform duration-300">
                                    {t('services.section.tag')}
                                </h2>
                                <h3 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight text-center group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                    <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                        {t('services.section.title')}{' '}
                                        {t('services.section.titleHighlight')}
                                    </span>
                                </h3>

                                {/* Buttons */}
                                <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                                    <Link
                                        to="/price-list"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('services.section.priceListButton')}
                                    </Link>
                                    <Link
                                        to="/gallery"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('services.section.galleryButton')}
                                    </Link>
                                    <Link
                                        to="/zabiegi"
                                        className="btn-premium inline-flex items-center justify-center gap-2 px-5 py-2 bg-primary/80 text-white rounded-full font-medium uppercase tracking-widest text-xs border border-primary/20 transition-all hover:bg-primary hover:text-white hover:border-primary hover:shadow-lg hover:shadow-primary/30 hover:scale-105"
                                    >
                                        {t('services.section.allButton')}
                                    </Link>
                                </div>

                                {/* Bottom decorative line */}
                                <motion.div
                                    className="h-[2px] w-20 mx-auto"
                                    style={{
                                        background:
                                            'linear-gradient(90deg, transparent 0%, var(--line-color-2-hex) 30%, var(--line-color-1-hex) 70%, transparent 100%)',
                                    }}
                                    initial={{ width: 0, opacity: 0 }}
                                    whileInView={{ width: 80, opacity: 1 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.8, delay: 0.3 }}
                                />
                            </div>

                            {/* Shimmer effect inside panel */}
                            <motion.div
                                className="absolute inset-0 pointer-events-none"
                                style={{
                                    background:
                                        'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.15) 50%, transparent 60%)',
                                }}
                                initial={{ x: '-100%' }}
                                whileInView={{ x: '200%' }}
                                viewport={{ once: true }}
                                transition={{ duration: 1.5, delay: 0.5, ease: 'easeInOut' }}
                            />
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* Column Scroll Gallery */}
            <div ref={scrollRef} className="col-scroll">
                {columns.map((colItems, colIndex) => (
                    <div key={colIndex} className="col-scroll__box">
                        <div className="col-scroll__list">
                            {colItems.map((service, itemIndex) => (
                                <figure
                                    key={`${service.key}-${colIndex}-${itemIndex}`}
                                    className="col-scroll__item"
                                >
                                    <Link to={`/zabiegi#${service.key}`}>
                                        <img
                                            className="col-scroll__img"
                                            src={service.panelImage || `/images/specialties/${service.key}.jpg`}
                                            alt={t(`proceduresDetailed.categories.${service.key}.title`)}
                                            loading="lazy"
                                            draggable={false}
                                        />
                                        <div className="col-scroll__overlay" />
                                        <div className="col-scroll__caption">
                                            <div className="col-scroll__caption-title">
                                                {t(`proceduresDetailed.categories.${service.key}.title`)}
                                            </div>
                                            <span className="col-scroll__caption-link">
                                                {t('services.learnMore')} <span>→</span>
                                            </span>
                                        </div>
                                    </Link>
                                </figure>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
});

Services.displayName = 'Services';

export default Services;
