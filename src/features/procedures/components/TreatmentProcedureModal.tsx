'use client';

import {
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    useSyncExternalStore,
    startTransition,
    type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useMessages } from 'next-intl';
import { ChevronDown, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import { FocusTrap } from '@/design-system';
import { cn } from '@/design-system/utils/cn';
import plMessages from '@/i18n/locales/pl.json';
import enMessages from '@/i18n/locales/en.json';
import SmartImage from '@/components/images/SmartImage';
import ProcedureFaqAccordion from '@/components/faq/ProcedureFaqAccordion';
import {
    normalizeProcedureFaqLocale,
    normalizeProcedureFaqSlug,
    type ProcedureFaqItem,
} from '@/features/procedures/faqModule';
import {
    GLASS_SECTION_BODY,
    GLASS_SECTION_BODY_SAFETY,
} from './glassProcedureSectionSurfaces';
import ProcedureNameGlassWrapper from './ProcedureNameGlassWrapper';
import TreatmentStructuredSectionsPanel from './TreatmentStructuredSectionsPanel';
import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';
import { PROCEDURE_PUBLIC_DESCRIPTION_DOM_ID } from '@/lib/procedureAnchors';

type SupportedLocale = 'pl' | 'en' | 'de';

type MessagesMap = Record<string, unknown>;

type LocalizedText = string | Partial<Record<SupportedLocale, string>>;

const procedureAndCategoryNameFontFamily =
    "var(--font-josefin-sans), 'Josefin Sans', 'Proxima Nova', var(--font-body), sans-serif";

export interface TreatmentMedia {
    id: string;
    type: 'image' | 'video' | 'document';
    url: string;
    thumbnailUrl?: string;
    alt?: LocalizedText;
    caption?: LocalizedText;
}

export interface TreatmentDoctor {
    id: string;
    name: LocalizedText;
    title?: LocalizedText;
    specialization?: LocalizedText;
    imageUrl?: string;
}

export interface TreatmentFaqItem {
    question: LocalizedText;
    answer: LocalizedText;
}

export interface Treatment {
    id: string;
    name: LocalizedText;
    summary: LocalizedText;
    indications: LocalizedText[];
    dosage?: LocalizedText;
    administrationRoute?: LocalizedText;
    duration?: LocalizedText;
    contraindications?: LocalizedText[];
    sideEffects?: LocalizedText[];
    notes?: LocalizedText;
    /** Editorial blocks from procedures manager (`structured_sections`, incl. custom). */
    structuredSections?: TreatmentStructuredSection[];
    faqs?: TreatmentFaqItem[];
    media?: TreatmentMedia[];
    doctors?: TreatmentDoctor[];
}

export interface ModalState {
    isOpen: boolean;
    selectedTreatmentId: string | null;
    triggerId: string;
    content: {
        id: string;
        name: string;
        summary: string;
        indications: string[];
        dosage: string;
        administrationRoute: string;
        duration: string;
        contraindications: string[];
        sideEffects: string[];
        notes: string;
        faqs: Array<{
            question: string;
            answer: string;
        }>;
        doctors: Array<{
            id: string;
            name: string;
            title: string;
            specialization: string;
            imageUrl?: string;
        }>;
        media: Array<{
            id: string;
            type: 'image' | 'video' | 'document';
            url: string;
            thumbnailUrl?: string;
            alt: string;
            caption: string;
        }>;
        structuredSections: TreatmentStructuredSection[];
    };
}

export interface TreatmentProcedureModalProps {
    treatment: Treatment;
    /** Canonical procedure URL path for FAQ accordion (e.g. `/pl/zabiegi/liposuction`). */
    faqPagePath?: string;
    triggerElement?: ReactNode;
    open?: boolean;
    onClose?: () => void;
    onStateChange?: (state: ModalState) => void;
    lazyLoadHeavyContent?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
    /** True while full procedure data is being fetched after optimistic open. */
    loading?: boolean;
    /** Mobile/tablet swipe navigation — navigate to the previous procedure in the list. */
    onNavigatePrev?: () => void;
    /** Mobile/tablet swipe navigation — navigate to the next procedure in the list. */
    onNavigateNext?: () => void;
    hasPrev?: boolean;
    hasNext?: boolean;
}

type ModalContent = ModalState['content'];

export interface ProcedureModalContentVisibility {
    showHeaderSummary: boolean;
    showOverviewSummary: boolean;
    showLegacyIndicationsColumn: boolean;
    showOverviewSection: boolean;
    showStructuredSections: boolean;
    showLegacySafetySection: boolean;
    showLegacyNotesArticle: boolean;
    showAssignedDoctors: boolean;
    showAdditionalDetailsSection: boolean;
    showLoadingSkeleton: boolean;
}

export function getProcedureModalContentVisibility(
    content: ModalContent | null,
    loading: boolean,
    heavyContentVisible: boolean
): ProcedureModalContentVisibility {
    const hasStructuredSections = Boolean(content?.structuredSections.length);
    const showLoadingSkeleton = Boolean(loading);
    const allowLegacyFallback = Boolean(content && !hasStructuredSections && !showLoadingSkeleton);
    const hasSummary = Boolean(content?.summary.trim());
    const hasIndications = Boolean(content?.indications.length);
    const hasSideEffects = Boolean(content?.sideEffects.length);
    const hasNotes = Boolean(content?.notes.trim());
    const showOverviewSummary = allowLegacyFallback && hasSummary;
    const showLegacyIndicationsColumn = allowLegacyFallback && hasIndications;
    const showLegacyNotesArticle = allowLegacyFallback && hasNotes;

    return {
        showHeaderSummary: showOverviewSummary,
        showOverviewSummary,
        showLegacyIndicationsColumn,
        showOverviewSection: showOverviewSummary || showLegacyIndicationsColumn,
        showStructuredSections: hasStructuredSections,
        showLegacySafetySection: allowLegacyFallback && hasSideEffects,
        showLegacyNotesArticle,
        showAssignedDoctors: Boolean(heavyContentVisible && content?.doctors.length),
        showAdditionalDetailsSection: showLegacyNotesArticle,
        showLoadingSkeleton,
    };
}

function resolveMessage(messages: MessagesMap, key: string): string | undefined {
    const value = key.split('.').reduce<unknown>((acc, part) => {
        if (!acc || typeof acc !== 'object') {
            return undefined;
        }
        return (acc as Record<string, unknown>)[part];
    }, messages);

    return typeof value === 'string' ? value : undefined;
}

function resolveLocalizedText(value: LocalizedText | undefined, locale: SupportedLocale): string {
    if (!value) {
        return '';
    }
    if (typeof value === 'string') {
        return value;
    }

    const orderedLocales: SupportedLocale[] = [locale, 'pl', 'en'];
    for (const lang of orderedLocales) {
        const candidate = value[lang];
        if (candidate && candidate.trim().length > 0) {
            return candidate;
        }
    }

    return '';
}

function mapModalFaqsToProcedureFaqItems(
    faqs: Array<{ question: string; answer: string }>
): ProcedureFaqItem[] {
    return faqs.map((faq) => ({
        question: faq.question,
        answer: faq.answer,
        keywords: [],
        intent: 'informational',
        difficultyScore: 0,
        internalLinks: [],
        urlSlug: normalizeProcedureFaqSlug(faq.question),
    }));
}

function resolveLocalizedList(
    values: LocalizedText[] | undefined,
    locale: SupportedLocale
): string[] {
    if (!values || values.length === 0) {
        return [];
    }

    return values
        .map((value) => resolveLocalizedText(value, locale))
        .filter((item) => item.trim().length > 0);
}

export function mapTreatmentToModalState(
    treatment: Treatment,
    locale: SupportedLocale,
    triggerId: string
): ModalState {
    return {
        isOpen: false,
        selectedTreatmentId: treatment.id,
        triggerId,
        content: {
            id: treatment.id,
            name: resolveLocalizedText(treatment.name, locale),
            summary: resolveLocalizedText(treatment.summary, locale),
            indications: resolveLocalizedList(treatment.indications, locale),
            dosage: resolveLocalizedText(treatment.dosage, locale),
            administrationRoute: resolveLocalizedText(treatment.administrationRoute, locale),
            duration: resolveLocalizedText(treatment.duration, locale),
            contraindications: resolveLocalizedList(treatment.contraindications, locale),
            sideEffects: resolveLocalizedList(treatment.sideEffects, locale),
            notes: resolveLocalizedText(treatment.notes, locale),
            faqs: (treatment.faqs ?? [])
                .map((faq) => ({
                    question: resolveLocalizedText(faq.question, locale),
                    answer: resolveLocalizedText(faq.answer, locale),
                }))
                .filter((faq) => faq.question.trim().length > 0 && faq.answer.trim().length > 0),
            doctors: (treatment.doctors ?? []).map((doctor) => ({
                id: doctor.id,
                name: resolveLocalizedText(doctor.name, locale),
                title: resolveLocalizedText(doctor.title, locale),
                specialization: resolveLocalizedText(doctor.specialization, locale),
                imageUrl: doctor.imageUrl,
            })),
            media: (treatment.media ?? []).map((item) => ({
                id: item.id,
                type: item.type,
                url: item.url,
                thumbnailUrl: item.thumbnailUrl,
                alt: resolveLocalizedText(item.alt, locale),
                caption: resolveLocalizedText(item.caption, locale),
            })),
            structuredSections: treatment.structuredSections ?? [],
        },
    };
}

function SectionDivider() {
    return (
        <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-500/35 to-transparent" />
    );
}

function GlassSectionTitle({
    label,
    fontFamily: ff,
    level = 'h4',
    variant = 'default',
}: {
    label: string;
    fontFamily: string;
    level?: 'h3' | 'h4';
    variant?: 'default' | 'alternate';
}) {
    const Tag = level as 'h3' | 'h4';
    const isAlternate = variant === 'alternate';
    return (
        <div className="mb-3 flex items-center gap-2.5">
            <Tag
                className={cn(
                    'inline-flex shrink-0 items-center rounded-full border-2 px-3 py-1.5 text-[0.75rem] font-bold uppercase tracking-[0.12em] text-[#5b3b4a] shadow-[0_2px_10px_rgba(46,25,43,0.10),0_1px_3px_rgba(119,82,98,0.08),inset_0_1px_0_rgba(255,255,255,0.90)] backdrop-blur-[10px] sm:px-3.5 sm:py-2 sm:text-[0.8125rem] sm:tracking-[0.13em] md:px-4 md:py-2.5 md:text-[0.875rem] md:tracking-[0.14em] md:shadow-[0_3px_14px_rgba(46,25,43,0.12),0_2px_4px_rgba(119,82,98,0.10),inset_0_1px_0_rgba(255,255,255,0.92)]',
                    isAlternate
                        ? 'border-[rgba(119,82,98,0.52)] bg-gradient-to-r from-[rgba(119,82,98,0.12)] via-[rgba(174,145,157,0.10)] to-[rgba(206,163,120,0.08)]'
                        : 'border-[rgba(206,163,120,0.52)] bg-gradient-to-r from-[rgba(206,163,120,0.18)] via-[rgba(255,253,250,0.95)] to-[rgba(252,248,242,0.90)]'
                )}
                style={{ fontFamily: ff }}
            >
                {label}
            </Tag>
            <div
                className="h-px flex-1 rounded-full"
                style={{
                    background: isAlternate
                        ? 'linear-gradient(90deg,rgba(119,82,98,0.45) 0%,rgba(206,163,120,0.35) 50%,transparent 100%)'
                        : 'linear-gradient(90deg,rgba(206,163,120,0.50) 0%,rgba(174,145,157,0.22) 55%,transparent 100%)',
                }}
                aria-hidden="true"
            />
        </div>
    );
}

function GlassSectionDescription({
    children,
    className,
    variant = 'default',
}: {
    children: ReactNode;
    className?: string;
    variant?: 'default' | 'safety';
}) {
    return (
        <div
            className={cn(
                variant === 'safety' ? GLASS_SECTION_BODY_SAFETY : GLASS_SECTION_BODY,
                className
            )}
        >
            {children}
        </div>
    );
}


function TreatmentProcedureModalLoadingSkeleton() {
    return (
        <div
            className="space-y-6 py-2 sm:space-y-8"
            aria-busy="true"
            aria-label="Loading procedure details"
        >
            <section aria-hidden="true" className="space-y-4">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                        <div className="mb-3 h-8 w-36 rounded-full border border-white/50 bg-white/80 animate-pulse" />
                        <div className="space-y-2 rounded-[1.5rem] border border-white/45 bg-white/60 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-sm">
                            <div className="h-4 w-5/6 rounded-full bg-white/75 animate-pulse" />
                            <div className="h-4 w-full rounded-full bg-white/70 animate-pulse" />
                            <div className="h-4 w-4/5 rounded-full bg-white/65 animate-pulse" />
                            <div className="h-4 w-3/5 rounded-full bg-white/60 animate-pulse" />
                        </div>
                    </article>
                    <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                        <div className="mb-3 h-8 w-40 rounded-full border border-white/50 bg-white/80 animate-pulse" />
                        <div className="space-y-3 rounded-[1.5rem] border border-white/45 bg-white/60 px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-sm">
                            <div className="h-4 w-11/12 rounded-full bg-white/75 animate-pulse" />
                            <div className="h-4 w-4/5 rounded-full bg-white/68 animate-pulse" />
                            <div className="h-4 w-3/4 rounded-full bg-white/62 animate-pulse" />
                            <div className="h-4 w-5/6 rounded-full bg-white/58 animate-pulse" />
                            <div className="h-4 w-2/3 rounded-full bg-white/54 animate-pulse" />
                        </div>
                    </article>
                </div>
            </section>

            <section aria-hidden="true" className="space-y-4">
                <div className="h-8 w-44 rounded-full border border-white/50 bg-white/80 animate-pulse" />
                <div className="space-y-4">
                    <div className="rounded-[1.75rem] border border-white/45 bg-white/68 p-5 shadow-[0_18px_36px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="mb-4 h-5 w-2/5 rounded-full bg-white/76 animate-pulse" />
                        <div className="space-y-3">
                            <div className="h-4 w-full rounded-full bg-white/70 animate-pulse" />
                            <div className="h-4 w-5/6 rounded-full bg-white/64 animate-pulse" />
                            <div className="h-32 w-full rounded-[1.25rem] bg-white/58 animate-pulse" />
                        </div>
                    </div>
                    <div className="rounded-[1.75rem] border border-white/45 bg-white/68 p-5 shadow-[0_18px_36px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="mb-4 h-5 w-1/3 rounded-full bg-white/74 animate-pulse" />
                        <div className="space-y-3">
                            <div className="h-4 w-full rounded-full bg-white/68 animate-pulse" />
                            <div className="h-4 w-4/5 rounded-full bg-white/62 animate-pulse" />
                            <div className="h-24 w-full rounded-[1.25rem] bg-white/56 animate-pulse" />
                        </div>
                    </div>
                    <div className="rounded-[1.75rem] border border-white/45 bg-white/68 p-5 shadow-[0_18px_36px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="mb-4 h-5 w-2/5 rounded-full bg-white/72 animate-pulse" />
                        <div className="space-y-3">
                            <div className="h-4 w-5/6 rounded-full bg-white/66 animate-pulse" />
                            <div className="h-4 w-3/4 rounded-full bg-white/60 animate-pulse" />
                            <div className="h-20 w-full rounded-[1.25rem] bg-white/54 animate-pulse" />
                        </div>
                    </div>
                </div>
            </section>

            <section aria-hidden="true" className="space-y-4">
                <div className="h-8 w-36 rounded-full border border-white/50 bg-white/80 animate-pulse" />
                <div className="space-y-3">
                    <div className="rounded-[1.5rem] border border-white/45 bg-white/68 px-5 py-4 shadow-[0_14px_30px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="h-5 w-11/12 rounded-full bg-white/74 animate-pulse" />
                    </div>
                    <div className="rounded-[1.5rem] border border-white/45 bg-white/68 px-5 py-4 shadow-[0_14px_30px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="h-5 w-4/5 rounded-full bg-white/68 animate-pulse" />
                    </div>
                    <div className="rounded-[1.5rem] border border-white/45 bg-white/68 px-5 py-4 shadow-[0_14px_30px_rgba(15,23,42,0.12)] backdrop-blur-md">
                        <div className="h-5 w-5/6 rounded-full bg-white/62 animate-pulse" />
                    </div>
                </div>
            </section>
        </div>
    );
}

const LOCALE_FLAGS: Record<SupportedLocale, string> = {
    pl: '🇵🇱',
    en: '🇬🇧',
    de: '🇩🇪',
};

export function TreatmentProcedureModal({
    treatment,
    faqPagePath,
    triggerElement,
    open,
    onClose,
    onStateChange,
    lazyLoadHeavyContent = false,
    onOpenChange,
    className = '',
    loading = false,
    onNavigatePrev,
    onNavigateNext,
    hasPrev = false,
    hasNext = false,
}: TreatmentProcedureModalProps) {
    const locale = useLocale() as SupportedLocale;
    const currentMessages = useMessages() as MessagesMap;
    // useSyncExternalStore: returns false on server (SSR/hydration) and true synchronously
    // on the client — eliminates the useEffect+setState render-cycle that delayed portal creation.
    const mounted = useSyncExternalStore(
        (_cb) => () => {},
        () => true,
        () => false
    );
    const [internalOpen, setInternalOpen] = useState(false);
    const [heavyContentVisible, setHeavyContentVisible] = useState(!lazyLoadHeavyContent);
    const [selectedLocale, setSelectedLocale] = useState<SupportedLocale>(locale);
    const [summaryExpanded, setSummaryExpanded] = useState(true);

    const generatedId = useId();
    const triggerId = `treatment-modal-trigger-${generatedId}`;
    const dialogId = `treatment-modal-dialog-${generatedId}`;
    const titleId = `treatment-modal-title-${generatedId}`;
    /** Matches homepage featured “read more” deep link `#procedure-description`. */
    const procedureSummaryAnchorId = PROCEDURE_PUBLIC_DESCRIPTION_DOM_ID;

    const triggerRef = useRef<HTMLButtonElement>(null);
    const returnFocusRef = useRef<HTMLElement>(null);
    const dialogRef = useRef<HTMLDivElement>(null);

    const isControlled = typeof open === 'boolean';
    const isOpen = isControlled ? Boolean(open) : internalOpen;

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        const body = document.body;
        const html = document.documentElement;
        const scrollY = window.scrollY;
        const previousBodyOverflow = body.style.overflow;
        const previousBodyTouchAction = body.style.touchAction;
        const previousHtmlOverflow = html.style.overflow;

        // Only use position:fixed on iOS touch devices (prevents bounce-scroll bleed-through).
        // On desktop Chrome/Firefox/Safari, overflow:hidden is sufficient and — critically —
        // does NOT reset window.scrollY to 0 as Chrome does with position:fixed.
        // Chrome resetting scrollY to 0 triggers scroll-dependent parent components to
        // re-fetch/re-select different data, which propagates wrong treatment props into the modal.
        const isIOSTouch =
            typeof navigator !== 'undefined' &&
            (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
                (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

        let previousBodyPosition = '';
        let previousBodyTop = '';
        let previousBodyWidth = '';

        returnFocusRef.current = document.activeElement as HTMLElement;
        body.style.overflow = 'hidden';
        body.style.touchAction = 'none';
        html.style.overflow = 'hidden';

        if (isIOSTouch) {
            previousBodyPosition = body.style.position;
            previousBodyTop = body.style.top;
            previousBodyWidth = body.style.width;
            body.style.position = 'fixed';
            body.style.top = `-${scrollY}px`;
            body.style.width = '100%';
        }

        return () => {
            body.style.overflow = previousBodyOverflow;
            body.style.touchAction = previousBodyTouchAction;
            html.style.overflow = previousHtmlOverflow;
            if (isIOSTouch) {
                body.style.position = previousBodyPosition;
                body.style.top = previousBodyTop;
                body.style.width = previousBodyWidth;
                window.scrollTo(0, scrollY);
            }
        };
    }, [isOpen]);

    useEffect(() => {
        if (!isOpen || !lazyLoadHeavyContent) return;
        // Single RAF: ensures the first frame (modal shell + skeleton) is committed to screen.
        // startTransition wraps the heavy-content reveal so React treats it as a low-priority
        // update — the browser can paint the skeleton frame first, then spread the heavier
        // section renders without blocking user interaction.
        const raf = requestAnimationFrame(() => {
            startTransition(() => setHeavyContentVisible(true));
        });
        return () => {
            cancelAnimationFrame(raf);
            setHeavyContentVisible(false);
        };
    }, [isOpen, lazyLoadHeavyContent]);

    // Swipe-to-navigate: horizontal swipe on touch devices below lg breakpoint (1024 px).
    // Vertical scroll inside the modal is unaffected — navigation only fires when the
    // gesture is clearly horizontal (|deltaX| ≥ 60 px AND |deltaX| > |deltaY| × 1.5).
    useEffect(() => {
        if (!isOpen || (!onNavigatePrev && !onNavigateNext)) return;
        if (typeof window === 'undefined') return;
        if (!window.matchMedia('(max-width: 1023px)').matches) return;

        const el = dialogRef.current;
        if (!el) return;

        let startX = 0;
        let startY = 0;

        const onTouchStart = (e: TouchEvent) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
        };

        const onTouchEnd = (e: TouchEvent) => {
            const deltaX = e.changedTouches[0].clientX - startX;
            const deltaY = e.changedTouches[0].clientY - startY;
            const absX = Math.abs(deltaX);
            const absY = Math.abs(deltaY);
            if (absX < 60 || absX < absY * 1.5) return;
            if (deltaX > 0 && hasPrev && onNavigatePrev) {
                onNavigatePrev();
            } else if (deltaX < 0 && hasNext && onNavigateNext) {
                onNavigateNext();
            }
        };

        el.addEventListener('touchstart', onTouchStart, { passive: true });
        el.addEventListener('touchend', onTouchEnd, { passive: true });
        return () => {
            el.removeEventListener('touchstart', onTouchStart);
            el.removeEventListener('touchend', onTouchEnd);
        };
    }, [isOpen, hasPrev, hasNext, onNavigatePrev, onNavigateNext]);

    // Reset locale selection and summary expansion when modal opens.
    useEffect(() => {
        if (isOpen) {
            setSelectedLocale(locale);
            setSummaryExpanded(true);
        }
    }, [isOpen, locale]);

    // Derive modal content directly from props in render (useMemo) rather than via useEffect+setState.
    // The useEffect/setState approach creates a one-render lag: Chrome's React 18 concurrent
    // scheduler exposes this gap, causing the modal to display the previous procedure's data
    // until the effect fires. Firefox's synchronous-first scheduling masked the issue.
    const modalState = useMemo<ModalState | null>(() => {
        if (!isOpen) return null;
        const mapped = mapTreatmentToModalState(treatment, selectedLocale, triggerId);
        return { ...mapped, isOpen: true };
    }, [isOpen, selectedLocale, treatment, triggerId]);

    // Side-effect only: notify external consumers when modal state changes.
    useEffect(() => {
        if (modalState) {
            onStateChange?.(modalState);
        }
    }, [modalState, onStateChange]);

    const t = useCallback(
        (key: string, defaultValue: string): string => {
            const fallbacks: MessagesMap[] = [
                currentMessages,
                enMessages as MessagesMap,
                plMessages as MessagesMap,
            ];
            for (const bundle of fallbacks) {
                const resolved = resolveMessage(bundle, key);
                if (resolved && resolved.trim().length > 0) {
                    return resolved;
                }
            }
            return defaultValue;
        },
        [currentMessages]
    );

    const openModal = useCallback(() => {
        if (isControlled) {
            onOpenChange?.(true);
            return;
        }

        setInternalOpen(true);
        onOpenChange?.(true);
    }, [isControlled, onOpenChange]);

    const closeModal = useCallback(() => {
        if (isControlled) {
            onClose?.();
            onOpenChange?.(false);
            return;
        }

        // Notify external consumers with a closed-state snapshot before unmounting.
        if (modalState) {
            onStateChange?.({ ...modalState, isOpen: false });
        }
        onOpenChange?.(false);
        setInternalOpen(false);
    }, [isControlled, modalState, onClose, onOpenChange, onStateChange]);

    const faqAccordionItems = useMemo(() => {
        if (!modalState?.content.faqs.length) {
            return [];
        }
        return mapModalFaqsToProcedureFaqItems(modalState.content.faqs);
    }, [modalState?.content.faqs]);

    const resolvedFaqPagePath = faqPagePath?.trim() || '/';

    const contentVisibility = useMemo(
        () =>
            getProcedureModalContentVisibility(
                modalState?.content ?? null,
                loading,
                heavyContentVisible
            ),
        [heavyContentVisible, loading, modalState?.content]
    );

    const {
        showHeaderSummary,
        showOverviewSummary,
        showLegacyIndicationsColumn,
        showOverviewSection,
        showStructuredSections,
        showLegacySafetySection,
        showAdditionalDetailsSection,
        showAssignedDoctors,
        showLoadingSkeleton,
    } = contentVisibility;

    useEffect(() => {
        if (!isOpen || typeof window === 'undefined' || loading) return;
        if (window.location.hash !== `#${PROCEDURE_PUBLIC_DESCRIPTION_DOM_ID}`) return;
        if (!modalState) return;

        let cancelled = false;
        let attempts = 0;
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const tryScroll = (): boolean => {
            if (cancelled) return true;
            const anchor = document.getElementById(PROCEDURE_PUBLIC_DESCRIPTION_DOM_ID);
            if (!anchor) return false;
            anchor.scrollIntoView({
                behavior: prefersReducedMotion ? 'auto' : 'smooth',
                block: 'start',
            });
            return true;
        };

        const intervalId = window.setInterval(() => {
            attempts += 1;
            if (tryScroll() || attempts > 56) {
                window.clearInterval(intervalId);
            }
        }, 56);

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
        };
    }, [isOpen, loading, heavyContentVisible, modalState, showLoadingSkeleton]);

    const sections = useMemo(() => {
        if (!modalState) {
            return null;
        }

        return {
            overview: {
                label: t('treatmentModal.sections.overview', 'Overview'),
                summaryLabel: t('treatmentModal.labels.summary', 'Summary'),
                indicationsLabel: t('treatmentModal.labels.indications', 'Indications'),
            },
            clinical: {
                panelAriaLabel: t('treatmentModal.sections.clinicalContent', 'Clinical content'),
                kicker: t('treatmentModal.labels.structuredSectionKicker', 'Clinical detail'),
                expand: t('treatmentModal.structured.expand', 'Expand'),
                collapse: t('treatmentModal.structured.collapse', 'Collapse'),
            },
            safety: {
                sideEffectsLabel: t('treatmentModal.labels.sideEffects', 'Side effects'),
            },
            additional: {
                label: t('treatmentModal.sections.additional', 'Additional'),
                notesLabel: t('treatmentModal.labels.notes', 'Notes'),
                doctorsLabel: t('treatmentModal.labels.assignedDoctors', 'Assigned doctors'),
                faqLabel: t('treatmentModal.labels.faq', 'FAQ'),
                mediaLabel: t('treatmentModal.labels.media', 'Related media'),
            },
        };
    }, [modalState, t]);

    const modalRoot =
        mounted && isOpen && modalState
            ? createPortal(
                  <div className="fixed inset-0 z-[9999] overflow-y-auto overscroll-contain amc-modal-overlay p-3 sm:p-6">
                      <div
                          className="absolute inset-0 bg-[rgba(9,12,20,0.55)] backdrop-blur-xl amc-backdrop-enter"
                          aria-hidden="true"
                          onClick={closeModal}
                      />
                      <div
                          className="relative flex min-h-full items-start justify-center py-1 sm:items-center sm:py-0"
                          onClick={closeModal}
                      >
                          <FocusTrap
                              active={isOpen}
                              onEscape={closeModal}
                              returnFocusRef={triggerRef.current ? triggerRef : returnFocusRef}
                          >
                              <div
                                  ref={dialogRef}
                                  id={dialogId}
                                  role="dialog"
                                  aria-modal="true"
                                  aria-labelledby={titleId}
                                  aria-describedby={
                                      showHeaderSummary ? procedureSummaryAnchorId : undefined
                                  }
                                  className={`relative z-10 w-full max-w-5xl overflow-hidden rounded-[1.25rem] sm:rounded-[1.5rem] md:rounded-[2rem] isolate border border-white/40 bg-[linear-gradient(140deg,rgba(255,255,255,0.78)_0%,rgba(248,250,252,0.72)_43%,rgba(241,245,249,0.66)_100%)] text-slate-900 shadow-[0_36px_90px_rgba(15,23,42,0.36),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl amc-modal-max-h amc-modal-enter ${className}`}
                                  onClick={(event) => event.stopPropagation()}
                              >
                                  <div
                                      className="pointer-events-none absolute inset-0 opacity-65"
                                      style={{
                                          background:
                                              'radial-gradient(circle at 12% 14%, rgba(125,95,112,0.16) 0%, transparent 44%), radial-gradient(circle at 84% 0%, rgba(201,176,146,0.22) 0%, transparent 38%), linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0) 32%)',
                                      }}
                                      aria-hidden="true"
                                  />

                                  <div className="relative max-h-[90vh] overflow-y-auto overscroll-contain amc-modal-scrollbar px-5 pb-6 pt-5 [-webkit-overflow-scrolling:touch] sm:px-8 sm:pb-8 sm:pt-7">
                                      <header className="space-y-4">
                                          <div className="flex items-start justify-between gap-3 sm:gap-4">
                                              <ProcedureNameGlassWrapper
                                                  id={titleId}
                                                  hierarchy="primary"
                                              >
                                                  {modalState.content.name}
                                              </ProcedureNameGlassWrapper>
                                              <div className="flex shrink-0 items-center gap-1.5">
                                                  <div
                                                      className="flex items-center gap-0.5 rounded-full border border-[rgba(206,163,120,0.38)] bg-white/70 p-1 shadow-sm backdrop-blur-sm"
                                                      role="group"
                                                      aria-label={t(
                                                          'treatmentModal.langSwitcher.label',
                                                          'Description language'
                                                      )}
                                                  >
                                                      {(
                                                          ['pl', 'en', 'de'] as SupportedLocale[]
                                                      ).map((lang) => (
                                                          <button
                                                              key={lang}
                                                              type="button"
                                                              onClick={() =>
                                                                  setSelectedLocale(lang)
                                                              }
                                                              className={cn(
                                                                  'inline-flex h-7 w-7 items-center justify-center rounded-full text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-1',
                                                                  selectedLocale === lang
                                                                      ? 'bg-[rgba(107,76,94,0.14)] shadow-[inset_0_1px_2px_rgba(0,0,0,0.08)]'
                                                                      : 'hover:bg-white/80'
                                                              )}
                                                              aria-label={lang.toUpperCase()}
                                                              aria-pressed={selectedLocale === lang}
                                                          >
                                                              {LOCALE_FLAGS[lang]}
                                                          </button>
                                                      ))}
                                                  </div>
                                                  {(hasPrev || hasNext) && (
                                                      <div
                                                          className="lg:hidden flex items-center gap-1"
                                                          aria-label={t(
                                                              'treatmentModal.swipeNav.label',
                                                              'Browse procedures'
                                                          )}
                                                      >
                                                          <button
                                                              type="button"
                                                              onClick={onNavigatePrev}
                                                              disabled={!hasPrev}
                                                              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[rgba(206,163,120,0.42)] bg-white/75 text-[#5b3b4a] shadow-sm transition duration-200 ease-in-out hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                                              aria-label={t(
                                                                  'treatmentModal.swipeNav.prev',
                                                                  'Previous procedure'
                                                              )}
                                                          >
                                                              <ChevronLeft
                                                                  size={16}
                                                                  aria-hidden="true"
                                                              />
                                                          </button>
                                                          <button
                                                              type="button"
                                                              onClick={onNavigateNext}
                                                              disabled={!hasNext}
                                                              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-[rgba(206,163,120,0.42)] bg-white/75 text-[#5b3b4a] shadow-sm transition duration-200 ease-in-out hover:bg-white disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                                              aria-label={t(
                                                                  'treatmentModal.swipeNav.next',
                                                                  'Next procedure'
                                                              )}
                                                          >
                                                              <ChevronRight
                                                                  size={16}
                                                                  aria-hidden="true"
                                                              />
                                                          </button>
                                                      </div>
                                                  )}
                                                  <button
                                                      type="button"
                                                      onClick={closeModal}
                                                      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-slate-500/40 bg-white/75 text-slate-900 shadow-sm transition duration-200 ease-in-out hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                                      aria-label={t('buttons.close', 'Close')}
                                                  >
                                                      <X size={18} aria-hidden="true" />
                                                  </button>
                                              </div>
                                          </div>
                                          {showHeaderSummary ? (
                                              <div id={procedureSummaryAnchorId}>
                                                  <button
                                                      type="button"
                                                      onClick={() => setSummaryExpanded((v) => !v)}
                                                      className="mb-1 flex w-full items-center gap-1.5 text-left text-xs font-semibold uppercase tracking-wide text-[rgba(91,59,74,0.60)] hover:text-[rgba(91,59,74,0.85)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-1"
                                                      aria-expanded={summaryExpanded}
                                                      style={{
                                                          fontFamily:
                                                              procedureAndCategoryNameFontFamily,
                                                      }}
                                                  >
                                                      <ChevronDown
                                                          className={cn(
                                                              'h-3.5 w-3.5 transition-transform duration-200',
                                                              summaryExpanded && 'rotate-180'
                                                          )}
                                                          aria-hidden
                                                      />
                                                      {summaryExpanded
                                                          ? t(
                                                                'treatmentModal.structured.collapse',
                                                                'Collapse'
                                                            )
                                                          : t(
                                                                'treatmentModal.structured.expand',
                                                                'Expand'
                                                            )}
                                                  </button>
                                                  {summaryExpanded ? (
                                                      <p
                                                          className="text-sm leading-7 text-slate-700 sm:text-base"
                                                          style={{
                                                              fontFamily:
                                                                  procedureAndCategoryNameFontFamily,
                                                          }}
                                                      >
                                                          {modalState.content.summary}
                                                      </p>
                                                  ) : null}
                                              </div>
                                          ) : null}
                                          {modalState.content.duration ? (
                                              <div
                                                  className="inline-flex w-fit items-center gap-2 rounded-full border border-[rgba(206,163,120,0.42)] bg-[linear-gradient(135deg,rgba(255,253,250,0.96),rgba(250,244,236,0.9))] px-3.5 py-1.5 text-sm font-semibold text-[rgba(63,33,46,0.9)] shadow-[0_10px_24px_rgba(63,33,46,0.12),inset_0_1px_0_rgba(255,255,255,0.75)]"
                                                  style={{
                                                      fontFamily:
                                                          procedureAndCategoryNameFontFamily,
                                                  }}
                                              >
                                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[rgba(206,163,120,0.22)] text-[rgba(119,82,98,0.88)]">
                                                      <Clock size={12} strokeWidth={2.4} />
                                                  </span>
                                                  <span className="mr-1 text-[rgba(63,33,46,0.7)]">
                                                      {t(
                                                          'treatmentModal.labels.duration',
                                                          'Duration'
                                                      )}
                                                      :
                                                  </span>
                                                  <span className="text-[rgba(63,33,46,0.95)]">
                                                      {modalState.content.duration}
                                                  </span>
                                              </div>
                                          ) : null}
                                      </header>

                                      <div className="my-6 sm:my-8">
                                          <SectionDivider />
                                      </div>

                                      {showLoadingSkeleton ? (
                                          <TreatmentProcedureModalLoadingSkeleton />
                                      ) : null}

                                      {sections && !showLoadingSkeleton ? (
                                          <div className="space-y-6 sm:space-y-8">
                                              {showOverviewSection ? (
                                                  <section
                                                      aria-label="Treatment overview"
                                                      className="space-y-4"
                                                      id={
                                                          showHeaderSummary
                                                              ? undefined
                                                              : procedureSummaryAnchorId
                                                      }
                                                  >
                                                      <div
                                                          className={
                                                              !showLegacyIndicationsColumn ||
                                                              !showOverviewSummary
                                                                  ? 'grid grid-cols-1 gap-4'
                                                                  : 'grid grid-cols-1 gap-4 lg:grid-cols-2'
                                                          }
                                                      >
                                                          {showOverviewSummary ? (
                                                              <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                                                                  <GlassSectionTitle
                                                                      label={
                                                                          sections.overview
                                                                              .summaryLabel
                                                                      }
                                                                      fontFamily={
                                                                          procedureAndCategoryNameFontFamily
                                                                      }
                                                                      variant="default"
                                                                  />
                                                                  <GlassSectionDescription>
                                                                      <p
                                                                          className="m-0"
                                                                          style={{
                                                                              fontFamily:
                                                                                  procedureAndCategoryNameFontFamily,
                                                                          }}
                                                                      >
                                                                          {
                                                                              modalState.content
                                                                                  .summary
                                                                          }
                                                                      </p>
                                                                  </GlassSectionDescription>
                                                              </article>
                                                          ) : null}
                                                          {showLegacyIndicationsColumn ? (
                                                              <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                                                                  <GlassSectionTitle
                                                                      label={
                                                                          sections.overview
                                                                              .indicationsLabel
                                                                      }
                                                                      fontFamily={
                                                                          procedureAndCategoryNameFontFamily
                                                                      }
                                                                      variant="alternate"
                                                                  />
                                                                  <GlassSectionDescription>
                                                                      <ul className="m-0 list-none space-y-2.5 p-0">
                                                                          {modalState.content.indications.map(
                                                                              (item, index) => (
                                                                                  <li
                                                                                      key={`${modalState.content.id}-indication-${index}`}
                                                                                      className="relative pl-4 before:absolute before:left-0 before:top-[0.55em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[rgba(119,82,98,0.45)]"
                                                                                      style={{
                                                                                          fontFamily:
                                                                                              procedureAndCategoryNameFontFamily,
                                                                                      }}
                                                                                  >
                                                                                      {item}
                                                                                  </li>
                                                                              )
                                                                          )}
                                                                      </ul>
                                                                  </GlassSectionDescription>
                                                              </article>
                                                          ) : null}
                                                      </div>
                                                  </section>
                                              ) : null}

                                              {heavyContentVisible && showStructuredSections ? (
                                                  <>
                                                      {/* Separator between overview and structured blocks only. When overview is hidden, the divider under the header is enough—avoids a double line and empty band before the first clinical section. */}
                                                      {showOverviewSection ? (
                                                          <div className="my-6 sm:my-8">
                                                              <SectionDivider />
                                                          </div>
                                                      ) : null}
                                                      <TreatmentStructuredSectionsPanel
                                                          sections={
                                                              modalState.content.structuredSections
                                                          }
                                                          fontFamily={
                                                              procedureAndCategoryNameFontFamily
                                                          }
                                                          groupAriaLabel={
                                                              sections.clinical.panelAriaLabel
                                                          }
                                                          expandLabel={sections.clinical.expand}
                                                          collapseLabel={sections.clinical.collapse}
                                                      />
                                                  </>
                                              ) : null}

                                              {showLegacySafetySection ? <SectionDivider /> : null}

                                              {showLegacySafetySection ? (
                                                  <section
                                                      aria-label="Treatment safety"
                                                      className="space-y-4"
                                                  >
                                                      <div className="grid grid-cols-1 gap-4">
                                                          <article className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.12)] backdrop-blur-md">
                                                              <GlassSectionTitle
                                                                  label={
                                                                      sections.safety
                                                                          .sideEffectsLabel
                                                                  }
                                                                  fontFamily={
                                                                      procedureAndCategoryNameFontFamily
                                                                  }
                                                                  variant="default"
                                                              />
                                                              <GlassSectionDescription variant="safety">
                                                                  {modalState.content.sideEffects
                                                                      .length > 0 ? (
                                                                      <ul className="m-0 list-none space-y-2.5 p-0">
                                                                          {modalState.content.sideEffects.map(
                                                                              (item, index) => (
                                                                                  <li
                                                                                      key={`${modalState.content.id}-sideEffect-${index}`}
                                                                                      className="relative pl-4 before:absolute before:left-0 before:top-[0.55em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-[rgba(180,90,100,0.5)]"
                                                                                      style={{
                                                                                          fontFamily:
                                                                                              procedureAndCategoryNameFontFamily,
                                                                                      }}
                                                                                  >
                                                                                      {item}
                                                                                  </li>
                                                                              )
                                                                          )}
                                                                      </ul>
                                                                  ) : (
                                                                      <p
                                                                          className="m-0 text-[rgba(91,59,74,0.55)]"
                                                                          style={{
                                                                              fontFamily:
                                                                                  procedureAndCategoryNameFontFamily,
                                                                          }}
                                                                      >
                                                                          —
                                                                      </p>
                                                                  )}
                                                              </GlassSectionDescription>
                                                          </article>
                                                      </div>
                                                  </section>
                                              ) : null}

                                              {showAssignedDoctors ||
                                              showAdditionalDetailsSection ? (
                                                  <SectionDivider />
                                              ) : null}

                                              {showAssignedDoctors ? (
                                                  <section
                                                      aria-label="Assigned doctors"
                                                      className="space-y-4"
                                                  >
                                                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                                          {modalState.content.doctors.map(
                                                              (doctor) => (
                                                                  <article
                                                                      key={doctor.id}
                                                                      className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md"
                                                                  >
                                                                      <div className="flex items-center gap-3">
                                                                          {doctor.imageUrl ? (
                                                                              <div className="relative h-12 w-12 overflow-hidden rounded-full border border-white/70">
                                                                                  <SmartImage
                                                                                      src={
                                                                                          doctor.imageUrl
                                                                                      }
                                                                                      alt={
                                                                                          doctor.name
                                                                                      }
                                                                                      fill
                                                                                      sizes="48px"
                                                                                      className="h-full w-full object-cover"
                                                                                  />
                                                                              </div>
                                                                          ) : (
                                                                              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/70 bg-white/80 text-xs font-semibold text-slate-700">
                                                                                  {doctor.name
                                                                                      .split(' ')
                                                                                      .filter(
                                                                                          Boolean
                                                                                      )
                                                                                      .slice(0, 2)
                                                                                      .map(
                                                                                          (part) =>
                                                                                              part[0]
                                                                                      )
                                                                                      .join('') ||
                                                                                      'DR'}
                                                                              </div>
                                                                          )}
                                                                          <div className="min-w-0">
                                                                              <p
                                                                                  className="truncate text-sm font-semibold text-slate-900 sm:text-base"
                                                                                  style={{
                                                                                      fontFamily:
                                                                                          procedureAndCategoryNameFontFamily,
                                                                                  }}
                                                                              >
                                                                                  {doctor.name}
                                                                              </p>
                                                                              {doctor.title ? (
                                                                                  <p
                                                                                      className="truncate text-xs text-slate-600 sm:text-sm"
                                                                                      style={{
                                                                                          fontFamily:
                                                                                              procedureAndCategoryNameFontFamily,
                                                                                      }}
                                                                                  >
                                                                                      {doctor.title}
                                                                                  </p>
                                                                              ) : null}
                                                                              {doctor.specialization ? (
                                                                                  <p
                                                                                      className="truncate text-xs text-slate-500 sm:text-sm"
                                                                                      style={{
                                                                                          fontFamily:
                                                                                              procedureAndCategoryNameFontFamily,
                                                                                      }}
                                                                                  >
                                                                                      {
                                                                                          doctor.specialization
                                                                                      }
                                                                                  </p>
                                                                              ) : null}
                                                                          </div>
                                                                      </div>
                                                                  </article>
                                                              )
                                                          )}
                                                      </div>
                                                  </section>
                                              ) : null}

                                              {showAdditionalDetailsSection ? (
                                                  <section
                                                      aria-label="Additional details"
                                                      className="space-y-4"
                                                  >
                                                      <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                                                          <GlassSectionTitle
                                                              label={sections.additional.notesLabel}
                                                              variant="alternate"
                                                              fontFamily={
                                                                  procedureAndCategoryNameFontFamily
                                                              }
                                                          />
                                                          <GlassSectionDescription>
                                                              <p
                                                                  className="m-0 whitespace-pre-line"
                                                                  style={{
                                                                      fontFamily:
                                                                          procedureAndCategoryNameFontFamily,
                                                                  }}
                                                              >
                                                                  {modalState.content.notes}
                                                              </p>
                                                          </GlassSectionDescription>
                                                      </article>
                                                  </section>
                                              ) : null}

                                              {heavyContentVisible &&
                                              faqAccordionItems.length > 0 ? (
                                                  <>
                                                      <SectionDivider />
                                                      <section
                                                          aria-label="Procedure FAQ"
                                                          className="space-y-4"
                                                          data-faq-section
                                                      >
                                                          <ProcedureFaqAccordion
                                                              items={faqAccordionItems}
                                                              locale={normalizeProcedureFaqLocale(
                                                                  locale
                                                              )}
                                                              targetPagePath={resolvedFaqPagePath}
                                                              title={sections.additional.faqLabel}
                                                              subtitle={t(
                                                                  'treatmentModal.faqSubtitle',
                                                                  'Questions patients often ask'
                                                              )}
                                                              renderStructuredData={false}
                                                              fontFamily={
                                                                  procedureAndCategoryNameFontFamily
                                                              }
                                                              surface="glassModal"
                                                          />
                                                      </section>
                                                  </>
                                              ) : null}
                                          </div>
                                      ) : null}
                                  </div>
                              </div>
                          </FocusTrap>
                      </div>
                  </div>,
                  document.body
              )
            : null;

    return (
        <>
            {triggerElement ? (
                <button
                    id={triggerId}
                    ref={triggerRef}
                    type="button"
                    aria-haspopup="dialog"
                    aria-controls={dialogId}
                    aria-expanded={isOpen}
                    onClick={openModal}
                    className="inline-flex items-center justify-center"
                >
                    {triggerElement}
                </button>
            ) : null}
            {modalRoot}
        </>
    );
}

export default TreatmentProcedureModal;
