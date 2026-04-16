'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import SmartImage from '@/components/images/SmartImage';
import { cn } from '@/design-system/utils/cn';
import type { TreatmentStructuredSection } from '@/features/procedures/utils/treatmentStructuredSections';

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
                                            <span style={{ fontFamily }}>
                                                {resolveSectionTitle(section)}
                                            </span>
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
                                    {section.bullets.length > 0 ? (
                                        <ul className="space-y-2">
                                            {section.bullets.map((item, bulletIdx) => (
                                                <li
                                                    key={`${section.id}-b-${bulletIdx}`}
                                                    style={{ fontFamily }}
                                                >
                                                    • {item}
                                                </li>
                                            ))}
                                        </ul>
                                    ) : null}
                                    {section.media.length > 0 ? (
                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            {section.media.map((m, idx) => (
                                                <div
                                                    key={`${section.id}-media-${idx}`}
                                                    className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/60"
                                                >
                                                    <SmartImage
                                                        src={m.url}
                                                        alt={m.alt || section.title}
                                                        fill
                                                        sizes="(max-width: 640px) 100vw, 50vw"
                                                        className="object-cover"
                                                    />
                                                </div>
                                            ))}
                                        </div>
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
