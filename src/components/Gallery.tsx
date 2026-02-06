import { memo, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { GalleryModal } from './GalleryModal';
import { useGallery } from '../hooks/useGallery';
import { getImageUrl } from '../services/galleryApi';
import BackgroundDecoration from './shared/BackgroundDecoration';

const Gallery = memo(() => {
    const { t } = useTranslation();
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
    const [selectedCategory, setSelectedCategory] = useState<string>('');
    const { images, loading, error, refresh, categories } = useGallery(
        selectedCategory || undefined
    );

    // Get grid span classes based on index for alternating layout
    // Pattern: small (1x1), big (2x1), small (1x1), big (2x1)...
    const getGridClasses = (index: number): string => {
        // Odd indices (1, 3, 5, 7...) are big (horizontal stretch)
        if (index % 2 === 1) return 'col-span-2 row-span-1';
        // Even indices (0, 2, 4, 6...) are small
        return 'col-span-1 row-span-1';
    };

    return (
        <section id="galeria" className="py-6 bg-background relative overflow-hidden">
            <div className="max-w-[1600px] mx-auto px-4 sm:px-12 lg:px-20 xl:px-32">
                {/* Intro & Mission Section */}
                <section className="relative pt-12 pb-16 overflow-visible">
                    <BackgroundDecoration variant="section" />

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
                            <div className="absolute -inset-1 bg-gradient-to-r from-[#B29B89]/20 via-[#c4ad9d]/20 to-[#a08a78]/20 rounded-[1.25rem] blur-lg opacity-75 group-hover:opacity-100 group-hover:blur-xl transition-all duration-300" />

                            {/* Layer 2: Gradient border */}
                            <div className="absolute -inset-[1px] bg-gradient-to-r from-primary via-[#B29B89] to-accent dark:from-[#c4ad9d] dark:via-[#B29B89] dark:to-[#a08a78] rounded-[1.25rem] opacity-30 group-hover:opacity-60 group-hover:shadow-2xl transition-all duration-300" />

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
                                                        'linear-gradient(90deg, transparent, #B29B89, #a08a78, #c4ad9d, #B29B89, transparent)',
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
                                                        'linear-gradient(90deg, transparent, #c4ad9d, #B29B89, #a08a78, #c4ad9d, transparent)',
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

                {/* Category Filter */}
                {categories.length > 1 && (
                    <div className="flex justify-center mb-8">
                        <div className="flex gap-2 flex-wrap">
                            <button
                                onClick={() => setSelectedCategory('')}
                                className={`px-4 py-2 rounded-lg transition-colors ${
                                    selectedCategory === ''
                                        ? 'bg-[#B29B89] text-white'
                                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                }`}
                            >
                                All
                            </button>
                            {categories.map((cat) => (
                                <button
                                    key={cat.category}
                                    onClick={() => setSelectedCategory(cat.category)}
                                    className={`px-4 py-2 rounded-lg transition-colors capitalize ${
                                        selectedCategory === cat.category
                                            ? 'bg-[#B29B89] text-white'
                                            : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                    }`}
                                >
                                    {cat.category} ({cat.count})
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Dynamic Gallery Grid */}
                <div
                    className="gallery-grid grid gap-2 md:gap-3 py-12"
                    style={{
                        gridTemplateColumns: 'repeat(6, 1fr)',
                        gridAutoRows: 'minmax(120px, 1fr)',
                    }}
                >
                    {loading && (
                        <div className="col-span-full text-center py-12">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#B29B89] mx-auto mb-4"></div>
                            <p className="text-gray-500">Loading gallery...</p>
                        </div>
                    )}

                    {error && (
                        <div className="col-span-full text-center py-12">
                            <p className="text-red-500 mb-4">{error}</p>
                            <button
                                onClick={refresh}
                                className="px-4 py-2 bg-[#B29B89] text-white rounded-lg hover:bg-[#a08a78] transition-colors"
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {!loading && !error && images.length === 0 && (
                        <div className="col-span-full text-center py-12">
                            <p className="text-gray-500">No images in gallery yet.</p>
                        </div>
                    )}

                    {!loading &&
                        !error &&
                        images.map((image, index) => (
                            <motion.div
                                key={image.id}
                                className={`gallery-item-premium relative overflow-hidden rounded-xl cursor-pointer group ${getGridClasses(index)}`}
                                initial={{ opacity: 0, scale: 0.9 }}
                                whileInView={{ opacity: 1, scale: 1 }}
                                viewport={{ once: true, margin: '-50px' }}
                                transition={{ duration: 0.5, delay: index * 0.03 }}
                                onClick={() => setSelectedIndex(index)}
                                whileHover={{
                                    scale: 1.03,
                                    transition: { duration: 0.3, ease: 'easeOut' },
                                }}
                            >
                                {/* Animated gradient border - medical aesthetic colors */}
                                <div
                                    className="absolute -inset-[2px] rounded-xl opacity-0 group-hover:opacity-100 transition-all duration-500 z-10 pointer-events-none"
                                    style={{
                                        background:
                                            'linear-gradient(135deg, #B29B89 0%, #a08a78 20%, #c4ad9d 40%, #B29B89 50%, #7fb2a8 80%, #B29B89 100%)',
                                        backgroundSize: '300% 300%',
                                        animation: 'gradientShift 3s ease infinite',
                                    }}
                                />

                                {/* Inner container */}
                                <div className="relative rounded-xl overflow-hidden bg-background z-20 h-full">
                                    {/* Image - optimized for sharpness */}
                                    <img
                                        src={getImageUrl(image.url)}
                                        alt={image.alt_text || image.original_name}
                                        className="gallery-image w-full h-full object-cover transition-all duration-700 ease-out group-hover:scale-110"
                                        loading="lazy"
                                        decoding="async"
                                        style={{
                                            imageRendering: 'auto',
                                            WebkitBackfaceVisibility: 'hidden',
                                            backfaceVisibility: 'hidden',
                                            transform: 'translateZ(0)',
                                        }}
                                    />

                                    {/* Premium vignette overlay */}
                                    <div
                                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none"
                                        style={{
                                            background:
                                                'radial-gradient(ellipse at center, transparent 40%, rgba(178, 155, 137, 0.15) 100%)',
                                        }}
                                    />

                                    {/* Elegant shimmer sweep */}
                                    <div
                                        className="absolute inset-0 opacity-0 group-hover:opacity-100 pointer-events-none overflow-hidden"
                                        style={{
                                            background:
                                                'linear-gradient(105deg, transparent 40%, rgba(255, 255, 255, 0.25) 45%, rgba(255, 255, 255, 0.4) 50%, rgba(255, 255, 255, 0.25) 55%, transparent 60%)',
                                            transform: 'translateX(-100%)',
                                            animation: 'shimmerSweep 1.2s ease-in-out forwards',
                                        }}
                                    />

                                    {/* Soft inner glow frame */}
                                    <div
                                        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none"
                                        style={{
                                            boxShadow:
                                                'inset 0 0 30px rgba(178, 155, 137, 0.2), inset 0 0 60px rgba(127, 178, 168, 0.1)',
                                        }}
                                    />

                                    {/* Bottom subtle gradient for depth */}
                                    <div
                                        className="absolute bottom-0 left-0 right-0 h-1/3 opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(to top, rgba(178, 155, 137, 0.3) 0%, transparent 100%)',
                                        }}
                                    />
                                </div>

                                {/* External premium shadow */}
                                <div
                                    className="absolute inset-0 rounded-xl -z-10 opacity-0 group-hover:opacity-100 transition-all duration-500"
                                    style={{
                                        boxShadow:
                                            '0 20px 40px -10px rgba(178, 155, 137, 0.4), 0 10px 20px -5px rgba(127, 178, 168, 0.2)',
                                        transform: 'translateY(4px)',
                                    }}
                                />
                            </motion.div>
                        ))}
                </div>
            </div>

            {/* Lightbox Modal */}
            <GalleryModal
                images={images.map((img) => getImageUrl(img.url))}
                initialIndex={selectedIndex ?? 0}
                isOpen={selectedIndex !== null}
                onClose={() => setSelectedIndex(null)}
            />
        </section>
    );
});

Gallery.displayName = 'Gallery';

export default Gallery;
