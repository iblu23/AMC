import { memo, useState, useMemo, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import {
    LayoutGroup,
    motion,
    AnimatePresence,
    useInView,
    useScroll,
    useTransform,
    useSpring,
    useReducedMotion,
} from 'framer-motion';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import BackgroundDecoration from './shared/BackgroundDecoration';
import { getPhotoEffect } from './PhotoEffects';
import { useGallerySections, useSectionPhotos } from '../hooks/useGallerySections';
import SectionIntroBackground from './SectionIntroBackground';
import { resolveMediaUrl } from '../utils/mediaUrl';
import { SharedElement } from './motion/SharedElement';

const GalleryModal = dynamic(() => import('./GalleryModal').then((mod) => mod.GalleryModal), {
    ssr: false,
    loading: () => null,
});

function getBlurDataURL(seed: string): string {
    const encoded = encodeURIComponent(seed.slice(0, 64));
    return `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%237f6699' stop-opacity='0.26'/%3E%3Cstop offset='55%25' stop-color='%23f0e8ef' stop-opacity='0.3'/%3E%3Cstop offset='100%25' stop-color='%23cea277' stop-opacity='0.22'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='24' height='16' fill='url(%23g)'/%3E%3Ctext x='1' y='15' font-size='2' fill='rgba(0,0,0,0.08)'%3E${encoded}%3C/text%3E%3C/svg%3E`;
}

const SECTION_CHROMATICS = [
    {
        glow: 'rgba(139, 92, 246, 0.12)',
        accent: 'rgba(206, 162, 119, 0.15)',
        mesh: 'rgba(237, 232, 245, 0.08)',
    },
    {
        glow: 'rgba(206, 162, 119, 0.14)',
        accent: 'rgba(139, 92, 246, 0.12)',
        mesh: 'rgba(240, 232, 239, 0.08)',
    },
    {
        glow: 'rgba(200, 200, 220, 0.12)',
        accent: 'rgba(206, 162, 119, 0.14)',
        mesh: 'rgba(229, 213, 194, 0.06)',
    },
    {
        glow: 'rgba(229, 213, 194, 0.14)',
        accent: 'rgba(200, 200, 220, 0.12)',
        mesh: 'rgba(139, 92, 246, 0.05)',
    },
];

const EASE_LUXE: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface GallerySectionBlockProps {
    sectionKey: string;
    title: string;
    description?: string;
    index: number;
}

const GallerySectionBlock = memo(
    ({ sectionKey, title, description, index }: GallerySectionBlockProps) => {
        const { t } = useTranslation();
        const { photos, loading, error } = useSectionPhotos(sectionKey);
        const [expanded, setExpanded] = useState(false);
        const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
        const sectionRef = useRef<HTMLDivElement>(null);
        const isInView = useInView(sectionRef, { once: true, amount: 0.15 });
        const prefersReduced = useReducedMotion();

        const chromatic = SECTION_CHROMATICS[index % SECTION_CHROMATICS.length];

        const { scrollYProgress } = useScroll({
            target: sectionRef,
            offset: ['start end', 'end start'],
        });
        const parallaxY = useTransform(scrollYProgress, [0, 1], [30, -30]);
        const meshScale = useTransform(scrollYProgress, [0, 0.5, 1], [0.95, 1.02, 0.98]);

        const [cursorPos, setCursorPos] = useState({ x: 50, y: 50 });
        const handleMouseMove = useCallback(
            (e: React.MouseEvent<HTMLDivElement>) => {
                if (prefersReduced) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setCursorPos({
                    x: ((e.clientX - rect.left) / rect.width) * 100,
                    y: ((e.clientY - rect.top) / rect.height) * 100,
                });
            },
            [prefersReduced]
        );

        const visiblePhotos = expanded ? photos : photos.slice(0, 8);

        const galleryUrls = useMemo(
            () =>
                photos.map((p) => {
                    const resolved = resolveMediaUrl(p.url);
                    if (!resolved) return resolved;
                    const versionSeed = p.created_at || String(p.id);
                    const separator = resolved.includes('?') ? '&' : '?';
                    return `${resolved}${separator}v=${encodeURIComponent(versionSeed)}`;
                }),
            [photos]
        );
        const displayedImages = expanded ? galleryUrls : galleryUrls.slice(0, 8);

        return (
            <motion.div
                ref={sectionRef}
                className="relative"
                initial={{ opacity: 0, y: 60 }}
                animate={isInView ? { opacity: 1, y: 0 } : {}}
                transition={{ duration: 0.9, delay: index * 0.12, ease: EASE_LUXE }}
                onMouseMove={handleMouseMove}
            >
                {/* Layer 0: Dynamic gradient mesh — adapts to chromatic identity */}
                <motion.div
                    className="absolute -inset-12 rounded-[4rem] pointer-events-none"
                    style={{
                        scale: prefersReduced ? 1 : meshScale,
                        background: `
                            radial-gradient(ellipse at ${cursorPos.x}% ${cursorPos.y}%, ${chromatic.glow} 0%, transparent 50%),
                            radial-gradient(ellipse at 20% 80%, ${chromatic.accent} 0%, transparent 45%),
                            radial-gradient(ellipse at 80% 20%, ${chromatic.mesh} 0%, transparent 55%)
                        `,
                        filter: 'blur(60px)',
                        opacity: 0.6,
                    }}
                />

                {/* Layer 1: Glass section container with frosted texture */}
                <div className="relative gallery-frosted-texture gallery-ambient-edge rounded-[2.5rem] overflow-hidden">
                    {/* Layer 2: Multi-layer glassmorphism backdrop */}
                    <div
                        className="absolute inset-0 rounded-[2.5rem]"
                        style={{
                            background:
                                'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.06) 100%)',
                            backdropFilter: 'blur(24px) saturate(1.4)',
                            WebkitBackdropFilter: 'blur(24px) saturate(1.4)',
                        }}
                    />

                    {/* Layer 3: Inner translucent panel */}
                    <div
                        className="absolute inset-[1px] rounded-[2.5rem] pointer-events-none"
                        style={{
                            background:
                                'linear-gradient(180deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.04) 40%, rgba(255,255,255,0.08) 100%)',
                        }}
                    />

                    {/* Layer 4: Cursor-reactive ambient edge light */}
                    <div
                        className="absolute inset-0 rounded-[2.5rem] pointer-events-none transition-opacity duration-700"
                        style={{
                            background: `radial-gradient(800px circle at ${cursorPos.x}% ${cursorPos.y}%, rgba(206, 162, 119, 0.06), transparent 40%)`,
                            opacity: prefersReduced ? 0 : 1,
                        }}
                    />

                    {/* Content wrapper with architectural spacing */}
                    <div className="relative z-10 px-6 sm:px-10 lg:px-14 py-12 sm:py-16 lg:py-20 space-y-10">
                        {/* Section Header — editorial typography */}
                        <div className="text-center space-y-5">
                            {/* Purple decorative divider above title */}
                            <motion.div
                                className="h-[2px] w-20 mx-auto rounded-full"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.7) 30%, rgba(139, 92, 246, 0.9) 50%, rgba(139, 92, 246, 0.7) 70%, transparent 100%)',
                                }}
                                initial={{ width: 0, opacity: 0 }}
                                animate={isInView ? { width: 80, opacity: 1 } : {}}
                                transition={{ duration: 1, delay: 0.3, ease: EASE_LUXE }}
                            />

                            <motion.h3
                                className="font-script text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight leading-[1.15] text-black"
                                initial={{ opacity: 0, y: 20 }}
                                animate={isInView ? { opacity: 1, y: 0 } : {}}
                                transition={{ duration: 0.7, delay: 0.2, ease: EASE_LUXE }}
                            >
                                {title}
                            </motion.h3>

                            {description && (
                                <motion.p
                                    className="text-sm sm:text-base text-muted-foreground/70 font-light max-w-xl mx-auto leading-relaxed tracking-wide"
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={isInView ? { opacity: 1, y: 0 } : {}}
                                    transition={{ duration: 0.6, delay: 0.35, ease: EASE_LUXE }}
                                >
                                    {description}
                                </motion.p>
                            )}

                            {/* Purple line below description */}
                            <motion.div
                                className="h-[1.5px] w-12 mx-auto rounded-full"
                                style={{
                                    background:
                                        'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.5) 30%, rgba(139, 92, 246, 0.7) 50%, rgba(139, 92, 246, 0.5) 70%, transparent 100%)',
                                }}
                                initial={{ width: 0, opacity: 0 }}
                                animate={isInView ? { width: 48, opacity: 1 } : {}}
                                transition={{ duration: 0.8, delay: 0.45, ease: EASE_LUXE }}
                            />
                        </div>

                        {/* Photo Grid with parallax depth */}
                        {loading ? (
                            <div className="space-y-6">
                                <div className="h-8 w-64 mx-auto rounded-xl bg-white/35 dark:bg-white/15 animate-pulse" />
                                <div className="photo-fx-gallery-grid" aria-hidden="true">
                                    {Array.from({ length: 8 }).map((_, skeletonIndex) => (
                                        <div
                                            key={`gallery-skeleton-${sectionKey}-${skeletonIndex}`}
                                            className="rounded-2xl bg-gradient-to-br from-white/35 via-white/22 to-white/30 dark:from-white/10 dark:via-white/6 dark:to-white/8 animate-pulse"
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : error || photos.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-muted-foreground/50 text-sm font-light tracking-wider uppercase">
                                    {t('gallery.emptySectionPhotos')}
                                </p>
                            </div>
                        ) : (
                            <LayoutGroup id={`gallery-shared-${sectionKey}`}>
                                <motion.div
                                    className="photo-fx-gallery-grid"
                                    style={{ y: prefersReduced ? 0 : parallaxY }}
                                >
                                    <AnimatePresence mode="popLayout">
                                        {visiblePhotos.map((photo, i) => {
                                            const PhotoEffect = getPhotoEffect();
                                            return (
                                                <motion.div
                                                    key={photo.id}
                                                    className="relative h-full gallery-diffusion-shadow rounded-2xl"
                                                    initial={{
                                                        opacity: 0,
                                                        scale: 0.88,
                                                        y: 30,
                                                        filter: 'blur(8px)',
                                                    }}
                                                    animate={{
                                                        opacity: 1,
                                                        scale: 1,
                                                        y: 0,
                                                        filter: 'blur(0px)',
                                                    }}
                                                    exit={{
                                                        opacity: 0,
                                                        scale: 0.92,
                                                        filter: 'blur(4px)',
                                                    }}
                                                    transition={{
                                                        duration: 0.5,
                                                        delay: i * 0.04,
                                                        ease: EASE_LUXE,
                                                    }}
                                                    layout
                                                >
                                                    <SharedElement
                                                        layoutId={`gallery-image-${sectionKey}-${i}`}
                                                        className="h-full"
                                                    >
                                                        <PhotoEffect
                                                            src={
                                                                galleryUrls[i] ||
                                                                resolveMediaUrl(photo.url)
                                                            }
                                                            alt={
                                                                photo.alt_text ||
                                                                photo.original_name
                                                            }
                                                            index={i}
                                                            priority={index === 0 && i === 0}
                                                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                            blurDataURL={getBlurDataURL(
                                                                photo.alt_text ||
                                                                    photo.original_name
                                                            )}
                                                            width={photo.width}
                                                            height={photo.height}
                                                            onClick={() => setSelectedIndex(i)}
                                                            className="h-full"
                                                        />
                                                    </SharedElement>
                                                </motion.div>
                                            );
                                        })}
                                    </AnimatePresence>
                                </motion.div>

                                {photos.length > 8 && (
                                    <motion.div
                                        className="flex justify-center pt-4"
                                        initial={{ opacity: 0 }}
                                        animate={isInView ? { opacity: 1 } : {}}
                                        transition={{ delay: 0.6 }}
                                    >
                                        <motion.button
                                            onClick={() => setExpanded(!expanded)}
                                            className="group/btn relative inline-flex items-center gap-2.5 px-8 py-3 rounded-full text-sm font-medium tracking-wider uppercase transition-all duration-500 border border-white/20 hover:border-white/35 text-muted-foreground/80 hover:text-foreground overflow-hidden"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.06) 100%)',
                                                backdropFilter: 'blur(20px) saturate(1.3)',
                                                WebkitBackdropFilter: 'blur(20px) saturate(1.3)',
                                                boxShadow:
                                                    '0 4px 24px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.15)',
                                            }}
                                            whileHover={{ scale: 1.04, y: -1 }}
                                            whileTap={{ scale: 0.97 }}
                                        >
                                            <span className="relative z-10">
                                                {expanded
                                                    ? t('gallery.showLess')
                                                    : t('gallery.showAll', {
                                                          count: photos.length,
                                                      })}
                                            </span>
                                            <ChevronDown
                                                size={14}
                                                className={`relative z-10 transition-transform duration-500 ${expanded ? 'rotate-180' : ''}`}
                                            />
                                            <div className="absolute inset-0 opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                                        </motion.button>
                                    </motion.div>
                                )}

                                {selectedIndex !== null && (
                                    <GalleryModal
                                        images={displayedImages}
                                        initialIndex={selectedIndex}
                                        isOpen={true}
                                        sharedLayoutPrefix={`gallery-image-${sectionKey}`}
                                        onClose={() => setSelectedIndex(null)}
                                    />
                                )}
                            </LayoutGroup>
                        )}
                    </div>
                </div>
            </motion.div>
        );
    }
);
GallerySectionBlock.displayName = 'GallerySectionBlock';

