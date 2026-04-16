'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/design-system/utils/cn';
import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';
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
            initial[s.id] = !s.isCollapsed;
        }
        setExpandedById(initial);
    }, [sections]);

    if (sections.length === 0) {
        return null;
    }

    return (
        <section aria-label={groupAriaLabel} className="space-y-4">
            {sections.map((section, index) => {
                const expanded = expandedById[section.id] ?? !section.isCollapsed;
                const toggle = () =>
                    setExpandedById((prev) => ({
                        ...prev,
                        [section.id]: !expanded,
                    }));

                return (
                    <div key={section.id} className="space-y-4">
                        {index > 0 ? <SectionDivider /> : null}
                        <article
                            className="overflow-hidden rounded-2xl border border-white/50 bg-white/72 shadow-[0_14px_32px_rgba(15,23,42,0.14)] backdrop-blur-md"
                            style={{ fontFamily }}
                        >
                            <h3 className="border-b border-white/40">
                                <button
                                    type="button"
                                    onClick={toggle}
                                    className="flex w-full items-start justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-white/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6b4c5e] focus-visible:ring-offset-2"
                                    aria-expanded={expanded}
                                    style={{ fontFamily }}
                                >
                                    <span className="min-w-0 flex-1">
                                        <span className="mt-1 block text-base font-semibold tracking-tight text-slate-900">
                                            <span
                                                className="mr-2 text-[#6B3A6B]"
                                                aria-hidden="true"
                                            >
                                                {SYMBOL_SECTION}
                                            </span>
                                            <span style={{ fontFamily }}>
                                                {resolveSectionTitle(section)}
                                            </span>
                                            {section.emoji && (
                                                <span className="ml-2" aria-hidden="true">
                                                    {section.emoji}
                                                </span>
                                            )}
                                        </span>
                                    </span>
                                    <span className="flex shrink-0 flex-col items-end gap-1">
                                        <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                                            {expanded ? collapseLabel : expandLabel}
                                        </span>
                                        <ChevronDown
                                            className={cn(
                                                'h-5 w-5 text-[rgba(119,82,98,0.88)] transition-transform duration-200',
                                                expanded && 'rotate-180'
                                            )}
                                            aria-hidden
                                        />
                                    </span>
                                </button>
                            </h3>
                            {expanded ? (
                                <div className="space-y-4 px-4 pb-4 pt-3 text-sm leading-7 text-slate-800 sm:text-base">
                                    {section.summary ? (
                                        <p className="text-slate-700">
                                            <span style={{ fontFamily }}>{section.summary}</span>
                                        </p>
                                    ) : null}
                                    {section.body ? (
                                        <p className="whitespace-pre-line text-slate-800">
                                            <span style={{ fontFamily }}>{section.body}</span>
                                        </p>
                                    ) : null}
                                    {section.trustStatement ? (
                                        <p className="rounded-lg border border-emerald-100 bg-emerald-50/60 px-4 py-3 text-sm text-emerald-900">
                                            <span className="mr-2 font-bold" aria-hidden="true">
                                                {SYMBOL_TRUST}
                                            </span>
                                            <span style={{ fontFamily }}>
                                                {section.trustStatement}
                                            </span>
                                        </p>
                                    ) : null}
                                    {section.bullets.length > 0 ? (
                                        <ul className="space-y-2" role="list">
                                            {section.bullets.map((item, bulletIdx) => (
                                                <li
                                                    key={`${section.id}-b-${bulletIdx}`}
                                                    className="flex items-start gap-2 text-sm text-slate-800"
                                                    style={{ fontFamily }}
                                                >
                                                    <span
                                                        className="mt-0.5 text-xs text-[#8FA0B4]"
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
                                        <StructuredSectionImageCarousel
                                            items={section.media}
                                            sectionTitle={section.title}
                                        />
                                    ) : null}
                                </div>
                            ) : null}
                        </article>
                    </div>
                );
            })}
        </section>
    );
}
