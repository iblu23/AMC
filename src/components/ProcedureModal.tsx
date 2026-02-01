import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFocusTrap } from '../hooks/useFocusTrap';

export interface ProcedureItem {
    title: string;
    description: string;
    longDescription?: string;
    image?: string;
}

interface ProcedureModalProps {
    selectedItem: ProcedureItem | null;
    onClose: () => void;
}

export const ProcedureModal = ({ selectedItem, onClose }: ProcedureModalProps) => {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);
    const modalRef = useRef<HTMLDivElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const previousFocusRef = useRef<Element | null>(null);

    useFocusTrap(modalRef, !!selectedItem);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (selectedItem) {
            previousFocusRef.current = document.activeElement;
            document.body.style.overflow = 'hidden';
            setTimeout(() => closeButtonRef.current?.focus(), 100);
        }

        return () => {
            if (selectedItem) {
                document.body.style.overflow = '';
                (previousFocusRef.current as HTMLElement)?.focus();
            }
        };
    }, [selectedItem]);

    const handleEscapeKey = useCallback(
        (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        },
        [onClose]
    );

    useEffect(() => {
        if (selectedItem) {
            window.addEventListener('keydown', handleEscapeKey);
            return () => window.removeEventListener('keydown', handleEscapeKey);
        }
        return undefined;
    }, [selectedItem, handleEscapeKey]);

    if (!selectedItem || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            <div
                className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
                aria-labelledby="procedure-modal-title"
            >
                <motion.div
                    ref={modalRef}
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    onClick={(e) => e.stopPropagation()}
                    className="relative w-full max-w-5xl md:min-h-[60vh] max-h-[95vh] overflow-y-auto bg-white dark:bg-[#201526] rounded-[2.5rem] border border-primary/20 flex flex-col"
                >
                    <button
                        ref={closeButtonRef}
                        onClick={onClose}
                        className="absolute top-6 right-6 z-10 p-2 rounded-full bg-slate-100 dark:bg-white/10 hover:bg-primary/20 text-primary transition-colors border border-primary/10"
                        aria-label="Close modal"
                    >
                        <X size={24} aria-hidden="true" />
                    </button>

                    <div className="p-6 sm:p-10">
                        <h2
                            id="procedure-modal-title"
                            className="font-script text-2xl sm:text-3xl font-semibold mb-4 text-slate-900 dark:text-white leading-tight pr-12 subpixel-antialiased tracking-wide"
                        >
                            {selectedItem.title}
                        </h2>

                        <div className="h-1 w-20 bg-primary/40 rounded-full mb-6" />

                        {selectedItem.image && (
                            <div className="mb-6 rounded-3xl overflow-hidden border border-primary/10 aspect-video md:aspect-[21/9]">
                                <img
                                    src={selectedItem.image}
                                    alt={selectedItem.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        )}

                        <div className="prose prose-lg prose-slate dark:prose-invert max-w-none">
                            <p className="text-lg text-primary font-normal mb-4 leading-relaxed subpixel-antialiased">
                                {selectedItem.description}
                            </p>

                            {selectedItem.longDescription ? (
                                <div className="space-y-4 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line text-base sm:text-lg subpixel-antialiased">
                                    {selectedItem.longDescription}
                                </div>
                            ) : (
                                <p className="text-slate-500 italic">
                                    {t('proceduresDetailed.noDetailsAvailable') ||
                                        'Szczegółowy opis wkrótce...'}
                                </p>
                            )}
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button
                                onClick={onClose}
                                className="px-8 py-3 bg-primary/80 text-white rounded-full font-normal hover:bg-primary transition-all border border-primary/10"
                            >
                                {t('buttons.close')}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>,
        document.body
    );
};
