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
    /** `glassModal` matches TreatmentProcedureModal glass cards (single border/bg layer). */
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

    const surfaceClasses =
        surface === 'glassModal'
            ? 'border border-white/50 bg-white/72 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md'
            : 'border border-[#DDE2E8] bg-white/95 shadow-sm';

    const itemSurfaceClasses =
        surface === 'glassModal'
            ? 'border-white/50 bg-white/55'
            : 'border-[#E2E8F0] bg-[#FBFDFF]';

    const subtitleClass =
        surface === 'glassModal'
            ? 'text-xs font-semibold uppercase tracking-[0.15em] text-slate-700'
            : 'text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A43]';

    const titleClass =
        surface === 'glassModal'
            ? 'text-lg font-semibold tracking-tight text-slate-900'
            : 'text-xl font-semibold text-[#1A2332]';

    const triggerClass =
        surface === 'glassModal'
            ? 'flex w-full items-start justify-between gap-4 px-4 py-4 text-left text-sm font-semibold text-slate-900 transition-colors duration-200 ease-in-out hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2'
            : 'flex w-full items-start justify-between gap-4 px-4 py-4 text-left text-sm font-semibold text-[#1A2332] transition-colors duration-200 ease-in-out hover:bg-[#F5F8FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5394] focus-visible:ring-offset-2';

    const chevronClass =
        surface === 'glassModal' ? 'mt-0.5 text-lg text-[rgba(119,82,98,0.88)]' : 'mt-0.5 text-lg text-[#8A6A43]';

    const panelClass =
        surface === 'glassModal'
            ? 'border-t border-white/40 px-4 py-4 text-sm leading-7 text-slate-700'
            : 'border-t border-[#E2E8F0] px-4 py-4 text-sm leading-7 text-[#435062]';

    return (
        <section
            className={cn('rounded-2xl p-4 sm:p-6', surfaceClasses, className)}
            style={fontFamily ? { fontFamily } : undefined}
            aria-label={title || labels.title}
        >
            {renderStructuredData && <StructuredData data={schema} testId="procedure-faq" />}

            <div
                className="mb-4 space-y-1"
                style={fontFamily ? { fontFamily } : undefined}
            >
                <p className={subtitleClass}>{subtitle || labels.subtitle}</p>
                <h3 className={titleClass}>{title || labels.title}</h3>
            </div>

            <div className="space-y-3" data-faq-root>
                {items.map((item, index) => {
                    const triggerId = `${baseId}-trigger-${index}`;
                    const panelId = `${baseId}-panel-${index}`;
                    const isOpen = openIndex === index;

                    return (
                        <div
                            key={`${item.urlSlug}-${index}`}
                            className={cn(
                                'overflow-hidden rounded-xl border backdrop-blur-md',
                                itemSurfaceClasses
                            )}
                        >
                            <h4>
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
                                    <span className={chevronClass} aria-hidden="true">
                                        {isOpen ? '−' : '+'}
                                    </span>
                                </button>
                            </h4>
                            <div
                                id={panelId}
                                role="region"
                                aria-labelledby={triggerId}
                                hidden={!isOpen}
                                className={panelClass}
                                style={fontFamily ? { fontFamily } : undefined}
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
