import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface ProcedureModalProps {
    selectedItem: {
        title: string;
        description: string;
        longDescription?: string;
        image?: string;
    } | null;
    onClose: () => void;
}

export const ProcedureModal = ({ selectedItem, onClose }: ProcedureModalProps) => {
    const { t } = useTranslation();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        const handleEsc = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleEsc);
        return () => window.removeEventListener('keydown', handleEsc);
    }, [onClose]);

    if (!selectedItem || !mounted) return null;

    return createPortal(
        <AnimatePresence>
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-5xl md:min-h-[60vh] max-h-[95vh] overflow-y-auto bg-background rounded-[2.5rem] shadow-2xl border border-white/20 dark:border-slate-700 flex flex-col"
                >
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-primary transition-colors"
                    >
                        <X size={24} />
                    </button>

                    <div className="p-6 sm:p-10">
                        <h2 className="text-2xl sm:text-3xl font-black mb-4 text-slate-900 dark:text-white leading-tight pr-12">
                            {selectedItem.title}
                        </h2>

                        <div className="h-1 w-20 bg-primary rounded-full mb-6" />

                        {selectedItem.image && (
                            <div className="mb-6 rounded-3xl overflow-hidden shadow-lg border border-white/10 aspect-video md:aspect-[21/9]">
                                <img
                                    src={selectedItem.image}
                                    alt={selectedItem.title}
                                    className="w-full h-full object-cover"
                                />
                            </div>
                        )}

                        <div className="prose prose-lg prose-slate dark:prose-invert max-w-none">
                            <p className="text-lg text-primary font-medium mb-4 leading-relaxed">
                                {selectedItem.description}
                            </p>

                            {selectedItem.longDescription ? (
                                <div className="space-y-4 text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line text-base sm:text-lg">
                                    {selectedItem.longDescription}
                                </div>
                            ) : (
                                <p className="text-slate-500 italic">
                                    {t('proceduresDetailed.noDetailsAvailable') || 'Szczegółowy opis wkrótce...'}
                                </p>
                            )}
                        </div>

                        <div className="mt-8 flex justify-end">
                            <button
                                onClick={onClose}
                                className="px-8 py-3 bg-primary text-white rounded-full font-bold hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20"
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
