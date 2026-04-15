'use client';

import type { ProcedureFaqModuleData } from '@/features/procedures/faqModule';
import {
    GripVertical,
    Plus,
    Copy,
    Trash2,
    ChevronDown,
    ChevronUp,
    Sparkles,
    Loader2,
} from 'lucide-react';
import ProcedureFaqModuleEditor from './ProcedureFaqModuleEditor';

export type ProcedureSectionType =
    | 'about'
    | 'indications'
    | 'effects'
    | 'course'
    | 'preparation'
    | 'recovery'
    | 'faq'
    | 'custom';

export interface ProcedureStructuredSection {
    id: string;
    key: string;
    type: ProcedureSectionType;
    title: string;
    summary?: string;
    body: string;
    bullets: string[];
    cta: string;
    media: Array<{ url: string; alt: string }>;
    order: number;
    isCollapsed: boolean;
    faqModule?: ProcedureFaqModuleData | null;
}

interface ProcedureStructuredSectionsEditorProps {
    /** When missing (e.g. older drafts), defaults to an empty list. */
    sections?: ProcedureStructuredSection[];
    locale: 'pl' | 'en' | 'de';
    pageTopic: string;
    targetPagePath: string;
    onChange: (next: ProcedureStructuredSection[]) => void;
    onGenerateSection?: (section: ProcedureStructuredSection) => void | Promise<void>;
    onGenerateFaqs?: (section: ProcedureStructuredSection) => void | Promise<void>;
    generatingSectionId?: string | null;
    generatingFaqSectionId?: string | null;
}

const SECTION_PRESETS: Array<{
    key: string;
    type: ProcedureSectionType;
    title: string;
}> = [
    { key: 'about_procedure', type: 'about', title: 'About Procedure' },
    { key: 'indications', type: 'indications', title: 'Indications' },
    { key: 'effects', type: 'effects', title: 'Effects' },
    { key: 'procedure_course', type: 'course', title: 'Procedure Course' },
    { key: 'preparation_for_procedure', type: 'preparation', title: 'Preparation' },
    { key: 'convalescence', type: 'recovery', title: 'Recovery' },
    { key: 'faq', type: 'faq', title: 'FAQ' },
];

function buildSection(
    key: string,
    type: ProcedureSectionType,
    title: string
): ProcedureStructuredSection {
    const idSuffix = Math.random().toString(36).slice(2, 8);
    return {
        id: `section-${Date.now()}-${idSuffix}`,
        key,
        type,
        title,
        summary: '',
        body: '',
        bullets: [],
        cta: '',
        media: [],
        order: 0,
        isCollapsed: false,
    };
}

export function buildDefaultProcedureSections(): ProcedureStructuredSection[] {
    return SECTION_PRESETS.map((preset, index) => ({
        ...buildSection(preset.key, preset.type, preset.title),
        order: index,
    }));
}

