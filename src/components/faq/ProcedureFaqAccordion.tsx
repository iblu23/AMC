'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/design-system/utils/cn';
import StructuredData from '@/components/StructuredData';
import {
    buildProcedureFaqJsonLd,
    normalizeProcedureFaqLocale,
    type ProcedureFaqItem,
} from '@/features/procedures/faqModule';

interface ProcedureFaqAccordionProps {
    items: ProcedureFaqItem[];
    locale?: string | null;
    targetPagePath: string;
    title?: string;
    subtitle?: string;
    renderStructuredData?: boolean;
    /** Applied to the root section so all copy matches a parent surface (e.g. treatment modal). */
    fontFamily?: string;
    className?: string;
    /** `glassModal` renders with full AMC premium glass tokens (TreatmentProcedureModal). */
    surface?: 'default' | 'glassModal';
}

const LABELS = {
    pl: {
        title: 'Najczesciej zadawane pytania',
        subtitle: 'FAQ gotowe do rich results',
    },
    en: {
        title: 'Frequently Asked Questions',
        subtitle: 'FAQ block ready for rich results',
    },
    de: {
        title: 'Haeufig gestellte Fragen',
        subtitle: 'FAQ-Block fuer Rich Results',
    },
} as const;

/** Canonical AMC design tokens (DESIGN.md). */
const GLASS = {
    section: {
        background:
            'linear-gradient(160deg, rgba(255,253,250,0.82) 0%, rgba(252,248,242,0.78) 45%, rgba(250,245,238,0.74) 100%)',
        backdropFilter: 'blur(24px) saturate(1.45) brightness(1.01)',
        border: '1px solid rgba(206,163,120,0.22)',
        boxShadow: '0 8px 32px rgba(46,25,43,0.10), 0 1px 0 rgba(255,255,255,0.92) inset',
    },
    ambientGlow: 'radial-gradient(ellipse at center, rgba(206,163,120,0.32) 0%, transparent 70%)',
    decorativeLine:
        'linear-gradient(90deg, transparent 0%, rgba(174,145,157,0.5) 12%, rgba(119,82,98,0.5) 72%, transparent 100%)',
    item: {
        background: 'rgba(255,253,250,0.55)',
        backdropFilter: 'blur(8px)',
        borderDefault: '1px solid rgba(206,163,120,0.20)',
        borderOpen: '1px solid rgba(206,163,120,0.40)',
        shadowDefault: '0 2px 12px rgba(46,25,43,0.04)',
        shadowOpen: '0 4px 24px rgba(46,25,43,0.09)',
    },
    panelAnswer: 'rgba(255,253,250,0.38)',
} as const;

