import { useState, useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Eye } from 'lucide-react';
import { GalleryModal } from './GalleryModal';

const Gallery = memo(() => {
    const { t } = useTranslation();
    const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

    const images = useMemo(() => {
        const importedImages = import.meta.glob<string>('../../Gallery/*.jpg', {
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
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible">
                    {/* Background Decorations - Copied from Hero */}
                    <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
                        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 blur-[120px] rounded-full animate-pulse" />
                        <div
                            className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#d7c1e4]/20 blur-[120px] rounded-full animate-pulse"
                            style={{ animationDelay: '2s' }}
                        />
                    </div>

                    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
                        <motion.div
                            className="relative group w-full"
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
                            {/* Layer 1: Glow effect */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-primary/20 via-[#9b7fb2]/20 to-accent/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#9b7fb2] to-accent dark:from-[#e2d5ec] dark:via-[#b395ca] dark:to-accent rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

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
                                                        'linear-gradient(90deg, transparent, #6e6185, #b395ca, #6e6185, transparent)',
                                                }}
                                                initial={{ width: 0, opacity: 0 }}
                                                whileInView={{ width: 80, opacity: 1 }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 0.8, delay: 0.2 }}
                                            />

                                            <h2 className="font-script text-2xl sm:text-3xl md:text-4xl font-semibold tracking-tight group-hover:scale-[1.02] transition-transform duration-300 leading-tight">
                                                <span className="text-gradient drop-shadow-sm group-hover:drop-shadow-md transition-all duration-300">
                                                    {t('gallery.title')}{' '}
                                                    {t('gallery.titleHighlight')}
                                                </span>
                                            </h2>

                                            {/* Bottom decorative line */}
                                            <motion.div
                                                className="h-[2px] w-20 mx-auto"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg, transparent, #b395ca, #6e6185, #b395ca, transparent)',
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
                        </motion.div>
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
