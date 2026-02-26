import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
    X,
    Clock,
    Banknote,
    ClipboardList,
    Users,
    Layers,
    Info,
    AlertTriangle,
    Shield,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Image from 'next/image';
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
    preparations?: string;
    contraindications?: string;
    adverseEvents?: string;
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

    const detailsBlocks = [
        {
            key: 'requirements',
            title: t('procedureModal.requirementsTitle', { defaultValue: 'Requirements' }),
            icon: ClipboardList,
            content: selectedItem.requirements,
            styles: 'bg-primary/5 dark:bg-primary/10 border-primary/15',
        },
        {
            key: 'preparations',
            title: t('procedureModal.preparationsTitle', {
                defaultValue: 'PREPARATIONS FOR THE PROCEDURE',
            }),
            icon: ClipboardList,
            content: selectedItem.preparations,
            styles: 'bg-slate-50 dark:bg-white/5 border-slate-200/70 dark:border-white/10',
        },
        {
            key: 'contraindications',
            title: t('procedureModal.contraindicationsTitle', {
                defaultValue: 'CONTRAINDICATIONS FOR THE PROCEDURE',
            }),
            icon: Shield,
            content: selectedItem.contraindications,
            styles:
                'bg-amber-50/70 dark:bg-amber-900/20 border-amber-200/70 dark:border-amber-800/50',
        },
        {
            key: 'adverse-events',
            title: t('procedureModal.adverseEventsTitle', {
                defaultValue: 'ADVERSE EVENTS',
            }),
            icon: AlertTriangle,
            content: selectedItem.adverseEvents,
            styles: 'bg-rose-50/70 dark:bg-rose-900/20 border-rose-200/70 dark:border-rose-800/50',
        },
    ].filter((block) => block.content && block.content.trim().length > 0);

    return createPortal(
        <AnimatePresence>
            <div
                data-bp="procedure-modal"
                className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm"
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
                    transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full max-w-6xl max-h-[96vh] overflow-y-auto bg-white/95 dark:bg-[#201526]/95 rounded-[2rem] sm:rounded-[2.5rem] border border-primary/20 flex flex-col shadow-2xl"
                >
                    <button
                        ref={closeButtonRef}
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-20 p-2.5 rounded-full bg-white/80 dark:bg-black/30 backdrop-blur border border-primary/15 hover:bg-primary/20 text-primary transition-colors"
                        aria-label={t('buttons.close')}
                    >
                        <X size={24} aria-hidden="true" />
                    </button>

                    <div className="p-5 sm:p-10">
                        <div className="mb-3">
                            {selectedItem.subcategory && (
                                <span className="text-primary/70 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] mb-1.5 block">
                                    {selectedItem.subcategory}
                                </span>
                            )}
                            <h2
                                id="procedure-modal-title"
                                className="font-script text-2xl sm:text-3xl lg:text-4xl font-semibold text-slate-900 dark:text-white leading-tight pr-12"
                            >
                                {selectedItem.title}
                            </h2>
                        </div>

                        <div className="flex flex-wrap gap-3 mb-6 text-sm">
                            {selectedItem.duration && (
                                <div className="flex items-center gap-1.5 px-3.5 py-1.5 bg-primary/10 text-muted-foreground rounded-full border border-primary/20 dark:bg-primary/20 dark:text-accent dark:border-primary/30">
                                    <Clock size={16} />
                                    <span>
                                        {selectedItem.duration} {t('procedureModal.minutes')}
                                    </span>
                                </div>
                            )}
                            {selectedItem.price !== undefined && selectedItem.price > 0 && (
                                <div className="flex items-center gap-1.5 px-3.5 py-1.5 bg-green-50 text-green-700 rounded-full border border-green-100 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800/30">
                                    <Banknote size={16} />
                                    <span>
                                        {selectedItem.price.toLocaleString('pl-PL')}{' '}
                                        {t('procedureModal.currency')}
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="h-1 w-20 bg-primary/40 rounded-full mb-7" />

                        {selectedItem.image && (
                            <div className="mb-10 rounded-3xl overflow-hidden border border-primary/10 aspect-[16/10] md:aspect-[21/9] relative shadow-[0_20px_50px_rgba(0,0,0,0.14)]">
                                <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-black/25 via-transparent to-transparent" />
                                <Image
                                    src={selectedItem.image}
                                    alt={selectedItem.title}
                                    className="w-full h-full object-cover"
                                    fill
                                    sizes="100vw"
                                    unoptimized
                                />
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                            <div className="lg:col-span-2 space-y-10 min-w-0">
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
                                        <div className="space-y-5">
                                            {selectedItem.steps.map((step, idx) => (
                                                <motion.div
                                                    key={step.id || idx}
                                                    initial={{ opacity: 0, y: 16 }}
                                                    whileInView={{ opacity: 1, y: 0 }}
                                                    viewport={{ once: true, amount: 0.15 }}
                                                    transition={{
                                                        duration: 0.35,
                                                        delay: Math.min(idx * 0.05, 0.3),
                                                    }}
                                                    className="relative bg-slate-50/70 dark:bg-white/5 rounded-3xl p-5 sm:p-6 border border-slate-100 dark:border-white/10 flex flex-col md:flex-row gap-5 sm:gap-6 overflow-hidden"
                                                >
                                                    <div className="absolute left-9 top-16 bottom-6 w-px bg-gradient-to-b from-primary/40 to-transparent hidden md:block" />
                                                    {step.image_url && (
                                                        <div className="w-full md:w-[35%] aspect-[4/3] md:aspect-square rounded-2xl overflow-hidden border border-primary/10 flex-shrink-0 relative">
                                                            <Image
                                                                src={step.image_url}
                                                                alt={
                                                                    step.title ||
                                                                    t('procedureModal.stepFallback')
                                                                }
                                                                className="w-full h-full object-cover"
                                                                fill
                                                                sizes="(max-width: 768px) 100vw, 33vw"
                                                                unoptimized
                                                            />
                                                        </div>
                                                    )}
                                                    <div className="flex-1">
                                                        <div className="flex items-start gap-4 mb-2.5">
                                                            <div className="w-9 h-9 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm shrink-0 ring-2 ring-primary/10">
                                                                {idx + 1}
                                                            </div>
                                                            <h4 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white pt-1">
                                                                {step.title}
                                                            </h4>
                                                        </div>
                                                        <p className="text-slate-600 dark:text-slate-300 text-sm sm:text-base leading-relaxed pl-12">
                                                            {step.instructions}
                                                        </p>
                                                    </div>
                                                </motion.div>
                                            ))}
                                        </div>
                                    </section>
                                )}
                            </div>

                            <div className="space-y-8">
                                {detailsBlocks.map((block) => {
                                    const Icon = block.icon;
                                    return (
                                        <div
                                            key={block.key}
                                            className={`rounded-2xl p-5 sm:p-6 border ${block.styles}`}
                                        >
                                            <div className="flex items-center gap-2 mb-3 text-primary font-semibold">
                                                <Icon size={20} />
                                                <h3 className="text-sm sm:text-base uppercase tracking-wide">
                                                    {block.title}
                                                </h3>
                                            </div>
                                            <p className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed whitespace-pre-line">
                                                {block.content}
                                            </p>
                                        </div>
                                    );
                                })}

                                {selectedItem.assignedStaff &&
                                    selectedItem.assignedStaff.length > 0 && (
                                        <div className="rounded-2xl p-6 border border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/5">
                                            <div className="flex items-center gap-2 mb-4 text-primary font-semibold">
                                                <Users size={22} />
                                                <h3>{t('procedureModal.specialistsTitle')}</h3>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                                                {selectedItem.assignedStaff.map((staff) => (
                                                    <div
                                                        key={staff.id}
                                                        className="flex items-center gap-3 group rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/70 dark:bg-black/15 p-3"
                                                    >
                                                        <div className="w-12 h-12 rounded-full overflow-hidden border border-primary/20 relative">
                                                            <Image
                                                                src={
                                                                    staff.image_url ||
                                                                    '/images/staff/default.png'
                                                                }
                                                                alt={staff.name}
                                                                className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all"
                                                                fill
                                                                sizes="48px"
                                                                unoptimized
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
                                className="w-full sm:w-auto px-8 py-3 bg-primary/80 text-white rounded-full font-medium hover:bg-primary transition-all shadow-lg hover:shadow-primary/20"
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