export default function ProcedureFaqAccordion({
    items,
    locale,
    targetPagePath,
    title,
    subtitle,
    renderStructuredData = true,
    fontFamily,
    className,
    surface = 'default',
}: ProcedureFaqAccordionProps) {
    const normalizedLocale = normalizeProcedureFaqLocale(locale);
    const labels = LABELS[normalizedLocale];
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const baseId = useId();
    const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);

    const schema = useMemo(
        () =>
            buildProcedureFaqJsonLd({
                items,
                locale: normalizedLocale,
                targetPagePath,
            }),
        [items, normalizedLocale, targetPagePath]
    );

    if (items.length === 0) {
        return null;
    }

    const focusButton = (index: number) => {
        const target = buttonRefs.current[index];
        if (target) {
            target.focus();
        }
    };

    const isGlassModal = surface === 'glassModal';

    /* ── Default surface tokens ─────────────────────────────────────────── */
    const surfaceClasses = isGlassModal
        ? '' // inline styles handle glass bg/border/shadow
        : 'border border-[#DDE2E8] bg-white/95 shadow-sm';

    const itemSurfaceClasses = isGlassModal
        ? '' // inline styles per-item
        : 'border-[#E2E8F0] bg-[#FBFDFF]';

    const subtitleClass = isGlassModal
        ? 'text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-[#CEA378]'
        : 'text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A43]';

    const titleClass = isGlassModal
        ? 'text-[1.05rem] font-semibold tracking-tight text-[#2E192B]'
        : 'text-xl font-semibold text-[#1A2332]';

    const triggerClass = isGlassModal
        ? 'flex w-full items-start justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#2E192B] transition-colors duration-200 ease-in-out hover:bg-[rgba(206,163,120,0.07)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#775262] focus-visible:ring-offset-2 focus-visible:ring-offset-transparent'
        : 'flex w-full items-start justify-between gap-4 px-4 py-4 text-left text-sm font-semibold text-[#1A2332] transition-colors duration-200 ease-in-out hover:bg-[#F5F8FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5394] focus-visible:ring-offset-2';

    const panelClass = isGlassModal
        ? 'border-t border-[rgba(206,163,120,0.22)] px-5 py-4 text-sm leading-[1.75] text-[rgba(46,25,43,0.82)]'
        : 'border-t border-[#E2E8F0] px-4 py-4 text-sm leading-7 text-[#435062]';

    /* ── Chevron icon — rotates 180° when open ──────────────────────────── */
    const ChevronIcon = ({ open }: { open: boolean }) =>
        isGlassModal ? (
            <span
                className="mt-0.5 flex-shrink-0 transition-transform duration-[260ms] ease-[cubic-bezier(0.22,0.61,0.36,1)] motion-reduce:transition-none"
                style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', display: 'flex' }}
                aria-hidden="true"
            >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                        d="M3 6l5 5 5-5"
                        stroke="rgba(119,82,98,0.9)"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    />
                </svg>
            </span>
        ) : (
            <span className="mt-0.5 flex-shrink-0 text-lg text-[#8A6A43]" aria-hidden="true">
                {open ? '−' : '+'}
            </span>
        );

    return (
        <section
            className={cn(
                isGlassModal
                    ? 'relative overflow-hidden rounded-4xl p-5 sm:p-7'
                    : 'rounded-2xl p-4 sm:p-6',
                surfaceClasses,
                className
            )}
            style={
                isGlassModal
                    ? {
                          background: GLASS.section.background,
                          backdropFilter: GLASS.section.backdropFilter,
                          border: GLASS.section.border,
                          boxShadow: GLASS.section.boxShadow,
                          fontFamily: fontFamily || undefined,
                      }
                    : fontFamily
                      ? { fontFamily }
                      : undefined
            }
            aria-label={title || labels.title}
        >
            {renderStructuredData && <StructuredData data={schema} testId="procedure-faq" />}

            {/* Ambient champagne glow — glassModal only */}
            {isGlassModal && (
                <div
                    className="pointer-events-none absolute -top-10 left-1/2 h-36 w-56 -translate-x-1/2 rounded-full opacity-40"
                    style={{ background: GLASS.ambientGlow }}
                    aria-hidden="true"
                />
            )}

            {/* Header */}
            <div
                className={cn('relative', isGlassModal ? 'mb-5 space-y-1' : 'mb-4 space-y-1')}
                style={fontFamily ? { fontFamily } : undefined}
            >
                <p className={subtitleClass} style={fontFamily ? { fontFamily } : undefined}>
                    {subtitle || labels.subtitle}
                </p>
                <h3 className={titleClass} style={fontFamily ? { fontFamily } : undefined}>
                    {title || labels.title}
                </h3>

                {/* Decorative plum gradient divider — glassModal only */}
                {isGlassModal && (
                    <div
                        className="mt-3 h-px w-full"
                        style={{ background: GLASS.decorativeLine }}
                        aria-hidden="true"
                    />
                )}
            </div>

            {/* FAQ items */}
            <div className={isGlassModal ? 'space-y-2.5' : 'space-y-3'} data-faq-root>
                {items.map((item, index) => {
                    const triggerId = `${baseId}-trigger-${index}`;
                    const panelId = `${baseId}-panel-${index}`;
                    const isOpen = openIndex === index;

                    return (
                        <div
                            key={`${item.urlSlug}-${index}`}
                            className={
                                isGlassModal
                                    ? cn(
                                          'overflow-hidden rounded-2xl transition-[border-color,box-shadow] duration-200 ease-in-out',
                                          // h4 inside gets heading font from @layer base — explicit fontFamily on h4 overrides it
                                          isOpen
                                              ? 'shadow-[0_4px_24px_rgba(46,25,43,0.09)]'
                                              : 'shadow-[0_2px_12px_rgba(46,25,43,0.04)]'
                                      )
                                    : cn(
                                          'overflow-hidden rounded-xl border backdrop-blur-md',
                                          itemSurfaceClasses
                                      )
                            }
                            style={
                                isGlassModal
                                    ? {
                                          background: GLASS.item.background,
                                          backdropFilter: GLASS.item.backdropFilter,
                                          border: isOpen
                                              ? GLASS.item.borderOpen
                                              : GLASS.item.borderDefault,
                                      }
                                    : undefined
                            }
                        >
                            <h4 style={fontFamily ? { fontFamily } : undefined}>
                                <button
                                    ref={(element) => {
                                        buttonRefs.current[index] = element;
                                    }}
                                    id={triggerId}
                                    type="button"
                                    className={triggerClass}
                                    style={fontFamily ? { fontFamily } : undefined}
                                    aria-expanded={isOpen}
                                    aria-controls={panelId}
                                    onClick={() => setOpenIndex(isOpen ? null : index)}
                                    onKeyDown={(event) => {
                                        if (event.key === 'ArrowDown') {
                                            event.preventDefault();
                                            focusButton((index + 1) % items.length);
                                        }
                                        if (event.key === 'ArrowUp') {
                                            event.preventDefault();
                                            focusButton((index - 1 + items.length) % items.length);
                                        }
                                        if (event.key === 'Home') {
                                            event.preventDefault();
                                            focusButton(0);
                                        }
                                        if (event.key === 'End') {
                                            event.preventDefault();
                                            focusButton(items.length - 1);
                                        }
                                    }}
                                >
                                    <span>{item.question}</span>
                                    <ChevronIcon open={isOpen} />
                                </button>
                            </h4>
                            <div
                                id={panelId}
                                role="region"
                                aria-labelledby={triggerId}
                                hidden={!isOpen}
                                className={panelClass}
                                style={
                                    isGlassModal
                                        ? {
                                              background: GLASS.panelAnswer,
                                              fontFamily: fontFamily || undefined,
                                          }
                                        : fontFamily
                                          ? { fontFamily }
                                          : undefined
                                }
                            >
                                <p>{item.answer}</p>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
