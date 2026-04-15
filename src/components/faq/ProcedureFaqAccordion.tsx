'use client';

import { useId, useMemo, useRef, useState } from 'react';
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

    return (
        <section
            className="rounded-2xl border border-[#DDE2E8] bg-white/95 p-4 shadow-sm sm:p-6"
            aria-label={title || labels.title}
        >
            {renderStructuredData && <StructuredData data={schema} testId="procedure-faq" />}

            <div className="mb-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8A6A43]">
                    {subtitle || labels.subtitle}
                </p>
                <h3 className="text-xl font-semibold text-[#1A2332]">{title || labels.title}</h3>
            </div>

            <div className="space-y-3" data-faq-root>
                {items.map((item, index) => {
                    const triggerId = `${baseId}-trigger-${index}`;
                    const panelId = `${baseId}-panel-${index}`;
                    const isOpen = openIndex === index;

                    return (
                        <div
                            key={`${item.urlSlug}-${index}`}
                            className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#FBFDFF]"
                        >
                            <h4>
                                <button
                                    ref={(element) => {
                                        buttonRefs.current[index] = element;
                                    }}
                                    id={triggerId}
                                    type="button"
                                    className="flex w-full items-start justify-between gap-4 px-4 py-4 text-left text-sm font-semibold text-[#1A2332] transition-colors duration-200 ease-in-out hover:bg-[#F5F8FC] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D5394] focus-visible:ring-offset-2"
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
                                    <span
                                        className="mt-0.5 text-lg text-[#8A6A43]"
                                        aria-hidden="true"
                                    >
                                        {isOpen ? '−' : '+'}
                                    </span>
                                </button>
                            </h4>
                            <div
                                id={panelId}
                                role="region"
                                aria-labelledby={triggerId}
                                hidden={!isOpen}
                                className="border-t border-[#E2E8F0] px-4 py-4 text-sm leading-7 text-[#435062]"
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
