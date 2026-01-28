import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const Gallery = () => {
    const { t } = useTranslation();

    const importedImages = import.meta.glob('../../Gallery/*.jpg', {
        eager: true,
        import: 'default'
    }) as Record<string, string>;

    const excludedBasenames = new Set([
        'd1229029d3f80f9d1d2d4.jpg',
        '32c28dd760ae031247a48.jpg'
    ]);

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
                <div className="text-center mb-4">
                    <motion.h2
                        initial={{ opacity: 0, y: 20 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        className="text-4xl md:text-5xl font-bold text-primary mb-4"
                    >
                        {t('gallery.title')} <span className="text-primary">{t('gallery.titleHighlight')}</span>
                    </motion.h2>
                    <div className="h-1 w-20 bg-gradient-to-r from-primary to-[#b99cc9] mx-auto rounded-full mb-6" />
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-8">
                    {images.map((img, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, scale: 0.9 }}
                            whileInView={{ opacity: 1, scale: 1 }}
                            viewport={{ once: true }}
                            transition={{ delay: index * 0.05 }}
                            className="relative aspect-square overflow-hidden rounded-3xl cursor-pointer group"
                        >
                            <img
                                src={img}
                                alt={`Gallery ${index}`}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                            />
                            <div className="absolute inset-0 bg-primary/25 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                                <span className="text-primary-foreground font-bold text-lg tracking-wide">{t('gallery.view')}</span>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default Gallery;
