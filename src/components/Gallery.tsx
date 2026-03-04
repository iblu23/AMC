import { memo, useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import BackgroundDecoration from './shared/BackgroundDecoration';
import { getPhotoEffect } from './PhotoEffects';
import { useGallerySections, useSectionPhotos } from '../hooks/useGallerySections';
import SectionIntroBackground from './SectionIntroBackground';
import { resolveMediaUrl } from '../utils/mediaUrl';

const GalleryModal = dynamic(() => import('./GalleryModal').then((mod) => mod.GalleryModal), {
    ssr: false,
    loading: () => null,
});

function getBlurDataURL(seed: string): string {
    const encoded = encodeURIComponent(seed.slice(0, 64));
    return `data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 16'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%237f6699' stop-opacity='0.26'/%3E%3Cstop offset='55%25' stop-color='%23f0e8ef' stop-opacity='0.3'/%3E%3Cstop offset='100%25' stop-color='%23cea277' stop-opacity='0.22'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='24' height='16' fill='url(%23g)'/%3E%3Ctext x='1' y='15' font-size='2' fill='rgba(0,0,0,0.08)'%3E${encoded}%3C/text%3E%3C/svg%3E`;
}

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

        return (
            <motion.div
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: index * 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-6"
            >
                {/* Section Header */}
                <div className="text-center">
                    <motion.div
                        className="h-[2px] w-16 mx-auto mb-4"
                        style={{
                            background:
                                'linear-gradient(90deg, transparent 0%, var(--line-color-1-hex) 30%, var(--line-color-2-hex) 70%, transparent 100%)',
                        }}
                        initial={{ width: 0, opacity: 0 }}
                        whileInView={{ width: 64, opacity: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                    />
                    <h3 className="font-script text-2xl sm:text-3xl font-semibold text-gradient tracking-tight">
                        {title}
                    </h3>
                    {description && (
                        <p className="text-sm text-muted-foreground mt-2 max-w-lg mx-auto">
                            {description}
                        </p>
                    )}
                </div>

                {/* Photo Grid */}
                {loading ? (
                    <div className="text-center py-12">
                        <div className="relative inline-flex items-center justify-center">
                            <div className="absolute w-16 h-16 rounded-full border-2 border-primary/20 animate-ping" />
                            <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary border-t-transparent" />
                        </div>
                    </div>
                ) : error ? (
                    <div className="text-center py-8">
                        <p className="text-muted-foreground/80 text-sm">
                            {t('gallery.emptySectionPhotos')}
                        </p>
                    </div>
                ) : photos.length === 0 ? (
                    <div className="text-center py-8">
                        <p className="text-muted-foreground/60 text-sm">
                            {t('gallery.emptySectionPhotos')}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="photo-fx-gallery-grid">
                            <AnimatePresence>
                                {visiblePhotos.map((photo, i) => {
                                    const PhotoEffect = getPhotoEffect();
                                    return (
                                        <motion.div
                                            key={photo.id}
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                            transition={{ duration: 0.3, delay: i * 0.03 }}
                                            className="h-full"
                                        >
                                            <PhotoEffect
                                                src={galleryUrls[i] || resolveMediaUrl(photo.url)}
                                                alt={photo.alt_text || photo.original_name}
                                                index={i}
                                                priority={index === 0 && i === 0}
                                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                blurDataURL={getBlurDataURL(
                                                    photo.alt_text || photo.original_name
                                                )}
                                                onClick={() =>
                                                    setSelectedIndex(i + (expanded ? 0 : 0))
                                                }
                                                className="h-full"
                                            />
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </div>

                        {/* Expand/Collapse */}
                        {photos.length > 8 && (
                            <div className="text-center pt-2">
                                <button
                                    onClick={() => setExpanded(!expanded)}
                                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-300 border bg-white/60 hover:bg-white/80 text-muted-foreground border-primary/20 hover:border-primary/40 backdrop-blur-sm"
                                >
                                    {expanded
                                        ? t('gallery.showLess')
                                        : t('gallery.showAll', { count: photos.length })}
                                    <ChevronDown
                                        size={16}
                                        className={`transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
                                    />
                                </button>
                            </div>
                        )}
                    </>
                )}

                {/* Lightbox Modal */}
                {selectedIndex !== null && (
                    <GalleryModal
                        images={expanded ? galleryUrls : galleryUrls.slice(0, 8)}
                        initialIndex={selectedIndex}
                        isOpen={true}
                        onClose={() => setSelectedIndex(null)}
                    />
                )}
            </motion.div>
        );
    }
);
GallerySectionBlock.displayName = 'GallerySectionBlock';

const Gallery = memo(() => {
    const { t } = useTranslation();
    const { sections, loading: sectionsLoading } = useGallerySections();

    return (
        <section id="galeria" className="py-6 bg-transparent relative overflow-hidden">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro Header */}
                <section className="relative pt-12 pb-8 overflow-visible bg-transparent">
                    <SectionIntroBackground pageKey="gallery" />
                    <BackgroundDecoration variant="section" />

                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        {/* Outer ambient glow */}
                        <div className="relative w-full max-w-sm mx-auto">
                            {/* Layer 0: Deep ambient glow */}
                            <div
                                className="absolute -inset-5 rounded-[2rem] blur-xl"
                                style={{
                                    background:
                                        'radial-gradient(ellipse at center, rgba(139, 92, 246, 0.1) 0%, transparent 70%)',
                                }}
                            />

                            {/* Main Glass Panel Container */}
                            <motion.div
                                className="relative group"
                                initial={{ opacity: 0, y: 25 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                            >
                                {/* Glass panel frame with gradient border */}
                                <div className="relative rounded-[1.75rem] overflow-hidden">
                                    {/* Gradient border effect */}
                                    <div className="absolute inset-0 rounded-[1.75rem] p-px">
                                        <div
                                            className="w-full h-full rounded-[1.75rem]"
                                            style={{
                                                background:
                                                    'linear-gradient(135deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0.1) 50%, rgba(206, 162, 119, 0.3) 100%)',
                                            }}
                                        />
                                    </div>

                                    {/* Glass background layers */}
                                    <div
                                        className="relative rounded-[1.75rem] bg-gradient-to-br from-white/40 via-white/25 to-white/35 dark:from-white/10 dark:via-white/5 dark:to-white/15 backdrop-blur-xl"
                                        style={{
                                            boxShadow:
                                                '0 8px 32px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.3)',
                                        }}
                                    >
                                        {/* Subtle inner glow */}
                                        <div
                                            className="absolute inset-0 rounded-[1.75rem] pointer-events-none"
                                            style={{
                                                background:
                                                    'radial-gradient(ellipse at 50% 0%, rgba(255,255,255,0.2) 0%, transparent 60%)',
                                            }}
                                        />

                                        {/* Content */}
                                        <div className="relative z-10 px-5 py-7">
                                            {/* Top decorative element - logo */}
                                            <motion.div
                                                className="flex justify-center mb-5"
                                                initial={{ opacity: 0, scale: 0.8 }}
                                                whileInView={{ opacity: 1, scale: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.1 }}
                                            >
                                                <div className="relative w-8 h-8 md:w-10 md:h-10">
                                                    <Image
                                                        src="/listlogo.png"
                                                        alt="Art Medical Center"
                                                        fill
                                                        className="object-contain p-0.5"
                                                        sizes="(max-width: 768px) 32px, 40px"
                                                    />
                                                    {/* Subtle glow behind logo */}
                                                    <div
                                                        className="absolute inset-0 -z-10 w-full h-full rounded-full blur-lg"
                                                        style={{
                                                            background:
                                                                'radial-gradient(circle, rgba(139, 92, 246, 0.15) 0%, transparent 70%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Main title - elegant typography */}
                                            <motion.h2
                                                className="font-script text-xl sm:text-2xl md:text-3xl font-semibold tracking-tight leading-[1.2] text-center mb-5"
                                                initial={{ opacity: 0, y: 15 }}
                                                whileInView={{ opacity: 1, y: 0 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.2 }}
                                            >
                                                <span className="text-foreground">
                                                    {t('gallery.title')}
                                                    <br />
                                                    {t('gallery.titleHighlight')}
                                                </span>
                                            </motion.h2>

                                            {/* Decorative line with gradient */}
                                            <motion.div
                                                className="flex justify-center mb-4"
                                                initial={{ opacity: 0, scaleX: 0 }}
                                                whileInView={{ opacity: 1, scaleX: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.5, delay: 0.3 }}
                                            >
                                                <div className="h-px w-16 relative overflow-hidden">
                                                    <div
                                                        className="absolute inset-0"
                                                        style={{
                                                            background:
                                                                'linear-gradient(90deg, transparent 0%, rgba(139, 92, 246, 0.4) 30%, rgba(206, 162, 119, 0.4) 70%, transparent 100%)',
                                                        }}
                                                    />
                                                </div>
                                            </motion.div>

                                            {/* Bottom decorative element */}
                                            <motion.div
                                                className="flex justify-center"
                                                initial={{ opacity: 0 }}
                                                whileInView={{ opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.4, delay: 0.4 }}
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="h-px w-5 bg-gradient-to-r from-transparent to-primary/30" />
                                                    <div className="w-1 h-1 rounded-full bg-primary/40" />
                                                    <div className="h-px w-5 bg-gradient-to-l from-transparent to-primary/30" />
                                                </div>
                                            </motion.div>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </div>
                    </div>
                </section>

                {/* Gallery Sections */}
                {sectionsLoading ? (
                    <div className="text-center py-16">
                        <div className="relative inline-flex items-center justify-center">
                            <div className="absolute w-16 h-16 rounded-full border-2 border-primary/20 animate-ping" />
                            <div className="animate-spin rounded-full h-10 w-10 border-2 border-primary border-t-transparent" />
                        </div>
                    </div>
                ) : sections.length === 0 ? (
                    <div className="text-center py-16">
                        <p className="text-muted-foreground font-medium">
                            {t('gallery.emptySections')}
                        </p>
                    </div>
                ) : (
                    <div className="space-y-16 py-8">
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
