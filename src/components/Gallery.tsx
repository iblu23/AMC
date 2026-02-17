import { memo, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { ChevronDown } from 'lucide-react';
import { GalleryModal } from './GalleryModal';
import BackgroundDecoration from './shared/BackgroundDecoration';
import { getPhotoEffect } from './PhotoEffects';
import { useGallerySections, useSectionPhotos } from '../hooks/useGallerySections';
import SectionIntroBackground from './SectionIntroBackground';

function getPhotoUrl(url: string): string {
    if (url.startsWith('http')) return url;
    return url.startsWith('/') ? url : `/${url}`;
}

interface GallerySectionBlockProps {
    sectionKey: string;
    title: string;
    description?: string;
    index: number;
}

const GallerySectionBlock = memo(
    ({ sectionKey, title, description, index }: GallerySectionBlockProps) => {
        const { photos, loading } = useSectionPhotos(sectionKey);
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
                        <p className="text-muted-foreground/60 text-sm">Brak zdjęć w tej sekcji</p>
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
                                        ? 'Pokaż mniej'
                                        : `Pokaż wszystkie (${photos.length})`}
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
                        <motion.div
                            className="relative group w-[32.5%]"
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                            whileHover={{
                                scale: 1.01,
                                y: -2,
                                transition: { duration: 0.3, ease: 'easeOut' },
                            }}
                        >
                            {/* Layer 0: Beige glow (behind purple) */}
                            <div
                                className="absolute -inset-6 rounded-[2.5rem] blur-3xl group-hover:blur-[3.5rem] transition-all duration-700"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--beige-iris-hex, #ede8f5) 0%, var(--beige-cashmere-hex, #f0e8ef) 50%, var(--beige-richest-hex, #cea277) 100%)',
                                    opacity: '0.18',
                                }}
                            />

                            {/* Layer 1: Glow effect */}
                            <div
                                className="absolute -inset-1 rounded-[1.25rem] blur-lg group-hover:blur-xl transition-all duration-300"
                                style={{
                                    background:
                                        'linear-gradient(135deg, var(--glow-color-1-hex) 0%, var(--glow-color-2-hex) 100%)',
                                    opacity: 'var(--glow-opacity, 0.35)',
                                }}
                            />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary to-accent dark:from-accent dark:to-primary rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

                            {/* Layer 3: Main panel */}
                            <div className="relative overflow-hidden rounded-[1.25rem] bg-gradient-medical shadow-xl border border-primary/10 group-hover:shadow-2xl transition-all duration-300">
                                <div className="relative z-10 flex flex-col items-center justify-center p-3 md:p-4">
                                    {/* Layer 4: Outer Glass Panel (Hero Icon Panel Style) */}
                                    <div className="relative rounded-[2rem] bg-white/30 dark:bg-white/5 backdrop-blur-md shadow-xl border border-white/20 p-2 w-full">
                                        {/* Layer 5: Inner Glass Panel */}
                                        <div className="w-full rounded-[1.5rem] bg-white/40 dark:bg-black/20 backdrop-blur-sm p-8 transition-all duration-300 overflow-hidden">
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
                                                transition={{
                                                    duration: 1.5,
                                                    delay: 0.5,
                                                    ease: 'easeInOut',
                                                }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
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
                        <p className="text-muted-foreground font-medium">Brak sekcji galerii.</p>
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
