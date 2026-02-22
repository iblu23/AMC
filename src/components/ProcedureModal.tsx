import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Clock, Banknote, ClipboardList, Users, Layers, Info } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useFocusTrap } from '../hooks/useFocusTrap';
import type { Staff, ProcedureStep } from '../services/adminApi';

export interface ProcedureItem {
    title: string;
    description: string;
    longDescription?: string;
    image?: string;
    price?: number;
    duration?: number;
    requirements?: string;
    subcategory?: string;
    assignedStaff?: Staff[];
    steps?: ProcedureStep[];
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
                data-bp="procedure-modal"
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
                        aria-label={t('buttons.close')}
                    >
                        <X size={24} aria-hidden="true" />
                    </button>

                    <div className="p-6 sm:p-10">
                        <div className="mb-2">
                            {selectedItem.subcategory && (
                                <span className="text-primary/60 text-sm font-medium uppercase tracking-widest mb-1 block">
                                    {selectedItem.subcategory}
                                </span>
                            )}
                            <h2
                                id="procedure-modal-title"
                                className="font-script text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white leading-tight pr-12"
                            >
                                {selectedItem.title}
                            </h2>
                        </div>

                        <div className="flex flex-wrap gap-4 mb-6 text-sm">
                            {selectedItem.duration && (
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-primary/10 text-muted-foreground rounded-full border border-primary/20 dark:bg-primary/20 dark:text-accent dark:border-primary/30">
                                    <Clock size={16} />
                                    <span>
                                        {selectedItem.duration} {t('procedureModal.minutes')}
                                    </span>
                                </div>
                            )}
                            {selectedItem.price !== undefined && selectedItem.price > 0 && (
                                <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-700 rounded-full border border-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800/30">
                                    <Banknote size={16} />
                                    <span>
                                        {selectedItem.price.toLocaleString('pl-PL')}{' '}
                                        {t('procedureModal.currency')}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="h-1 w-20 bg-primary/40 rounded-full mb-8" />

                        {selectedItem.image && (
                            <div className="mb-10 rounded-3xl overflow-hidden border border-primary/10 aspect-video md:aspect-[21/9]">
                                <img
                                    src={selectedItem.image}
                                    alt={selectedItem.title}
                                    className="w-full h-full object-cover"
                                    width={1200}
                                    height={500}
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                            <div className="lg:col-span-2 space-y-10">
                                <section>
                                    <div className="flex items-center gap-2 mb-4 text-primary font-semibold text-lg">
                                        <Info size={22} />
                                        <h3>{t('procedureModal.aboutTitle')}</h3>
                                    </div>
                                    <div className="prose prose-lg prose-slate dark:prose-invert max-w-none">
                                        <p className="text-lg text-primary font-normal mb-4 leading-relaxed">
                                            {selectedItem.description}
                                        </p>

                                        {selectedItem.longDescription && (
                                            <div className="space-y-4 text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line text-base sm:text-lg">
                                                {selectedItem.longDescription}
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {selectedItem.steps && selectedItem.steps.length > 0 && (
                                    <section>
                                        <div className="flex items-center gap-2 mb-6 text-primary font-semibold text-lg">
                                            <Layers size={22} />
                                            <h3>{t('procedureModal.stepsTitle')}</h3>
                                        </div>
                                        <div className="space-y-6">
                                            {selectedItem.steps.map((step, idx) => (
                                                <div
                                                    key={step.id || idx}
                                                    className="bg-slate-50 dark:bg-white/5 rounded-3xl p-6 border border-slate-100 dark:border-white/10 flex flex-col md:flex-row gap-6"
                                                >
                                                    {step.image_url && (
                                                        <div className="w-full md:w-1/3 aspect-square rounded-2xl overflow-hidden border border-primary/10 flex-shrink-0">
                                                            <img
                                                                src={step.image_url}
                                                                alt={
                                                                    step.title ||
                                                                    t('procedureModal.stepFallback')
                                                                }
                                                                className="w-full h-full object-cover"
                                                                width={400}
                                                                height={400}
                                                                loading="lazy"
                                                                decoding="async"
                                                            />
                                                        </div>
                                                    )}
                                                    <div className="flex-1">
                                                        <div className="flex items-start gap-4 mb-2">
                                                            <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm shrink-0">
                                                                {idx + 1}
                                                            </div>
                                                            <h4 className="text-xl font-semibold text-slate-900 dark:text-white pt-0.5">
                                                                {step.title}
                                                            </h4>
                                                        </div>
                                                        <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed pl-12">
                                                            {step.instructions}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                )}
                            </div>

                            {/* Sidebar Info */}
                            <div className="space-y-8">
                                {selectedItem.requirements && (
                                    <div className="bg-primary/5 dark:bg-primary/10 rounded-2xl p-6 border border-primary/10">
                                        <div className="flex items-center gap-2 mb-4 text-primary font-semibold">
                                            <ClipboardList size={22} />
                                            <h3>{t('procedureModal.requirementsTitle')}</h3>
                                        </div>
                                        <p className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-line">
                                            {selectedItem.requirements}
                                        </p>
                                    </div>
                                )}

                                {selectedItem.assignedStaff &&
                                    selectedItem.assignedStaff.length > 0 && (
                                        <div className="rounded-2xl p-6 border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/5">
                                            <div className="flex items-center gap-2 mb-4 text-primary font-semibold">
                                                <Users size={22} />
                                                <h3>{t('procedureModal.specialistsTitle')}</h3>
                                            </div>
                                            <div className="space-y-4">
                                                {selectedItem.assignedStaff.map((staff) => (
                                                    <div
                                                        key={staff.id}
                                                        className="flex items-center gap-3 group"
                                                    >
                                                        <div className="w-12 h-12 rounded-full overflow-hidden border border-primary/20">
                                                            <img
                                                                src={
                                                                    staff.image_url ||
                                                                    '/images/staff/default.png'
                                                                }
                                                                alt={staff.name}
                                                                className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all"
                                                                width={48}
                                                                height={48}
                                                                loading="lazy"
                                                                decoding="async"
                                                            />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                                {staff.name}
                                                            </p>
                                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                                {staff.title}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                            </div>
                        </div>

                        <div className="mt-12 pt-8 border-t border-slate-100 dark:border-white/10 flex justify-end">
                            <button
                                onClick={onClose}
                                className="px-8 py-3 bg-primary/80 text-white rounded-full font-normal hover:bg-primary transition-all shadow-lg hover:shadow-primary/20"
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