export default function ProcedureStructuredSectionsEditor({
    sections = [],
    locale,
    pageTopic,
    targetPagePath,
    onChange,
    onGenerateSection,
    onGenerateFaqs,
    generatingSectionId = null,
    generatingFaqSectionId = null,
}: ProcedureStructuredSectionsEditorProps) {
    const sortedSections = [...sections].sort((a, b) => a.order - b.order);

    const commit = (next: ProcedureStructuredSection[]) => {
        onChange(next.map((section, index) => ({ ...section, order: index })));
    };

    const updateSection = (id: string, updates: Partial<ProcedureStructuredSection>) => {
        commit(
            sortedSections.map((section) =>
                section.id === id ? { ...section, ...updates } : section
            )
        );
    };

    const removeSection = (id: string) => {
        commit(sortedSections.filter((section) => section.id !== id));
    };

    const duplicateSection = (id: string) => {
        const source = sortedSections.find((section) => section.id === id);
        if (!source) return;

        const clone: ProcedureStructuredSection = {
            ...source,
            id: `section-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            title: `${source.title} Copy`,
            isCollapsed: false,
        };

        const index = sortedSections.findIndex((section) => section.id === id);
        const next = [...sortedSections];
        next.splice(index + 1, 0, clone);
        commit(next);
    };

    const moveSection = (id: string, direction: 'up' | 'down') => {
        const index = sortedSections.findIndex((section) => section.id === id);
        if (index === -1) return;
        const target = direction === 'up' ? index - 1 : index + 1;
        if (target < 0 || target >= sortedSections.length) return;

        const next = [...sortedSections];
        const [item] = next.splice(index, 1);
        next.splice(target, 0, item);
        commit(next);
    };

    const addSectionFromPreset = (presetKey: string) => {
        const preset = SECTION_PRESETS.find((entry) => entry.key === presetKey);
        if (!preset) return;
        commit([...sortedSections, buildSection(preset.key, preset.type, preset.title)]);
    };

    const addCustomSection = () => {
        commit([...sortedSections, buildSection('custom', 'custom', 'Custom Section')]);
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                {SECTION_PRESETS.map((preset) => (
                    <button
                        key={preset.key}
                        type="button"
                        onClick={() => addSectionFromPreset(preset.key)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D4DCE5] bg-white px-3 py-1.5 text-xs text-[#2D202C] transition-colors hover:bg-[#F4F7FA]"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Add {preset.title}
                    </button>
                ))}
                <button
                    type="button"
                    onClick={addCustomSection}
                    className="inline-flex items-center gap-1 rounded-full border border-[#CEA277]/40 bg-[#FFF9F2] px-3 py-1.5 text-xs text-[#2D202C] transition-colors hover:bg-[#FEF1E1]"
                >
                    <Plus className="h-3.5 w-3.5" />
                    Add Custom
                </button>
            </div>

            {sortedSections.length === 0 && (
                <div className="rounded-lg border border-dashed border-[#D4DCE5] bg-[#FAFCFE] p-4 text-sm text-[#5A6A7E]">
                    No sections yet. Add a preset to avoid blank-page content.
                </div>
            )}

            <div className="space-y-3">
                {sortedSections.map((section, index) => (
                    <article
                        key={section.id}
                        className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm"
                    >
                        <div className="mb-3 flex items-center gap-2">
                            <GripVertical className="h-4 w-4 text-[#8FA0B4]" />
                            <span className="rounded-full bg-[#EAF1FB] px-2 py-0.5 text-xs font-semibold text-[#1D5394]">
                                {index + 1}
                            </span>
                            <input
                                aria-label="Section title"
                                value={section.title}
                                onChange={(event) =>
                                    updateSection(section.id, { title: event.target.value })
                                }
                                className="flex-1 rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                placeholder="Section title"
                            />
                            <select
                                aria-label="Section type"
                                value={section.type}
                                onChange={(event) =>
                                    updateSection(section.id, {
                                        type: event.target.value as ProcedureSectionType,
                                    })
                                }
                                className="rounded-lg border border-[#D4DCE5] px-2 py-2 text-xs"
                            >
                                <option value="about">About</option>
                                <option value="indications">Indications</option>
                                <option value="effects">Effects</option>
                                <option value="course">Course</option>
                                <option value="preparation">Preparation</option>
                                <option value="recovery">Recovery</option>
                                <option value="faq">FAQ</option>
                                <option value="custom">Custom</option>
                            </select>
                            {onGenerateSection && section.type !== 'faq' && (
                                <button
                                    type="button"
                                    onClick={() => onGenerateSection(section)}
                                    disabled={generatingSectionId === section.id}
                                    className="inline-flex items-center gap-1 rounded-lg border border-[#D4DCE5] bg-[#F8FBFF] px-2 py-2 text-xs text-[#1D5394] disabled:cursor-not-allowed disabled:opacity-60"
                                    aria-label="Generate section with AI"
                                >
                                    {generatingSectionId === section.id ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                        <Sparkles className="h-4 w-4" />
                                    )}
                                    <span>Generate</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => moveSection(section.id, 'up')}
                                className="rounded-lg border border-[#D4DCE5] px-2 py-2 text-xs"
                                aria-label="Move section up"
                            >
                                <ChevronUp className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => moveSection(section.id, 'down')}
                                className="rounded-lg border border-[#D4DCE5] px-2 py-2 text-xs"
                                aria-label="Move section down"
                            >
                                <ChevronDown className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => duplicateSection(section.id)}
                                className="rounded-lg border border-[#D4DCE5] px-2 py-2 text-xs"
                                aria-label="Duplicate section"
                            >
                                <Copy className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => removeSection(section.id)}
                                className="rounded-lg border border-red-200 bg-red-50 px-2 py-2 text-xs text-red-700"
                                aria-label="Remove section"
                            >
                                <Trash2 className="h-4 w-4" />
                            </button>
                        </div>

                        {!section.isCollapsed && section.type !== 'faq' && (
                            <div className="space-y-3">
                                <input
                                    aria-label="Section summary"
                                    value={section.summary || ''}
                                    onChange={(event) =>
                                        updateSection(section.id, { summary: event.target.value })
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Short summary for AI outline and generation"
                                />
                                <textarea
                                    aria-label="Section body"
                                    value={section.body || ''}
                                    onChange={(event) =>
                                        updateSection(section.id, { body: event.target.value })
                                    }
                                    rows={5}
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Write section content"
                                />
                                <input
                                    aria-label="Section bullets"
                                    value={(section.bullets ?? []).join('; ')}
                                    onChange={(event) =>
                                        updateSection(section.id, {
                                            bullets: event.target.value
                                                .split(';')
                                                .map((entry) => entry.trim())
                                                .filter(Boolean),
                                        })
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Bullets separated with ;"
                                />
                                <input
                                    aria-label="Section CTA"
                                    value={section.cta || ''}
                                    onChange={(event) =>
                                        updateSection(section.id, { cta: event.target.value })
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Optional CTA"
                                />
                            </div>
                        )}

                        {!section.isCollapsed && section.type === 'faq' && (
                            <ProcedureFaqModuleEditor
                                section={section}
                                locale={locale}
                                pageTopic={pageTopic}
                                targetPagePath={targetPagePath}
                                onChange={(updates) => updateSection(section.id, updates)}
                                onGenerateFaqs={
                                    onGenerateFaqs ? () => onGenerateFaqs(section) : undefined
                                }
                                generating={generatingFaqSectionId === section.id}
                            />
                        )}

                        <div className="mt-3 flex justify-end">
                            <button
                                type="button"
                                onClick={() =>
                                    updateSection(section.id, { isCollapsed: !section.isCollapsed })
                                }
                                className="text-xs font-medium text-[#1D5394]"
                            >
                                {section.isCollapsed ? 'Expand section' : 'Collapse section'}
                            </button>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}
