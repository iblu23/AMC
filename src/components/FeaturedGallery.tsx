import { useState, useCallback, useEffect, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { usePerformanceMode } from '../hooks/useReducedMotion';
import { OptimizedImage } from './OptimizedImage';

const MotionOptimizedImage = motion(OptimizedImage);

const FeaturedGallery = () => {
    const { isMobile, prefersReducedMotion } = usePerformanceMode();

    const featuredImages = useMemo(() => {
        return [
            '/Gallery/0fb9952b69426281e7a98.jpg',
            '/Gallery/1920b85cf806417bdec25.jpg',
            '/Gallery/1cefb993c068d640bfd95.jpg',
            '/Gallery/206ff2747f59873cfdf66.jpg',
            '/Gallery/2f88139868a6557fb4e19.jpg',
            '/Gallery/49e973b87f94376dd3326.jpg',
            '/Gallery/5fc29fb995c82c6a8bfe2.jpg',
            '/Gallery/68e8f744c2234fe33b914.jpg',
            '/Gallery/6d5dff9765f1543116c39.jpg',
            '/Gallery/81785a16a576aea1883f4.jpg',
            '/Gallery/ce577e5a96d1b4e36b5e2.jpg',
            '/Gallery/ea806a71c525dc8c04e65.jpg',
            '/Gallery/f443aa5400739abe91e85.jpg',
            '/Gallery/fdf8f31f452adfaaa27e3.jpg',
            '/Gallery/fe97df897999faefa0950.jpg',
        ];
    }, []);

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
                    <MotionOptimizedImage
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
