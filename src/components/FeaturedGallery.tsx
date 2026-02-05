import { useState, useCallback, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { useGallery } from '../hooks/useGallery';
import { getImageUrl } from '../services/galleryApi';

const FeaturedGallery = () => {
    const { isMobile, prefersReducedMotion } = usePerformanceMode();
    const { images, loading } = useGallery();

    const featuredImages = useMemo(() => {
        return images.map((img) => getImageUrl(img.url));
    }, [images]);

    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [direction, setDirection] = useState(0);

    const paginate = useCallback(
        (newDirection: number) => {
            setDirection(newDirection);
            setCurrentImageIndex((prev) => {
                let next = prev + newDirection;
                if (next < 0) next = featuredImages.length - 1;
                if (next >= featuredImages.length) next = 0;
                return next;
            });
        },
        [featuredImages.length]
    );

    const slideVariants = {
        enter: {
            x: '100%',
            opacity: 0,
        },
        center: {
            x: 0,
            opacity: 1,
        },
        exit: {
            x: '-100%',
            opacity: 0,
        },
    };

    useEffect(() => {
        if (featuredImages.length <= 1 || isMobile || prefersReducedMotion) {
            return;
        }

        const interval = window.setInterval(() => {
            paginate(1);
        }, 6000);

        return () => window.clearInterval(interval);
    }, [featuredImages.length, isMobile, prefersReducedMotion, paginate]);

    const currentFeatureImage: string =
        featuredImages.length > 0
            ? String(featuredImages[currentImageIndex % featuredImages.length])
            : '';

    if (loading) {
        return (
            <div className="relative overflow-hidden rounded-[2.5rem] shadow-2xl min-h-[400px] flex items-center justify-center bg-gray-100">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
        );
    }

    if (featuredImages.length === 0) {
        return null;
    }

    return (
        <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative overflow-hidden rounded-[2.5rem] shadow-2xl min-h-[400px] group"
        >
            <AnimatePresence initial={false} custom={direction} mode="popLayout">
                {currentFeatureImage && (
                    <motion.img
                        key={currentImageIndex}
                        src={currentFeatureImage}
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{
                            x: { type: 'spring', stiffness: 300, damping: 30 },
                            opacity: { duration: 0.2 },
                        }}
                        alt={`AMC gallery slide ${currentImageIndex + 1}`}
                        className="w-full h-full object-cover object-top absolute inset-0"
                        loading="eager"
                    />
                )}
            </AnimatePresence>

            <div className="absolute inset-x-0 bottom-8 flex justify-center gap-4 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <button
                    onClick={() => paginate(-1)}
                    className="p-3 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors"
                    aria-label="Previous slide"
                >
                    <ChevronLeft size={24} />
                </button>
                <button
                    onClick={() => paginate(1)}
                    className="p-3 rounded-full bg-white/20 backdrop-blur-md border border-white/30 text-white hover:bg-white/40 transition-colors"
                    aria-label="Next slide"
                >
                    <ChevronRight size={24} />
                </button>
            </div>

            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
        </motion.div>
    );
};

export default FeaturedGallery;
