import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { GalleryModal } from './GalleryModal';

const Gallery = () => {
    const { t } = useTranslation();
    const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

    const importedImages = import.meta.glob('../../Gallery/*.jpg', {
        eager: true,
        import: 'default',
    }) as Record<string, string>;

    const excludedBasenames = new Set(['d1229029d3f80f9d1d2d4.jpg', '32c28dd760ae031247a48.jpg']);

    const images = Object.keys(importedImages)
        .filter((key) => {
            const fileName = key.split('/').pop() ?? key;
            return !excludedBasenames.has(fileName);
        })
        .sort()
        .map((key) => importedImages[key]);

    return (
        <section id="galeria" className="py-6 bg-background relative overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="text-center mb-12">
                    <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        whileInView={{ opacity: 1, x: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.6 }}
                        className="security-pillar-card px-8 sm:px-10 py-8 rounded-3xl text-center mx-auto bg-white dark:bg-[#201526] border border-primary/10 ring-1 ring-primary/10 shadow-lg shadow-primary/10 mb-4"
                    >
                        <h2 className="text-3xl lg:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent leading-tight py-2">
                            {t('gallery.title')}{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">
                                {t('gallery.titleHighlight')}
                            </span>
                        </h2>
                    </motion.div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
                    {images.map((img, index) => (
                        <motion.div
                            key={index}
                            onClick={() => setSelectedImageIndex(index)}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.05 }}
                            className="relative aspect-square overflow-hidden rounded-3xl cursor-pointer group shadow-lg hover:shadow-2xl transition-all duration-500"
                        >
                            <img
                                src={img}
                                alt={`Gallery ${index}`}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center">
                                <motion.button
                                    whileHover={{ scale: 1.05 }}
                                    whileTap={{ scale: 0.95 }}
                                    className="bg-white/20 hover:bg-white/30 border border-white/40 text-white px-6 py-3 rounded-full flex items-center gap-3 backdrop-blur-md shadow-xl transition-all"
                                >
                                    <Eye className="w-5 h-5 drop-shadow-md" />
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
};

export default Gallery;
