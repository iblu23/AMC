import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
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
import { SharedElement } from './motion/SharedElement';
import type { Staff, ProcedureStep } from '../services/adminApi';

export interface ProcedureItem {
    slug?: string;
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
    const prefersReducedMotion = useReducedMotion();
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
            styles: 'border-[#d6c0a0]/55 bg-gradient-to-br from-[#fff7ea]/85 via-[#fff1de]/70 to-[#f9ebd7]/70 dark:border-[#b59468]/30 dark:bg-gradient-to-br dark:from-[#2a1f1d]/85 dark:via-[#322421]/75 dark:to-[#251b19]/85',
        },
        {
            key: 'preparations',
            title: t('procedureModal.preparationsTitle', {
                defaultValue: 'PREPARATIONS FOR THE PROCEDURE',
            }),
            icon: ClipboardList,
            content: selectedItem.preparations,
            styles: 'border-[#d9c7ad]/55 bg-gradient-to-br from-[#fffaf1]/90 via-[#fff3e3]/75 to-[#f8eddc]/75 dark:border-[#ab8b66]/25 dark:bg-gradient-to-br dark:from-[#281f1d]/85 dark:via-[#322624]/70 dark:to-[#241a18]/85',
        },
        {
            key: 'contraindications',
            title: t('procedureModal.contraindicationsTitle', {
                defaultValue: 'CONTRAINDICATIONS FOR THE PROCEDURE',
            }),
            icon: Shield,
            content: selectedItem.contraindications,
            styles: 'border-[#d8b68f]/60 bg-gradient-to-br from-[#fff3de]/90 via-[#fce9cb]/75 to-[#f8e0bc]/75 dark:border-[#9e7443]/35 dark:bg-gradient-to-br dark:from-[#302117]/85 dark:via-[#3a291d]/80 dark:to-[#271c15]/85',
        },
        {
            key: 'adverse-events',
            title: t('procedureModal.adverseEventsTitle', {
                defaultValue: 'ADVERSE EVENTS',
            }),
            icon: AlertTriangle,
            content: selectedItem.adverseEvents,
            styles: 'border-[#dfb4a4]/60 bg-gradient-to-br from-[#fff0e9]/90 via-[#fde5db]/75 to-[#f7d6c9]/75 dark:border-[#955d49]/35 dark:bg-gradient-to-br dark:from-[#321e19]/85 dark:via-[#3a2420]/80 dark:to-[#271814]/85',
        },
    ].filter((block) => block.content && block.content.trim().length > 0);

    const springTransition = prefersReducedMotion
        ? { duration: 0.01 }
        : { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const };
    const procedureLayoutKey =
        selectedItem.slug || selectedItem.title.toLowerCase().replace(/\s+/g, '-');

    return createPortal(
        <AnimatePresence>
            <div
                data-bp="procedure-modal"
                className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-8 bg-[rgba(32,22,17,0.62)] backdrop-blur-[6px]"
                onClick={onClose}
                role="dialog"
                aria-modal="true"
                aria-labelledby="procedure-modal-title"
                aria-describedby="procedure-modal-description"
            >
                <motion.div
                    ref={modalRef}
                    initial={
                        prefersReducedMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: 16 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 12 }
                    }
                    onClick={(e) => e.stopPropagation()}
                    transition={springTransition}
                    className="relative w-full max-w-6xl max-h-[96vh] overflow-hidden rounded-[2rem] sm:rounded-[2.65rem] border border-[#e2e2e2] dark:border-[#956f47]/45 bg-white dark:bg-[#1b1412] shadow-[0_30px_80px_rgba(15,23,42,0.18)] dark:shadow-[0_36px_86px_rgba(0,0,0,0.65)]"
                >
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(0,0,0,0.03),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(212,163,115,0.18),transparent_38%),radial-gradient(circle_at_30%_100%,rgba(209,180,140,0.1),transparent_52%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(255,240,220,0.05),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(196,145,91,0.14),transparent_35%),radial-gradient(circle_at_30%_100%,rgba(150,96,58,0.1),transparent_52%)]" />
                    <div className="pointer-events-none absolute inset-[1px] rounded-[2rem] sm:rounded-[2.6rem] border border-white/60 dark:border-white/10" />

                    <button
                        ref={closeButtonRef}
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 p-2.5 rounded-full border border-[#ccb08a]/65 dark:border-[#8d6844]/65 bg-white/75 dark:bg-[#2b211d]/80 text-[#5b3e29] dark:text-[#edd9be] shadow-[0_8px_24px_rgba(120,83,43,0.22)] transition-all duration-300 hover:scale-105 hover:bg-white/95 hover:shadow-[0_10px_30px_rgba(120,83,43,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9f7340] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8efe1] dark:focus-visible:ring-[#c89a61] dark:focus-visible:ring-offset-[#241b17]"
                        aria-label={t('buttons.close')}
                    >
                        <X size={24} aria-hidden="true" />
                    </button>

                    <div className="relative z-10 max-h-[96vh] overflow-y-auto p-5 sm:p-8 md:p-10 lg:p-12">
                        <header className="mb-8 sm:mb-10">
                            {selectedItem.subcategory && (
                                <span className="mb-2 block text-[0.65rem] sm:text-xs font-semibold uppercase tracking-[0.26em] text-[#8b6948] dark:text-[#d1b182]">
                                    {selectedItem.subcategory}
                                </span>
                            )}
                            <SharedElement layoutId={`procedure-title-${procedureLayoutKey}`}>
                                <h2
                                    id="procedure-modal-title"
                                    className="pr-12 font-serif text-[1.7rem] sm:text-[2.1rem] lg:text-[2.45rem] font-semibold leading-[1.18] tracking-tight text-black dark:text-[#f3e5d1]"
                                >
                                    {selectedItem.title}
                                </h2>
                            </SharedElement>
                            <div className="mt-5 h-px w-28 bg-gradient-to-r from-[#a97a45]/90 via-[#cfab78]/70 to-transparent dark:from-[#d6a46a]/80 dark:via-[#ba8851]/60 dark:to-transparent" />
                        </header>

                        <div className="mb-8 flex flex-wrap gap-3 text-sm text-black dark:text-[#e4cfb3]">
                            {selectedItem.duration && (
                                <motion.div
                                    whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                                    className="flex items-center gap-2 rounded-full border border-[#d1d1d1] bg-white px-3.5 py-1.5"
                                >
                                    <Clock size={16} />
                                    <span>
                                        {selectedItem.duration} {t('procedureModal.minutes')}
                                    </span>
                                </motion.div>
                            )}
                            {selectedItem.price !== undefined && selectedItem.price > 0 && (
                                <motion.div
                                    whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                                    className="flex items-center gap-2 rounded-full border border-[#e0e0e0] bg-white px-3.5 py-1.5 text-black dark:border-[#986536] dark:bg-gradient-to-r dark:from-[#3b2a1d] dark:to-[#2e2218] dark:text-[#efd5ae]"
                                >
                                    <Banknote size={16} />
                                    <span>
                                        {selectedItem.price.toLocaleString('pl-PL')}{' '}
                                        {t('procedureModal.currency')}
                                    </span>
                                </motion.div>
                            )}
                        </div>

                        {selectedItem.image && (
                            <div className="relative mb-10 overflow-hidden rounded-[1.65rem] border border-[#d0b084]/55 dark:border-[#8f6942]/55 aspect-[16/10] md:aspect-[21/9] shadow-[0_18px_46px_rgba(79,48,20,0.24)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.5)]">
                                <div className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-[#22160e]/45 via-transparent to-white/10 dark:from-black/45 dark:via-transparent dark:to-white/5" />
                                <SharedElement
                                    layoutId={`procedure-image-${procedureLayoutKey}`}
                                    className="w-full h-full"
                                >
                                    <Image
                                        src={selectedItem.image}
                                        alt={selectedItem.title}
                                        className="w-full h-full object-cover"
                                        fill
                                        sizes="100vw"
                                        unoptimized
                                    />
                                </SharedElement>
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                            <div className="lg:col-span-2 space-y-10 min-w-0">
                                <section className="rounded-[1.7rem] border border-[#e5e5e5] dark:border-[#89633d]/45 bg-white dark:bg-[#2d221d] px-5 py-6 sm:px-7 sm:py-8">
                                    <div className="mb-4 flex items-center gap-2 text-black dark:text-[#dcbe95] font-semibold text-lg">
                                        <Info size={22} />
                                        <h3>{t('procedureModal.aboutTitle')}</h3>
                                    </div>
                                    <div className="max-w-none space-y-4 text-black dark:text-[#e0c8aa]">
                                        <p className="text-base sm:text-lg font-normal leading-relaxed">
                                            {selectedItem.description}
                                        </p>

                                        {selectedItem.longDescription && (
                                            <div className="whitespace-pre-line text-sm sm:text-base leading-relaxed">
                                                {selectedItem.longDescription}
                                            </div>
                                        )}
                                    </div>
                                </section>

                                {selectedItem.steps && selectedItem.steps.length > 0 && (
                                    <section>
                                        <div className="mb-6 flex items-center gap-2 text-[#6a4a30] dark:text-[#dcbe95] font-semibold text-lg">
                                            <Layers size={22} />
                                            <h3>{t('procedureModal.stepsTitle')}</h3>
                                        </div>
                                        <div className="space-y-5 text-black dark:text-[#ddc6a9]">
                                            {selectedItem.steps.map((step, idx) => (
                                                <motion.div
                                                    key={step.id || idx}
                                                    initial={
                                                        prefersReducedMotion
                                                            ? { opacity: 1 }
                                                            : { opacity: 0, y: 14 }
                                                    }
                                                    whileInView={{ opacity: 1, y: 0 }}
                                                    viewport={{ once: true, amount: 0.15 }}
                                                    transition={{
                                                        duration: prefersReducedMotion
                                                            ? 0.01
                                                            : 0.35,
                                                        delay: Math.min(idx * 0.05, 0.3),
                                                    }}
                                                    whileHover={
                                                        prefersReducedMotion
                                                            ? undefined
                                                            : { y: -2, scale: 1.002 }
                                                    }
                                                    className="relative flex flex-col gap-5 overflow-hidden rounded-[1.5rem] border border-[#e5e5e5] dark:border-[#89633e]/50 bg-white dark:from-[#30231d]/85 dark:via-[#2d211c]/70 dark:to-[#231915]/85 p-5 sm:p-6 md:flex-row sm:gap-6"
                                                >
                                                    <div className="absolute left-9 top-16 bottom-6 hidden w-px bg-gradient-to-b from-[#b88b56]/65 to-transparent md:block dark:from-[#b88b56]/55" />
                                                    {step.image_url && (
                                                        <div className="relative w-full md:w-[35%] aspect-[4/3] md:aspect-square flex-shrink-0 overflow-hidden rounded-2xl border border-[#ceb08a]/65 dark:border-[#8a653e]/60 shadow-[0_10px_28px_rgba(88,56,28,0.2)]">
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
                                                            <div className="w-9 h-9 shrink-0 rounded-full bg-gradient-to-br from-[#c89a61] to-[#9f7340] text-white flex items-center justify-center font-bold text-sm ring-2 ring-[#d6b186]/35 dark:ring-[#a98053]/35">
                                                                {idx + 1}
                                                            </div>
                                                            <h4 className="pt-1 font-serif text-lg sm:text-xl font-semibold tracking-tight text-black dark:text-[#f1dcc1]">
                                                                {step.title}
                                                            </h4>
                                                        </div>
                                                        <p className="pl-12 text-sm sm:text-base leading-relaxed">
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
                                            className={`rounded-[1.35rem] p-5 sm:p-6 border bg-white shadow-[0_12px_26px_rgba(15,23,42,0.08)] dark:shadow-[0_10px_24px_rgba(0,0,0,0.35)] ${block.styles}`}
                                        >
                                            <div className="mb-3 flex items-center gap-2 text-black dark:text-[#ddb98e] font-semibold">
                                                <Icon size={20} />
                                                <h3 className="text-[0.73rem] sm:text-[0.8rem] uppercase tracking-[0.14em]">
                                                    {block.title}
                                                </h3>
                                            </div>
                                            <p className="text-sm leading-relaxed whitespace-pre-line text-black dark:text-[#e4cfb4]">
                                                {block.content}
                                            </p>
                                        </div>
                                    );
                                })}

                                {selectedItem.assignedStaff &&
                                    selectedItem.assignedStaff.length > 0 && (
                                        <div className="rounded-[1.5rem] p-6 border border-[#e5e5e5] dark:border-[#876039]/45 bg-white dark:from-[#30231d]/80 dark:via-[#2a1f1a]/70 dark:to-[#221915]/80 shadow-[0_12px_28px_rgba(15,23,42,0.08)] dark:shadow-[0_12px_26px_rgba(0,0,0,0.35)]">
                                            <div className="mb-4 flex items-center gap-2 text-black dark:text-[#ddb98e] font-semibold">
                                                <Users size={22} />
                                                <h3>{t('procedureModal.specialistsTitle')}</h3>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                                                {selectedItem.assignedStaff.map((staff) => (
                                                    <div
                                                        key={staff.id}
                                                        className="group flex items-center gap-3 rounded-xl border border-[#ddc8aa]/65 dark:border-[#7f5a35]/50 bg-white/65 dark:bg-[#2c211c]/75 p-3 transition-colors duration-300 hover:bg-white/90 dark:hover:bg-[#332621]"
                                                    >
                                                        <div className="relative w-12 h-12 overflow-hidden rounded-full border border-[#ceb08a]/75 dark:border-[#8e6841]/65">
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
                                                            <p className="text-sm font-semibold text-black dark:text-[#f2dfc6]">
                                                                {staff.name}
                                                            </p>
                                                            <p className="text-xs text-neutral-700 dark:text-[#c9ad8d]">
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

                        <div className="mt-12 flex justify-end border-t border-[#d9c5a5]/60 dark:border-[#745431]/45 pt-7">
                            <motion.button
                                onClick={onClose}
                                whileHover={
                                    prefersReducedMotion ? undefined : { y: -1, scale: 1.01 }
                                }
                                whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                                className="w-full sm:w-auto rounded-full border border-[#b8844f] dark:border-[#c2945c] bg-gradient-to-r from-[#b4814d] via-[#c19360] to-[#9c6f41] px-8 py-3 text-sm font-semibold tracking-[0.02em] text-[#fff7ea] shadow-[0_14px_28px_rgba(125,83,38,0.35)] transition-all duration-300 hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9f7340] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8efe2] dark:focus-visible:ring-[#c89a61] dark:focus-visible:ring-offset-[#241a17]"
                            >
                                {t('buttons.close')}
                            </motion.button>
                        </div>
                    </div>
                </motion.div>
            </div>
        </AnimatePresence>,
        document.body
    );
};
