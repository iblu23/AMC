'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';
import { GLASS_SECTION_BODY } from './glassProcedureSectionSurfaces';
import StructuredSectionImageCarousel from './StructuredSectionImageCarousel';
/** Luxury typography symbols for premium medical context. */
const SYMBOL_SECTION = '✦';
const SYMBOL_TRUST = '✓';
const SYMBOL_BULLET_FILLED = '●';
const SYMBOL_BULLET_OPEN = '○';
interface TreatmentStructuredSectionsPanelProps {
    sections: TreatmentStructuredSection[];
    fontFamily: string;
    /** Accessible name for the whole block (e.g. “Clinical content”). */
    groupAriaLabel: string;
    expandLabel: string;
    collapseLabel: string;
}

function resolveSectionTitle(section: TreatmentStructuredSection): string {
    switch (section.type) {
        case 'about':
            return 'About Procedure';
        case 'indications':
            return 'Indications';
        case 'effects':
            return 'Effects';
        case 'course':
            return 'Procedure Course';
        case 'preparation':
            return 'Preparation';
        case 'recovery':
            return 'Recovery';
        case 'faq':
            return 'FAQ';
        default:
            return section.title;
    }
}

function SectionDivider() {
    return (
        <div className="h-px w-full bg-gradient-to-r from-transparent via-slate-500/35 to-transparent" />
    );
}

export default function TreatmentStructuredSectionsPanel({
    sections,
    fontFamily,
    groupAriaLabel,
    expandLabel,
    collapseLabel,
}: TreatmentStructuredSectionsPanelProps) {
    const [expandedById, setExpandedById] = useState<Record<string, boolean>>({});

    useEffect(() => {
        const initial: Record<string, boolean> = {};
        for (const s of sections) {
            // Modal opens with all clinical/description sections collapsed; user expands as needed.
            initial[s.id] = false;
        }
        setExpandedById(initial);
    }, [sections]);

    if (sections.length === 0) {
        return null;
    }

    return (
        <section aria-label={groupAriaLabel} className="space-y-4">
            {sections.map((section, index) => {
                const expanded = expandedById[section.id] ?? false;
                const toggle = () =>
                    setExpandedById((prev) => ({
                        ...prev,
                        [section.id]: !expanded,
                    }));

                return (
                    <div key={section.id} className="space-y-4">
                        {index > 0 ? <SectionDivider /> : null}
                        <article
                            className="overflow-hidden rounded-2xl border border-[rgba(206,163,120,0.28)] bg-gradient-to-br from-[rgba(255,253,250,0.88)] via-[rgba(252,248,242,0.82)] to-[rgba(250,244,236,0.78)] shadow-[0_14px_32px_rgba(46,25,43,0.10),inset_0_1px_0_rgba(255,255,255,0.80)] backdrop-blur-md"
                            style={{ fontFamily }}
                        >
                            <h3 className="border-b border-[rgba(206,163,120,0.18)]">
                                <button
                                    type="button"
                                    onClick={toggle}
                                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[rgba(255,253,250,0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                    aria-expanded={expanded}
                                    style={{ fontFamily }}
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-center gap-2">
                                            <span
                                                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[rgba(107,58,107,0.30)] bg-gradient-to-r from-[rgba(107,58,107,0.10)] via-[rgba(201,176,146,0.12)] to-[rgba(206,163,120,0.10)] px-3 py-[5px] text-[0.63rem] font-bold uppercase tracking-[0.22em] text-[#5b3b4a] shadow-[0_2px_10px_rgba(107,58,107,0.08),inset_0_1px_0_rgba(255,255,255,0.82)] backdrop-blur-[8px]"
                                                style={{ fontFamily }}
                                            >
                                                <span
                                                    className="text-[#6B3A6B]"
                                                    aria-hidden="true"
                                                >
                                                    {SYMBOL_SECTION}
                                                </span>
                                                {resolveSectionTitle(section)}
                                                {section.emoji && (
                                                    <span aria-hidden="true">
                                                        {section.emoji}
                                                    </span>
                                                )}
                                            </span>
                                            <span
                                                className="h-px flex-1 rounded-full"
                                                style={{
                                                    background:
                                                        'linear-gradient(90deg,rgba(206,163,120,0.42) 0%,rgba(174,145,157,0.18) 55%,transparent 100%)',
                                                }}
                                                aria-hidden="true"
                                            />
                                        </span>
                                    </span>
                                    <span className="flex shrink-0 flex-col items-end gap-1 pl-2">
                                        <span className="text-[10px] font-semibold uppercase tracking-wide text-[rgba(91,59,74,0.60)]">
                                            {expanded ? collapseLabel : expandLabel}
                                        </span>
                                        <ChevronDown
                                            className={cn(
                                                'h-4 w-4 text-[rgba(119,82,98,0.78)] transition-transform duration-200',
                                                expanded && 'rotate-180'
                                            )}
                                            aria-hidden
                                        />
                                    </span>
                                </button>
                            </h3>
                            {expanded ? (
                                <div className="p-1.5 pb-2 sm:p-2 sm:pb-2.5">
                                    <div
                                        className={cn(
                                            GLASS_SECTION_BODY,
                                            'space-y-4 text-[#2a2226] [&>p]:m-0'
                                        )}
                                    >
                                        {section.summary ? (
                                            <p>
                                                <span style={{ fontFamily }}>{section.summary}</span>
                                            </p>
                                        ) : null}
                                        {section.body ? (
                                            <p className="whitespace-pre-line">
                                                <span style={{ fontFamily }}>{section.body}</span>
                                            </p>
                                        ) : null}
                                        {section.trustStatement ? (
                                            <p
                                                className="rounded-[0.9rem] border border-[rgba(110,180,150,0.45)] bg-gradient-to-r from-[rgba(236,253,245,0.75)] to-[rgba(220,250,240,0.5)] px-3.5 py-3 text-sm text-emerald-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-[8px] sm:px-4"
                                            >
                                                <span className="mr-2 font-bold" aria-hidden="true">
                                                    {SYMBOL_TRUST}
                                                </span>
                                                <span style={{ fontFamily }}>
                                                    {section.trustStatement}
                                                </span>
                                            </p>
                                        ) : null}
                                        {section.bullets.length > 0 ? (
                                            <ul className="m-0 list-none space-y-2.5 p-0" role="list">
                                                {section.bullets.map((item, bulletIdx) => (
                                                    <li
                                                        key={`${section.id}-b-${bulletIdx}`}
                                                        className="flex items-start gap-2.5 text-sm text-[#2a2226]"
                                                        style={{ fontFamily }}
                                                    >
                                                        <span
                                                            className="mt-0.5 shrink-0 text-[0.65rem] text-[rgba(119,82,98,0.55)]"
                                                            aria-hidden="true"
                                                        >
                                                            {section.openBulletStyle
                                                                ? SYMBOL_BULLET_OPEN
                                                                : SYMBOL_BULLET_FILLED}
                                                        </span>
                                                        <span>{item}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        ) : null}
                                        {section.media.length > 0 ? (
                                            <div className="pt-0.5">
                                                <StructuredSectionImageCarousel
                                                    items={section.media}
                                                    sectionTitle={section.title}
                                                />
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            ) : null}
                        </article>
                    </div>
                );
            })}
        </section>
    );
}
