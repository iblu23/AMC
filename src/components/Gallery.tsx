import { memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { GalleryModal } from './GalleryModal';
import BackgroundDecoration from './shared/BackgroundDecoration';
import { getPhotoEffect } from './PhotoEffects';
import { useGallerySections, useSectionPhotos } from '../hooks/useGallerySections';
import SectionIntroBackground from './SectionIntroBackground';
import { GlassPanel } from './shared/GlassPanel';

function getPhotoUrl(url: string): string {
    if (url.startsWith('http')) return url;
    return url.startsWith('/') ? url : `/${url}`;
}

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
        const { photos, loading } = useSectionPhotos(sectionKey, { fallbackToImages: true });
        const [expanded, setExpanded] = useState(false);
        const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

        const visiblePhotos = expanded ? photos : photos.slice(0, 8);

        const galleryUrls = useMemo(() => photos.map((p) => getPhotoUrl(p.url)), [photos]);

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
                                                src={getPhotoUrl(photo.url)}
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
                <GalleryModal
                    images={expanded ? galleryUrls : galleryUrls.slice(0, 8)}
                    initialIndex={selectedIndex ?? 0}
                    isOpen={selectedIndex !== null}
                    onClose={() => setSelectedIndex(null)}
                />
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

                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 flex justify-end">
                        <GlassPanel
                            className="w-[32.5%]"
                            showDecorations={false}
                            hoverScale={1.01}
                            hoverY={-2}
                        >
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

                                <h2 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                    <span className="text-black font-black drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                        {t('gallery.title')}
                                        <br />
                                        {t('gallery.titleHighlight')}
                                    </span>
                                </h2>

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
                        </GlassPanel>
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
