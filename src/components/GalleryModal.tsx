import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';

interface GalleryModalProps {
    images: string[];
    initialIndex: number;
    isOpen: boolean;
    onClose: () => void;
}

export const GalleryModal = ({ images, initialIndex, isOpen, onClose }: GalleryModalProps) => {
    const [currentIndex, setCurrentIndex] = useState(initialIndex);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        if (isOpen) {
            setCurrentIndex(initialIndex);
        }
    }, [isOpen, initialIndex]);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') showPrev();
            if (e.key === 'ArrowRight') showNext();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex, onClose]);

    const showNext = () => {
        setCurrentIndex((prev) => (prev + 1) % images.length);
    };

    const showPrev = () => {
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    };

    if (!isOpen || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
            >
                {/* Close Button */}
                <button
                    onClick={onClose}
                    className="absolute top-6 right-6 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                    <X size={32} />
                </button>

                {/* Navigation Buttons */}
                <button
                    onClick={(e) => { e.stopPropagation(); showPrev(); }}
                    className="absolute left-4 md:left-8 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors backdrop-blur-md hidden sm:block"
                >
                    <ChevronLeft size={40} />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); showNext(); }}
                    className="absolute right-4 md:right-8 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors backdrop-blur-md hidden sm:block"
                >
                    <ChevronRight size={40} />
                </button>

                {/* Main Image */}
                <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
                    <motion.img
                        key={currentIndex}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        src={images[currentIndex]}
                        alt={`Gallery Image ${currentIndex + 1}`}
                        className="max-w-full max-h-[90vh] object-contain shadow-2xl rounded-lg pointer-events-auto select-none"
                    />
                </div>

                {/* Mobile Navigation Helpers (Touch areas) */}
                <div className="absolute inset-y-0 left-0 w-1/4 z-10 sm:hidden" onClick={showPrev} />
                <div className="absolute inset-y-0 right-0 w-1/4 z-10 sm:hidden" onClick={showNext} />

                {/* Counter */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 font-medium tracking-widest bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm">
                    {currentIndex + 1} / {images.length}
                </div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};
