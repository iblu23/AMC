import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface NewsModalProps {
    selectedItem: {
        key: string;
        date: string;
        image: string;
    } | null;
    onClose: () => void;
}

export const NewsModal = ({ selectedItem, onClose }: NewsModalProps) => {
    const { t } = useTranslation();

    if (!selectedItem) return null;

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
                <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-background rounded-[2.5rem] shadow-2xl"
                >
                    <button
                        onClick={onClose}
                        className="absolute top-6 right-6 z-10 p-2 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/20 text-primary transition-colors"
                    >
                        <X size={24} />
                    </button>

                    <div className="flex flex-col">
                        <div className="relative h-64 sm:h-80 md:h-96 rounded-t-[2.5rem] overflow-hidden">
                            <img
                                src={selectedItem.image}
                                alt={t(`news.items.${selectedItem.key}.title`)}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-background/20 to-transparent" />
                        </div>
                        <div className="p-6 sm:p-8 md:p-10">
                            <div className="flex items-center gap-2 text-xs font-normal text-primary uppercase tracking-widest mb-6">
                                <Calendar size={14} />
                                {selectedItem.date}
                            </div>
                            <h2 className="text-3xl font-black mb-6 leading-tight">
                                {t(`news.items.${selectedItem.key}.title`)}
                            </h2>
                            <div className="prose prose-slate dark:prose-invert max-w-none">
                                <p className="text-lg text-[#5a4565] leading-relaxed">
                                    {t(`news.items.${selectedItem.key}.excerpt`)}
                                </p>
                                <div className="mt-8 pt-8 border-t border-primary/10">
                                    <p className="text-slate-600 dark:text-slate-400">
                                        {t(`news.items.${selectedItem.key}.excerpt`)}
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={onClose}
                                className="mt-10 w-full md:w-auto px-8 py-4 bg-primary text-white rounded-full font-normal text-sm hover:scale-105 transition-transform shadow-lg shadow-primary/20"
                            >
                                {t('buttons.close') || 'Close'}
                            </button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>
    );
};
