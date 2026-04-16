'use client';

import {
    lazy,
    Suspense,
    useCallback,
    useEffect,
    useId,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { useLocale, useMessages } from 'next-intl';
import { Clock, X } from 'lucide-react';
import { FocusTrap } from '@/design-system';
import plMessages from '@/i18n/locales/pl.json';
import enMessages from '@/i18n/locales/en.json';
import SmartImage from '@/components/images/SmartImage';
import ProcedureFaqAccordion from '@/components/faq/ProcedureFaqAccordion';
import {
    normalizeProcedureFaqLocale,
    normalizeProcedureFaqSlug,
    type ProcedureFaqItem,
} from '@/features/procedures/faqModule';
import TreatmentMediaSection from './TreatmentMediaSection';
import TreatmentStructuredSectionsPanel from './TreatmentStructuredSectionsPanel';
import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';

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
}

const LazyTreatmentMediaSection = lazy(() => import('./TreatmentMediaSection'));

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
}: TreatmentProcedureModalProps) {
    const locale = useLocale() as SupportedLocale;
    const currentMessages = useMessages() as MessagesMap;
    const [mounted, setMounted] = useState(false);
    const [internalOpen, setInternalOpen] = useState(false);

    const generatedId = useId();
    const triggerId = `treatment-modal-trigger-${generatedId}`;
    const dialogId = `treatment-modal-dialog-${generatedId}`;
    const titleId = `treatment-modal-title-${generatedId}`;
    const summaryId = `treatment-modal-summary-${generatedId}`;

    const triggerRef = useRef<HTMLButtonElement>(null);
    const returnFocusRef = useRef<HTMLElement>(null);

    const isControlled = typeof open === 'boolean';
    const isOpen = isControlled ? Boolean(open) : internalOpen;

    useEffect(() => {
        setMounted(true);
    }, []);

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

    // Derive modal content directly from props in render (useMemo) rather than via useEffect+setState.
    // The useEffect/setState approach creates a one-render lag: Chrome's React 18 concurrent
    // scheduler exposes this gap, causing the modal to display the previous procedure's data
    // until the effect fires. Firefox's synchronous-first scheduling masked the issue.
    const modalState = useMemo<ModalState | null>(() => {
        if (!isOpen) return null;
        const mapped = mapTreatmentToModalState(treatment, locale, triggerId);
        return { ...mapped, isOpen: true };
    }, [isOpen, locale, treatment, triggerId]);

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
                plMessages as MessagesMap,
                enMessages as MessagesMap,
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

    const hideLegacyIndicationsColumn = useMemo(() => {
        if (!modalState?.content.structuredSections?.length) {
            return false;
        }
        return modalState.content.structuredSections.some((s) => s.type === 'indications');
    }, [modalState?.content.structuredSections]);

    const hideLegacySideEffectsColumn = useMemo(() => {
        if (!modalState?.content.structuredSections?.length) {
            return false;
        }
        return modalState.content.structuredSections.some((s) => s.type === 'effects');
    }, [modalState?.content.structuredSections]);

    const hideLegacyNotesArticle = useMemo(() => {
        if (!modalState?.content.structuredSections?.length) {
            return false;
        }
        return modalState.content.structuredSections.some((s) =>
            ['about', 'preparation', 'recovery', 'course'].includes(s.type)
        );
    }, [modalState?.content.structuredSections]);

    const hasAboutStructuredSection = useMemo(() => {
        if (!modalState?.content.structuredSections?.length) {
            return false;
        }
        return modalState.content.structuredSections.some((s) => s.type === 'about');
    }, [modalState?.content.structuredSections]);

    const showHeaderSummary = !hasAboutStructuredSection;
    const showOverviewSummary = !hasAboutStructuredSection;
    const showOverviewSection = showOverviewSummary || !hideLegacyIndicationsColumn;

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
                label: t('treatmentModal.sections.safety', 'Safety'),
                contraindicationsLabel: t(
                    'treatmentModal.labels.contraindications',
                    'Contraindications'
                ),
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
                          className="absolute inset-0 bg-[rgba(9,12,20,0.55)] backdrop-blur-xl"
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
                                  id={dialogId}
                                  role="dialog"
                                  aria-modal="true"
                                  aria-labelledby={titleId}
                                  aria-describedby={showHeaderSummary ? summaryId : undefined}
                                  className={`relative z-10 w-full max-w-5xl overflow-hidden rounded-[2rem] isolate border border-white/40 bg-[linear-gradient(140deg,rgba(255,255,255,0.78)_0%,rgba(248,250,252,0.72)_43%,rgba(241,245,249,0.66)_100%)] text-slate-900 shadow-[0_36px_90px_rgba(15,23,42,0.36),inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-2xl amc-modal-max-h ${className}`}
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
                                          <div className="flex items-start justify-between gap-4">
                                              <div className="space-y-2">
                                                  <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-700">
                                                      {t(
                                                          'treatmentModal.headerTag',
                                                          'Treatment profile'
                                                      )}
                                                  </p>
                                                  <h2
                                                      id={titleId}
                                                      className="text-2xl font-semibold leading-tight sm:text-3xl"
                                                      style={{
                                                          fontFamily:
                                                              procedureAndCategoryNameFontFamily,
                                                      }}
                                                  >
                                                      {modalState.content.name}
                                                  </h2>
                                              </div>
                                              <button
                                                  type="button"
                                                  onClick={closeModal}
                                                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-slate-500/40 bg-white/75 text-slate-900 shadow-sm transition duration-200 ease-in-out hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                                  aria-label={t('buttons.close', 'Close')}
                                              >
                                                  <X size={18} aria-hidden="true" />
                                              </button>
                                          </div>
                                          {showHeaderSummary ? (
                                              <p
                                                  id={summaryId}
                                                  className="text-sm leading-7 text-slate-700 sm:text-base"
                                                  style={{
                                                      fontFamily:
                                                          procedureAndCategoryNameFontFamily,
                                                  }}
                                              >
                                                  {modalState.content.summary}
                                              </p>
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

                                      {sections ? (
                                          <div className="space-y-6 sm:space-y-8">
                                              {showOverviewSection ? (
                                                  <section
                                                      aria-label="Treatment overview"
                                                      className="space-y-4"
                                                  >
                                                      <div
                                                          className={
                                                              hideLegacyIndicationsColumn ||
                                                              !showOverviewSummary
                                                                  ? 'grid grid-cols-1 gap-4'
                                                                  : 'grid grid-cols-1 gap-4 lg:grid-cols-2'
                                                          }
                                                      >
                                                          {showOverviewSummary ? (
                                                              <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                                                                  <h4
                                                                      className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-700"
                                                                      style={{
                                                                          fontFamily:
                                                                              procedureAndCategoryNameFontFamily,
                                                                      }}
                                                                  >
                                                                      {
                                                                          sections.overview
                                                                              .summaryLabel
                                                                      }
                                                                  </h4>
                                                                  <p className="mt-2 text-sm leading-7 text-slate-800 sm:text-base">
                                                                      <span
                                                                          style={{
                                                                              fontFamily:
                                                                                  procedureAndCategoryNameFontFamily,
                                                                          }}
                                                                      >
                                                                          {
                                                                              modalState.content
                                                                                  .summary
                                                                          }
                                                                      </span>
                                                                  </p>
                                                              </article>
                                                          ) : null}
                                                          {!hideLegacyIndicationsColumn ? (
                                                              <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                                                                  <h4
                                                                      className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-700"
                                                                      style={{
                                                                          fontFamily:
                                                                              procedureAndCategoryNameFontFamily,
                                                                      }}
                                                                  >
                                                                      {
                                                                          sections.overview
                                                                              .indicationsLabel
                                                                      }
                                                                  </h4>
                                                                  <ul className="mt-2 space-y-2 text-sm leading-7 text-slate-800 sm:text-base">
                                                                      {modalState.content.indications.map(
                                                                          (item, index) => (
                                                                              <li
                                                                                  key={`${modalState.content.id}-indication-${index}`}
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
                                                              </article>
                                                          ) : null}
                                                      </div>
                                                  </section>
                                              ) : null}

                                              {modalState.content.structuredSections.length > 0 ? (
                                                  <>
                                                      <div className="my-6 sm:my-8">
                                                          <SectionDivider />
                                                      </div>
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

                                              <SectionDivider />

                                              <section
                                                  aria-label="Treatment safety"
                                                  className="space-y-4"
                                              >
                                                  <div
                                                      className={
                                                          hideLegacySideEffectsColumn
                                                              ? 'grid grid-cols-1 gap-4'
                                                              : 'grid grid-cols-1 gap-4 lg:grid-cols-2'
                                                      }
                                                  >
                                                      <article className="rounded-2xl border border-amber-200/70 bg-amber-50/70 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.12)] backdrop-blur-md">
                                                          <h4
                                                              className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-700"
                                                              style={{
                                                                  fontFamily:
                                                                      procedureAndCategoryNameFontFamily,
                                                              }}
                                                          >
                                                              {
                                                                  sections.safety
                                                                      .contraindicationsLabel
                                                              }
                                                          </h4>
                                                          <ul className="mt-2 space-y-2 text-sm leading-7 text-slate-800 sm:text-base">
                                                              {modalState.content.contraindications
                                                                  .length > 0
                                                                  ? modalState.content.contraindications.map(
                                                                        (item, index) => (
                                                                            <li
                                                                                key={`${modalState.content.id}-contraindication-${index}`}
                                                                                style={{
                                                                                    fontFamily:
                                                                                        procedureAndCategoryNameFontFamily,
                                                                                }}
                                                                            >
                                                                                {item}
                                                                            </li>
                                                                        )
                                                                    )
                                                                  : '—'}
                                                          </ul>
                                                      </article>
                                                      {hideLegacySideEffectsColumn ? null : (
                                                          <article className="rounded-2xl border border-rose-200/70 bg-rose-50/70 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.12)] backdrop-blur-md">
                                                              <h4
                                                                  className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-700"
                                                                  style={{
                                                                      fontFamily:
                                                                          procedureAndCategoryNameFontFamily,
                                                                  }}
                                                              >
                                                                  {sections.safety.sideEffectsLabel}
                                                              </h4>
                                                              <ul className="mt-2 space-y-2 text-sm leading-7 text-slate-800 sm:text-base">
                                                                  {modalState.content.sideEffects
                                                                      .length > 0
                                                                      ? modalState.content.sideEffects.map(
                                                                            (item, index) => (
                                                                                <li
                                                                                    key={`${modalState.content.id}-sideEffect-${index}`}
                                                                                    style={{
                                                                                        fontFamily:
                                                                                            procedureAndCategoryNameFontFamily,
                                                                                    }}
                                                                                >
                                                                                    {item}
                                                                                </li>
                                                                            )
                                                                        )
                                                                      : '—'}
                                                              </ul>
                                                          </article>
                                                      )}
                                                  </div>
                                              </section>

                                              <SectionDivider />

                                              {modalState.content.doctors.length > 0 ? (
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

                                              <section
                                                  aria-label="Additional details"
                                                  className="space-y-4"
                                              >
                                                  {!hideLegacyNotesArticle ||
                                                  modalState.content.notes.trim().length > 0 ? (
                                                      <article className="rounded-2xl border border-white/50 bg-white/72 p-4 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md">
                                                          <h4
                                                              className="text-sm font-semibold uppercase tracking-[0.15em] text-slate-700"
                                                              style={{
                                                                  fontFamily:
                                                                      procedureAndCategoryNameFontFamily,
                                                              }}
                                                          >
                                                              {sections.additional.notesLabel}
                                                          </h4>
                                                          <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-800 sm:text-base">
                                                              <span
                                                                  style={{
                                                                      fontFamily:
                                                                          procedureAndCategoryNameFontFamily,
                                                                  }}
                                                              >
                                                                  {modalState.content.notes || '—'}
                                                              </span>
                                                          </p>
                                                      </article>
                                                  ) : null}

                                                  {lazyLoadHeavyContent ? (
                                                      <Suspense
                                                          fallback={
                                                              <p className="rounded-2xl border border-white/50 bg-white/72 p-4 text-sm text-slate-700">
                                                                  {t(
                                                                      'treatmentModal.loadingMedia',
                                                                      'Loading media...'
                                                                  )}
                                                              </p>
                                                          }
                                                      >
                                                          <LazyTreatmentMediaSection
                                                              title=""
                                                              items={modalState.content.media}
                                                          />
                                                      </Suspense>
                                                  ) : (
                                                      <TreatmentMediaSection
                                                          title=""
                                                          items={modalState.content.media}
                                                      />
                                                  )}
                                              </section>

                                              {faqAccordionItems.length > 0 ? (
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
