import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, Clock, ClipboardList, Users, Layers, Info, AlertTriangle, Shield } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SmartImage from '@/components/images/SmartImage';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { SharedElement } from './motion/SharedElement';
import { type Staff, type ProcedureStep } from '../services/adminApi';
import { resolveMediaUrl } from '@/utils/mediaUrl';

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
                className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 md:p-8 bg-[rgba(18,9,16,0.58)] backdrop-blur-[20px]"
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
                    className="relative w-full max-w-6xl max-h-[96vh] overflow-hidden rounded-[2rem] sm:rounded-[2.65rem] border border-[rgba(206,163,120,0.22)] dark:border-[rgba(119,82,98,0.30)] backdrop-blur-[24px] bg-gradient-to-br from-[rgba(255,253,250,0.96)] via-[rgba(252,248,242,0.93)] to-[rgba(250,245,238,0.91)] dark:from-[rgba(28,15,22,0.97)] dark:via-[rgba(22,11,18,0.95)] dark:to-[rgba(16,8,14,0.93)] shadow-[0_40px_100px_rgba(14,7,12,0.22),0_12px_40px_rgba(46,25,43,0.10),inset_0_1px_0_rgba(255,255,255,0.90)] dark:shadow-[0_40px_100px_rgba(0,0,0,0.72),0_12px_40px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.07)]"
                >
                    {/* Ambient glow layer (DESIGN.md Layer 0) */}
                    <div
                        className="pointer-events-none absolute -inset-px rounded-[2rem] sm:rounded-[2.65rem] blur-3xl opacity-60"
                        style={{
                            background:
                                'radial-gradient(ellipse at 80% 10%, rgba(206,163,120,0.22) 0%, rgba(119,82,98,0.10) 45%, transparent 70%)',
                        }}
                        aria-hidden="true"
                    />
                    {/* Decorative radial overlays */}
                    <div
                        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(119,82,98,0.04),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(206,163,120,0.14),transparent_38%),radial-gradient(circle_at_25%_95%,rgba(174,145,157,0.08),transparent_52%)] dark:bg-[radial-gradient(circle_at_top_left,rgba(174,145,157,0.06),transparent_45%),radial-gradient(circle_at_85%_15%,rgba(206,163,120,0.12),transparent_35%),radial-gradient(circle_at_25%_95%,rgba(119,82,98,0.10),transparent_52%)]"
                        aria-hidden="true"
                    />
                    {/* Inner top highlight (DESIGN.md Layer 5) */}
                    <div
                        className="pointer-events-none absolute inset-[1px] rounded-[1.95rem] sm:rounded-[2.6rem] border border-[rgba(255,255,255,0.72)] dark:border-[rgba(255,255,255,0.07)]"
                        aria-hidden="true"
                    />

                    <button
                        ref={closeButtonRef}
                        onClick={onClose}
                        className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 p-2.5 rounded-full border border-[rgba(206,163,120,0.40)] dark:border-[rgba(119,82,98,0.45)] backdrop-blur-[12px] bg-[rgba(255,253,250,0.82)] dark:bg-[rgba(30,18,25,0.82)] text-[#5b3b4a] dark:text-[#e0c8d5] shadow-[0_4px_16px_rgba(46,25,43,0.14),inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.07)] transition-all duration-200 hover:scale-105 hover:bg-[rgba(255,253,250,0.95)] dark:hover:bg-[rgba(42,24,34,0.90)] hover:border-[rgba(206,163,120,0.65)] dark:hover:border-[rgba(174,145,157,0.55)] hover:shadow-[0_6px_20px_rgba(46,25,43,0.20)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#775262] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,253,250,0.80)] dark:focus-visible:ring-[#ae919d] dark:focus-visible:ring-offset-[rgba(28,15,22,0.80)]"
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
                            <div
                                className="mt-5 h-px w-32"
                                style={{
                                    background:
                                        'linear-gradient(90deg, rgba(119,82,98,0.80) 0%, rgba(174,145,157,0.60) 40%, rgba(206,163,120,0.40) 70%, transparent 100%)',
                                }}
                                aria-hidden="true"
                            />
                        </header>

                        <div className="mb-8 flex flex-wrap gap-3 text-sm text-black dark:text-[#e4cfb3]">
                            {selectedItem.duration && (
                                <motion.div
                                    whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                                    className="flex items-center gap-2 rounded-full border border-[rgba(206,163,120,0.32)] dark:border-[rgba(119,82,98,0.38)] backdrop-blur-[8px] bg-[rgba(255,253,250,0.80)] dark:bg-[rgba(30,18,25,0.80)] px-3.5 py-1.5 text-[rgba(46,25,43,0.72)] dark:text-[rgba(243,232,225,0.80)]"
                                >
                                    <Clock size={16} />
                                    <span>
                                        {selectedItem.duration} {t('procedureModal.minutes')}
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
                                    <SmartImage
                                        src={resolveMediaUrl(selectedItem.image || '')}
                                        fallbackSrc="/images/procedures/general.webp"
                                        alt={selectedItem.title}
                                        className="w-full h-full object-cover"
                                        fill
                                        sizes="(max-width: 768px) 100vw, 80vw"
                                        criticalVisual
                                    />
                                </SharedElement>
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                            <div className="lg:col-span-2 space-y-10 min-w-0">
                                <section className="rounded-[1.7rem] border border-[rgba(206,163,120,0.20)] dark:border-[rgba(119,82,98,0.28)] backdrop-blur-[8px] bg-gradient-to-br from-[rgba(255,253,250,0.75)] to-[rgba(252,248,242,0.70)] dark:from-[rgba(34,20,28,0.82)] dark:to-[rgba(26,14,22,0.78)] shadow-[0_2px_16px_rgba(46,25,43,0.04),inset_0_1px_0_rgba(255,255,255,0.55)] dark:shadow-[0_2px_16px_rgba(0,0,0,0.30),inset_0_1px_0_rgba(255,255,255,0.05)] px-5 py-6 sm:px-7 sm:py-8">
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
                                                    className="relative flex flex-col gap-5 overflow-hidden rounded-[1.5rem] border border-[rgba(206,163,120,0.18)] dark:border-[rgba(119,82,98,0.28)] backdrop-blur-[8px] bg-gradient-to-br from-[rgba(255,253,250,0.70)] to-[rgba(250,245,238,0.65)] dark:from-[rgba(34,20,28,0.80)] dark:to-[rgba(24,12,20,0.76)] shadow-[0_2px_12px_rgba(46,25,43,0.04),inset_0_1px_0_rgba(255,255,255,0.50)] dark:shadow-[0_2px_12px_rgba(0,0,0,0.28),inset_0_1px_0_rgba(255,255,255,0.04)] p-5 sm:p-6 md:flex-row sm:gap-6"
                                                >
                                                    <div className="absolute left-9 top-16 bottom-6 hidden w-px bg-gradient-to-b from-[#b88b56]/65 to-transparent md:block dark:from-[#b88b56]/55" />
                                                    {step.image_url && (
                                                        <div className="relative w-full md:w-[35%] aspect-[4/3] md:aspect-square flex-shrink-0 overflow-hidden rounded-2xl border border-[#ceb08a]/65 dark:border-[#8a653e]/60 shadow-[0_10px_28px_rgba(88,56,28,0.2)]">
                                                            <SmartImage
                                                                src={resolveMediaUrl(
                                                                    step.image_url || ''
                                                                )}
                                                                fallbackSrc="/images/procedures/general.webp"
                                                                alt={
                                                                    step.title ||
                                                                    t('procedureModal.stepFallback')
                                                                }
                                                                className="w-full h-full object-cover"
                                                                fill
                                                                sizes="(max-width: 768px) 100vw, 33vw"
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
                                            className={`rounded-[1.35rem] p-5 sm:p-6 border backdrop-blur-[8px] shadow-[0_4px_18px_rgba(46,25,43,0.05),inset_0_1px_0_rgba(255,255,255,0.50)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.30),inset_0_1px_0_rgba(255,255,255,0.04)] ${block.styles}`}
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
                                        <div className="rounded-[1.5rem] p-6 border border-[rgba(206,163,120,0.20)] dark:border-[rgba(119,82,98,0.28)] backdrop-blur-[8px] bg-gradient-to-br from-[rgba(255,253,250,0.75)] to-[rgba(252,248,242,0.70)] dark:from-[rgba(34,20,28,0.82)] dark:to-[rgba(26,14,22,0.78)] shadow-[0_4px_18px_rgba(46,25,43,0.05),inset_0_1px_0_rgba(255,255,255,0.55)] dark:shadow-[0_4px_18px_rgba(0,0,0,0.30),inset_0_1px_0_rgba(255,255,255,0.05)]">
                                            <div className="mb-4 flex items-center gap-2 text-black dark:text-[#ddb98e] font-semibold">
                                                <Users size={22} />
                                                <h3>{t('procedureModal.specialistsTitle')}</h3>
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
                                                {selectedItem.assignedStaff.map((staff) => (
                                                    <div
                                                        key={staff.id}
                                                        className="group flex items-center gap-3 rounded-xl border border-[rgba(206,163,120,0.25)] dark:border-[rgba(119,82,98,0.30)] backdrop-blur-[6px] bg-[rgba(255,253,250,0.65)] dark:bg-[rgba(30,18,25,0.65)] p-3 transition-all duration-200 hover:bg-[rgba(255,253,250,0.90)] dark:hover:bg-[rgba(42,24,34,0.80)] hover:border-[rgba(206,163,120,0.45)] dark:hover:border-[rgba(174,145,157,0.42)]"
                                                    >
                                                        <div className="relative w-12 h-12 overflow-hidden rounded-full border border-[#ceb08a]/75 dark:border-[#8e6841]/65">
                                                            <SmartImage
                                                                src={
                                                                    resolveMediaUrl(
                                                                        staff.image_url || ''
                                                                    ) ||
                                                                    '/images/logo/logo.webp'
                                                                }
                                                                fallbackSrc="/images/logo/logo.webp"
                                                                alt={staff.name}
                                                                className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all"
                                                                fill
                                                                sizes="48px"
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

                        <div className="mt-12 flex justify-end border-t border-[rgba(206,163,120,0.18)] dark:border-[rgba(119,82,98,0.20)] pt-7">
                            <motion.button
                                onClick={onClose}
                                whileHover={
                                    prefersReducedMotion ? undefined : { y: -1, scale: 1.01 }
                                }
                                whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                                className="w-full sm:w-auto rounded-full border border-[rgba(119,82,98,0.45)] dark:border-[rgba(174,145,157,0.40)] bg-gradient-to-r from-[#775262] to-[#5b3b4a] dark:from-[#977c89] dark:to-[#775262] px-8 py-3 text-sm font-semibold tracking-[0.06em] uppercase text-white shadow-[0_8px_24px_rgba(91,59,74,0.38)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.50)] transition-all duration-200 hover:from-[#866877] hover:to-[#775262] dark:hover:from-[#ae919d] dark:hover:to-[#977c89] hover:shadow-[0_12px_32px_rgba(91,59,74,0.50)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#775262] focus-visible:ring-offset-2 focus-visible:ring-offset-[rgba(255,253,250,0.85)] dark:focus-visible:ring-[#ae919d] dark:focus-visible:ring-offset-[rgba(28,15,22,0.85)]"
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
