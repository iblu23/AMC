import { useState, useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { GalleryModal } from './GalleryModal';

const Gallery = memo(() => {
    const { t } = useTranslation();
    const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

    const images = useMemo(() => {
        const importedImages = import.meta.glob('../../Gallery/*.jpg', {
            eager: true,
            import: 'default',
        }) as Record<string, string>;

        const excludedBasenames = new Set([
            'd1229029d3f80f9d1d2d4.jpg',
            '32c28dd760ae031247a48.jpg',
        ]);

        return Object.keys(importedImages)
            .filter((key) => {
                const fileName = key.split('/').pop() ?? key;
                return !excludedBasenames.has(fileName);
            })
            .sort()
            .map((key) => importedImages[key]);
    }, []);

    return (
        <section id="galeria" className="py-6 bg-background relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                {/* Intro & Mission Section - matching OurCenterContent */}
                <section className="relative pb-8 overflow-visible">
                    <div className="max-w-7xl mx-auto text-center px-4 sm:px-6 lg:px-8 md:px-12 xl:px-16">
                        <motion.h2
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className="text-4xl sm:text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent mb-4 sm:mb-4 tracking-normal leading-[1.2] text-center overflow-visible py-3 sm:py-4 min-h-[1.2em] px-2"
                        >
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                {t('gallery.title')}
                            </span>{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent inline-block">
                                {t('gallery.titleHighlight')}
                            </span>
                        </motion.h2>
                    </div>
                </section>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
                    {images.map((img, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, margin: '50px' }}
                            transition={{ duration: 0.5, delay: index * 0.05 }}
                            onClick={() => setSelectedImageIndex(index)}
                            className="relative aspect-square overflow-hidden rounded-3xl cursor-pointer group shadow-lg hover:shadow-2xl transition-all duration-500"
                        >
                            <img
                                src={img}
                                alt={`Gallery image ${index + 1}`}
                                loading="lazy"
                                decoding="async"
                                fetchPriority={index < 6 ? 'high' : 'low'}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 will-change-transform"
                            />
                            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="bg-white/20 hover:bg-white/30 border border-white/40 text-white px-6 py-3 rounded-full flex items-center gap-3 backdrop-blur-md shadow-xl transition-all"
                                    aria-label={`View image ${index + 1}`}
                                >
                                    <Eye className="w-5 h-5 drop-shadow-md" aria-hidden="true" />
                                    <span className="font-normal uppercase tracking-wider text-sm drop-shadow-md">
                                        {t('gallery.view') || 'View'}
                                    </span>
                                </motion.button>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>

            <GalleryModal
                images={images}
                initialIndex={selectedImageIndex ?? 0}
                isOpen={selectedImageIndex !== null}
                onClose={() => setSelectedImageIndex(null)}
            />
        </section>
    );
});

Gallery.displayName = 'Gallery';

export default Gallery;