const Gallery = memo(() => {
    const { t } = useTranslation();
    const { sections, loading: sectionsLoading } = useGallerySections();
    const heroRef = useRef<HTMLDivElement>(null);
    const heroInView = useInView(heroRef, { once: true, amount: 0.2 });
    const prefersReduced = useReducedMotion();

    const { scrollYProgress: heroScrollY } = useScroll({
        target: heroRef,
        offset: ['start end', 'end start'],
    });
    const heroParallax = useTransform(heroScrollY, [0, 1], [20, -20]);
    const heroSpring = useSpring(heroParallax, { stiffness: 80, damping: 20 });

    return (
        <section id="galeria" className="relative overflow-hidden bg-transparent">
            {/* Global ambient gradient mesh backdrop */}
            <div className="absolute inset-0 pointer-events-none">
                <div
                    className="absolute top-0 left-1/4 w-[600px] h-[600px] rounded-full opacity-[0.04]"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(139, 92, 246, 0.3) 0%, transparent 70%)',
                        filter: 'blur(80px)',
                    }}
                />
                <div
                    className="absolute bottom-1/4 right-1/6 w-[500px] h-[500px] rounded-full opacity-[0.035]"
                    style={{
                        background:
                            'radial-gradient(circle, rgba(206, 162, 119, 0.3) 0%, transparent 70%)',
                        filter: 'blur(80px)',
                    }}
                />
                <div
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full opacity-[0.025]"
                    style={{
                        background:
                            'radial-gradient(ellipse, rgba(200, 200, 220, 0.2) 0%, transparent 70%)',
                        filter: 'blur(100px)',
                    }}
                />
            </div>

            <div className="relative max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32 py-8 sm:py-12 lg:py-16">
                {/* Intro Header — Immersive glass hero */}
                <motion.section
                    ref={heroRef}
                    className="relative pt-8 sm:pt-12 pb-12 sm:pb-16 overflow-visible bg-transparent"
                    style={{ y: prefersReduced ? 0 : heroSpring }}
                >
                    <SectionIntroBackground pageKey="gallery" />
                    <BackgroundDecoration variant="section" />

                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <div className="relative w-full max-w-md mx-auto">
                            {/* Layer 0: Deep chromatic ambient glow */}
                            <div
                                className="absolute -inset-8 rounded-[3rem] blur-2xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at 40% 30%, rgba(139, 92, 246, 0.1) 0%, transparent 55%), radial-gradient(ellipse at 60% 70%, rgba(206, 162, 119, 0.08) 0%, transparent 55%)',
                                }}
                            />

                            {/* Main Glass Panel */}
                            <motion.div
                                className="relative group gallery-frosted-texture"
                                initial={{ opacity: 0, y: 30, scale: 0.97 }}
                                animate={heroInView ? { opacity: 1, y: 0, scale: 1 } : {}}
                                transition={{ duration: 0.8, ease: EASE_LUXE }}
                            >
                                {/* Layer 2: Purple glass border frame */}
                                <div className="absolute -inset-[20px] rounded-[2rem] bg-gradient-to-r from-primary/70 via-primary/50 to-primary/70 opacity-[0.35] group-hover:opacity-[0.45] transition-opacity duration-300 pointer-events-none" />

                                {/* Inner glow border */}
                                <div className="absolute -inset-[16px] rounded-[1.75rem] border border-primary/20 pointer-events-none" />

                                {/* Gradient border frame — champagne to platinum */}
                                <div className="absolute inset-0 rounded-[2rem] p-px pointer-events-none">
                                    <div
                                        className="w-full h-full rounded-[2rem]"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(229,213,194,0.45) 0%, rgba(255,255,255,0.15) 30%, rgba(200,200,220,0.25) 60%, rgba(206,162,119,0.35) 100%)',
                                        }}
                                    />
                                </div>

                                {/* Multi-layer glass backdrop */}
                                <div
                                    className="relative rounded-[2rem] gallery-diffusion-shadow overflow-hidden bg-white dark:bg-gray-900"
                                    style={{
                                        backdropFilter: 'blur(32px) saturate(1.5)',
                                        WebkitBackdropFilter: 'blur(32px) saturate(1.5)',
                                    }}
                                >
                                    {/* Radial highlight layers */}
                                    <div
                                        className="absolute inset-0 rounded-[2rem] pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at 30% 0%, rgba(255,255,255,0.25) 0%, transparent 50%), radial-gradient(ellipse at 70% 100%, rgba(206, 162, 119, 0.08) 0%, transparent 40%)',
                                        }}
                                    />

                                    {/* Content with editorial spacing */}
                                    <div className="relative z-10 px-8 sm:px-10 py-10 sm:py-12">
                                        {/* Logo with ethereal glow */}
                                        <motion.div
                                            className="flex justify-center mb-7"
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={heroInView ? { opacity: 1, scale: 1 } : {}}
                                            transition={{
                                                duration: 0.6,
                                                delay: 0.15,
                                                ease: EASE_LUXE,
                                            }}
                                        >
                                            <div className="relative w-9 h-9 md:w-11 md:h-11">
                                                <Image
                                                    src="/Kwiatek.png"
                                                    alt="Art Medical Center"
                                                    fill
                                                    className="object-contain p-0.5"
                                                    sizes="(max-width: 768px) 36px, 44px"
                                                />
                                                <div
                                                    className="absolute inset-0 -z-10 rounded-full blur-xl"
                                                    style={{
                                                        background:
                                                            'radial-gradient(circle, rgba(206, 162, 119, 0.2) 0%, rgba(139, 92, 246, 0.1) 50%, transparent 70%)',
                                                    }}
                                                />
                                            </div>
                                        </motion.div>

                                        {/* Title — architectural typography */}
                                        <motion.h2
                                            className="font-script text-xl sm:text-2xl md:text-3xl lg:text-[2rem] font-semibold tracking-tight leading-[1.15] text-center mb-6"
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={heroInView ? { opacity: 1, y: 0 } : {}}
                                            transition={{
                                                duration: 0.6,
                                                delay: 0.25,
                                                ease: EASE_LUXE,
                                            }}
                                        >
                                            <span className="text-black">
                                                {t('gallery.title')}
                                                <br />
                                                {t('gallery.titleHighlight')}
                                            </span>
                                        </motion.h2>

                                        {/* Purple accent line */}
                                        <motion.div
                                            className="flex justify-center mb-5"
                                            initial={{ opacity: 0, scaleX: 0 }}
                                            animate={heroInView ? { opacity: 1, scaleX: 1 } : {}}
                                            transition={{
                                                duration: 0.7,
                                                delay: 0.35,
                                                ease: EASE_LUXE,
                                            }}
                                        >
                                            <div
                                                className="h-[2px] w-20 rounded-full"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.6) 30%, rgba(139, 92, 246, 0.85) 50%, rgba(139, 92, 246, 0.6) 70%, transparent 100%)',
                                                }}
                                            />
                                        </motion.div>

                                        {/* Decorative platinum ornament */}
                                        <motion.div
                                            className="flex justify-center"
                                            initial={{ opacity: 0 }}
                                            animate={heroInView ? { opacity: 1 } : {}}
                                            transition={{ duration: 0.5, delay: 0.45 }}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="h-px w-6"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, transparent, rgba(139, 92, 246, 0.5))',
                                                    }}
                                                />
                                                <div
                                                    className="w-1.5 h-1.5 rounded-full"
                                                    style={{
                                                        background: 'rgba(139, 92, 246, 0.6)',
                                                    }}
                                                />
                                                <div
                                                    className="h-px w-6"
                                                    style={{
                                                        background:
                                                            'linear-gradient(90deg, rgba(139, 92, 246, 0.5), transparent)',
                                                    }}
                                                />
                                            </div>
                                        </motion.div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </motion.section>

                {/* Gallery Sections — immersive spatial layout */}
                {sectionsLoading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="relative">
                            <div className="absolute w-20 h-20 rounded-full border border-primary/10 animate-ping" />
                            <div className="w-14 h-14 rounded-full border-2 border-primary/25 border-t-transparent animate-spin" />
                            <div
                                className="absolute -inset-6 rounded-full blur-2xl opacity-30"
                                style={{
                                    background:
                                        'radial-gradient(circle, rgba(206, 162, 119, 0.3) 0%, transparent 70%)',
                                }}
                            />
                        </div>
                    </div>
                ) : sections.length === 0 ? (
                    <div className="text-center py-20">
                        <p className="text-muted-foreground/60 font-light tracking-wider text-sm uppercase">
                            {t('gallery.emptySections')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-20 sm:space-y-28 lg:space-y-32 py-8 sm:py-12">
                        {sections.map((section, idx) => (
                            <GallerySectionBlock
                                key={section.section_key}
                                sectionKey={section.section_key}
                                title={section.title}
                                description={section.description}
                                index={idx}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
});

Gallery.displayName = 'Gallery';

export default Gallery;
