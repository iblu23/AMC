import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, PanInfo } from 'framer-motion';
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
    const [direction, setDirection] = useState(0);
    const modalRef = useRef<HTMLDivElement>(null);
    const previousFocusRef = useRef<Element | null>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        setMounted(true);
        if (isOpen) {
            setCurrentIndex(initialIndex);
            // Store the currently focused element
            previousFocusRef.current = document.activeElement;
            // Focus the modal
            setTimeout(() => closeButtonRef.current?.focus(), 100);
            // Prevent body scroll
            document.body.style.overflow = 'hidden';
        }

        return () => {
            if (isOpen) {
                document.body.style.overflow = '';
                // Restore focus to the previously focused element
                (previousFocusRef.current as HTMLElement)?.focus();
            }
        };
    }, [isOpen, initialIndex]);

    const showNext = useCallback(() => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % images.length);
    }, [images.length]);

    const showPrev = useCallback(() => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
    }, [images.length]);

    const handleDragEnd = useCallback(
        (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
            const swipeThreshold = 50;
            if (info.offset.x > swipeThreshold) {
                showPrev();
            } else if (info.offset.x < -swipeThreshold) {
                showNext();
            }
        },
        [showNext, showPrev]
    );

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!isOpen) return;
            if (e.key === 'Escape') onClose();
            if (e.key === 'ArrowLeft') showPrev();
            if (e.key === 'ArrowRight') showNext();

            // Focus trap
            if (e.key === 'Tab') {
                const focusableElements = modalRef.current?.querySelectorAll(
                    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
                );
                if (!focusableElements || focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (e.shiftKey && document.activeElement === firstElement) {
                    e.preventDefault();
                    (lastElement as HTMLElement).focus();
                } else if (!e.shiftKey && document.activeElement === lastElement) {
                    e.preventDefault();
                    (firstElement as HTMLElement).focus();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, currentIndex, onClose, showNext, showPrev]);

    if (!isOpen || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            <motion.div
                ref={modalRef}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[10000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
                role="dialog"
                aria-modal="true"
                aria-label="Image gallery viewer"
            >
                {/* Close Button */}
                <button
                    ref={closeButtonRef}
                    onClick={onClose}
                    className="absolute top-6 right-6 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
                    aria-label="Close gallery"
                >
                    <X size={32} />
                </button>

                {/* Navigation Buttons */}
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        showPrev();
                    }}
                    className="absolute left-4 md:left-8 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors backdrop-blur-md hidden sm:block"
                >
                    <ChevronLeft size={40} />
                </button>
                <button
                    onClick={(e) => {
                        e.stopPropagation();
                        showNext();
                    }}
                    className="absolute right-4 md:right-8 z-20 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors backdrop-blur-md hidden sm:block"
                >
                    <ChevronRight size={40} />
                </button>

                {/* Main Image */}
                <div className="relative w-full h-full flex items-center justify-center pointer-events-none">
                    <motion.img
                        key={currentIndex}
                        custom={direction}
                        initial={{
                            opacity: 0,
                            x: direction > 0 ? 300 : -300,
                        }}
                        animate={{
                            opacity: 1,
                            x: 0,
                        }}
                        exit={{
                            opacity: 0,
                            x: direction > 0 ? -300 : 300,
                        }}
                        transition={{
                            type: 'spring',
                            stiffness: 300,
                            damping: 30,
                            opacity: { duration: 0.2 },
                        }}
                        drag="x"
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.2}
                        onDragEnd={handleDragEnd}
                        src={images[currentIndex]}
                        alt={`Gallery Image ${currentIndex + 1}`}
                        className="max-w-full max-h-[90vh] object-contain shadow-2xl rounded-lg pointer-events-auto select-none cursor-grab active:cursor-grabbing"
                        loading="eager"
                        decoding="async"
                    />
                </div>

                {/* Mobile Navigation Helpers (Touch areas) */}
                <div
                    className="absolute inset-y-0 left-0 w-1/4 z-10 sm:hidden active:bg-white/5"
                    onClick={showPrev}
                    aria-label="Previous image"
                />
                <div
                    className="absolute inset-y-0 right-0 w-1/4 z-10 sm:hidden active:bg-white/5"
                    onClick={showNext}
                    aria-label="Next image"
                />

                {/* Counter */}
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 text-white/80 font-medium tracking-widest bg-black/40 px-4 py-2 rounded-full backdrop-blur-sm">
                    {currentIndex + 1} / {images.length}
                </div>
            </motion.div>
        </AnimatePresence>,
        document.body
    );
};
