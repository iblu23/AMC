import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SmartImage from '@/components/images/SmartImage';

interface RotatingImagesProps {
    images: string[];
    alt: string;
    interval?: number;
    className?: string;
    fallbackSrc?: string;
}

export const RotatingImages = ({
    images,
    alt,
    interval = 3000,
    className = '',
    fallbackSrc = '/images/logo/logo.webp',
}: RotatingImagesProps) => {
    const MotionImage = motion(SmartImage);
    const [currentIndex, setCurrentIndex] = useState(0);

    useEffect(() => {
        if (images.length <= 1) return;

        const timer = setInterval(() => {
            setCurrentIndex((prevIndex) => (prevIndex + 1) % images.length);
        }, interval);

        return () => clearInterval(timer);
    }, [images.length, interval]);

    if (images.length === 0) return null;
    if (images.length === 1) {
        return (
            <div className="relative w-full h-full">
                <SmartImage
                    src={images[0]}
                    fallbackSrc={fallbackSrc}
                    alt={alt}
                    className={`${className || 'object-cover'}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                />
            </div>
        );
    }

    return (
        <div className="relative w-full h-full">
            <AnimatePresence>
                <MotionImage
                    key={currentIndex}
                    src={images[currentIndex]}
                    fallbackSrc={fallbackSrc}
                    alt={`${alt} - Image ${currentIndex + 1}`}
                    className={`w-full h-full ${className || 'object-contain'}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.5 }}
                    style={{ position: 'absolute', top: 0, left: 0 }}
                />
            </AnimatePresence>

            {/* Navigation dots */}
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-2 z-10">
                {images.map((_, index) => (
                    <button
                        key={index}
                        onClick={() => setCurrentIndex(index)}
                        className={`w-2 h-2 rounded-full transition-all duration-300 ${
                            index === currentIndex
                                ? 'bg-white w-8'
                                : 'bg-white/50 hover:bg-white/75'
                        }`}
                        aria-label={`Go to image ${index + 1}`}
                    />
                ))}
            </div>
        </div>
    );
};
