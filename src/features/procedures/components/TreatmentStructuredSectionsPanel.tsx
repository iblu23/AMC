'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';
import { GLASS_SECTION_BODY } from './glassProcedureSectionSurfaces';
import StructuredSectionImageCarousel from './StructuredSectionImageCarousel';
/** Luxury typography symbols for premium medical context. */
const _SYMBOL_SECTION = '✦';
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
    // Lazy initializer — runs once at mount, not in an effect, so sections
    // are expanded from the first paint with no collapsed→expanded flash.
    const [expandedById, setExpandedById] = useState<Record<string, boolean>>(() => {
        const initial: Record<string, boolean> = {};
        for (const s of sections) {
            initial[s.id] = true;
        }
        return initial;
    });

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
                                                className={cn(
                                                    'inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 px-3 py-1.5 text-[0.75rem] font-bold uppercase tracking-[0.12em] shadow-[0_2px_10px_rgba(46,25,43,0.10),0_1px_3px_rgba(119,82,98,0.08),inset_0_1px_0_rgba(255,255,255,0.90)] backdrop-blur-[10px] sm:px-3.5 sm:py-2 sm:text-[0.8125rem] sm:tracking-[0.13em] md:px-4 md:py-2.5 md:text-[0.875rem] md:tracking-[0.14em] md:shadow-[0_3px_14px_rgba(46,25,43,0.12),0_2px_4px_rgba(119,82,98,0.10),inset_0_1px_0_rgba(255,255,255,0.92)]',
                                                    // Alternating styles: odd indices get plum accent, even get champagne accent
                                                    index % 2 === 0
                                                        ? 'border-[rgba(119,82,98,0.52)] bg-gradient-to-r from-[rgba(119,82,98,0.12)] via-[rgba(174,145,157,0.10)] to-[rgba(206,163,120,0.08)] text-[#5b3b4a]'
                                                        : 'border-[rgba(206,163,120,0.58)] bg-gradient-to-r from-[rgba(206,163,120,0.18)] via-[rgba(255,253,250,0.95)] to-[rgba(252,248,242,0.90)] text-[#5b3b4a]'
                                                )}
                                                style={{ fontFamily }}
                                            >
                                                {resolveSectionTitle(section)}
                                                {section.emoji && (
                                                    <span aria-hidden="true">{section.emoji}</span>
                                                )}
                                            </span>
                                            <span
                                                className="h-px flex-1 rounded-full"
                                                style={{
                                                    background:
                                                        index % 2 === 0
                                                            ? 'linear-gradient(90deg,rgba(119,82,98,0.45) 0%,rgba(206,163,120,0.35) 50%,transparent 100%)'
                                                            : 'linear-gradient(90deg,rgba(206,163,120,0.50) 0%,rgba(174,145,157,0.30) 55%,transparent 100%)',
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
                                                <span style={{ fontFamily }}>
                                                    {section.summary}
                                                </span>
                                            </p>
                                        ) : null}
                                        {section.body ? (
                                            <p className="whitespace-pre-line">
                                                <span style={{ fontFamily }}>{section.body}</span>
                                            </p>
                                        ) : null}
                                        {section.trustStatement ? (
                                            <p className="rounded-[0.9rem] border border-[rgba(110,180,150,0.45)] bg-gradient-to-r from-[rgba(236,253,245,0.75)] to-[rgba(220,250,240,0.5)] px-3.5 py-3 text-sm text-emerald-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] backdrop-blur-[8px] sm:px-4">
                                                <span className="mr-2 font-bold" aria-hidden="true">
                                                    {SYMBOL_TRUST}
                                                </span>
                                                <span style={{ fontFamily }}>
                                                    {section.trustStatement}
                                                </span>
                                            </p>
                                        ) : null}
                                        {section.bullets.length > 0 ? (
                                            <ul
                                                className="m-0 list-none space-y-2.5 p-0"
                                                role="list"
                                            >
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
