'use client';

import { useState } from 'react';
import Image from 'next/image';
import type { ProcedureFaqModuleData } from '@/features/procedures/faqModule';
import { adminApi } from '@/services/adminApi';
import type { ProcedureSectionEmoji } from '@/services/adminApi/types';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { Film, ImagePlus, Info, Plus, Sparkles, Loader2, Trash2 } from 'lucide-react';
import ProcedureFaqModuleEditor from './ProcedureFaqModuleEditor';
import { useBlockList, nextBlockId, BlockListCard } from './block-list';

/** Luxury typography symbols for premium medical context. */
const SYMBOL_SECTION = '✦';
const SYMBOL_TRUST = '✓';
const SYMBOL_BULLET_FILLED = '●';
const SYMBOL_BULLET_OPEN = '○';

/** Approved emoji accent palette for premium medical use. */
const ALLOWED_EMOJIS: ProcedureSectionEmoji[] = ['🩺', '✨', '🔬', '🛡️'];

export type ProcedureSectionType =
    | 'about'
    | 'indications'
    | 'effects'
    | 'course'
    | 'preparation'
    | 'recovery'
    | 'faq'
    | 'custom';

export interface ProcedureStructuredSectionMedia {
    url: string;
    alt: string;
    type?: 'image' | 'video';
    mimeType?: string;
    posterUrl?: string;
    captions?: Array<{ src: string; srclang: string; label: string; default?: boolean }>;
}

export interface ProcedureStructuredSection {
    id: string;
    key: string;
    type: ProcedureSectionType;
    title: string;
    summary?: string;
    body: string;
    bullets: string[];
    cta: string;
    media: ProcedureStructuredSectionMedia[];
    order: number;
    isCollapsed: boolean;
    faqModule?: ProcedureFaqModuleData | null;
    emoji?: ProcedureSectionEmoji;
    trustStatement?: string;
    openBulletStyle?: boolean;
    seoKeywords?: string[];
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
    /** Saved procedure ID — required to enable video uploads. */
    procedureId?: number;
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
    return {
        id: nextBlockId('section'),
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
        emoji: undefined,
        trustStatement: '',
        openBulletStyle: false,
        seoKeywords: [],
    };
}

function EmojiSelector({
    value,
    onChange,
}: {
    value?: ProcedureSectionEmoji;
    onChange: (v: ProcedureSectionEmoji | undefined) => void;
}) {
    return (
        <div className="flex items-center gap-1" role="group" aria-label="Emoji accent">
            {ALLOWED_EMOJIS.map((emoji) => (
                <button
                    key={emoji}
                    type="button"
                    onClick={() => onChange(value === emoji ? undefined : emoji)}
                    className={`rounded px-1.5 py-0.5 text-sm transition-colors duration-200 ${
                        value === emoji
                            ? 'bg-[#EAF1FB] ring-1 ring-[#1D5394]'
                            : 'hover:bg-[#F4F7FA]'
                    }`}
                    aria-label={`Emoji ${emoji}`}
                    aria-pressed={value === emoji}
                >
                    {emoji}
                </button>
            ))}
        </div>
    );
}

export function buildDefaultProcedureSections(): ProcedureStructuredSection[] {
    return SECTION_PRESETS.map((preset, index) => ({
        ...buildSection(preset.key, preset.type, preset.title),
        order: index,
    }));
}

const SECTION_TYPE_DEFAULT_TITLE: Record<ProcedureSectionType, string> = {
    about: 'About Procedure',
    indications: 'Indications',
    effects: 'Effects',
    course: 'Procedure Course',
    preparation: 'Preparation',
    recovery: 'Recovery',
    faq: 'FAQ',
    custom: 'Custom Section',
};

/** Section heading prefix for admin display. */
const SECTION_HEADING_PREFIX: Record<ProcedureSectionType, string> = {
    about: `${SYMBOL_SECTION} `,
    indications: `${SYMBOL_SECTION} `,
    effects: `${SYMBOL_SECTION} `,
    course: `${SYMBOL_SECTION} `,
    preparation: `${SYMBOL_SECTION} `,
    recovery: `${SYMBOL_SECTION} `,
    faq: '',
    custom: `${SYMBOL_SECTION} `,
};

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
    procedureId,
}: ProcedureStructuredSectionsEditorProps) {
    const sortedSections = [...sections].sort((a, b) => a.order - b.order);
    const [uploadingSectionIds, setUploadingSectionIds] = useState<Record<string, boolean>>({});

    const commit = (next: ProcedureStructuredSection[]) => {
        onChange(next.map((section, index) => ({ ...section, order: index })));
    };

    const {
        updateItem: updateSection,
        removeItem: removeSection,
        duplicateItem: duplicateSection,
        moveItem: moveSection,
    } = useBlockList<ProcedureStructuredSection>({
        items: sortedSections,
        commit,
        cloneItem: (source) => ({
            ...source,
            id: nextBlockId('section'),
            title: `${source.title} Copy`,
            bullets: [...(source.bullets ?? [])],
            media: [...(source.media ?? [])],
            isCollapsed: false,
        }),
    });

    const setSectionUploading = (sectionId: string, uploading: boolean) => {
        setUploadingSectionIds((prev) => ({ ...prev, [sectionId]: uploading }));
    };

    const reorderSectionMedia = (
        sectionId: string,
        fromIndex: number,
        toIndex: number,
        currentMedia: Array<{ url: string; alt: string }>
    ) => {
        if (
            fromIndex < 0 ||
            toIndex < 0 ||
            fromIndex >= currentMedia.length ||
            toIndex >= currentMedia.length ||
            fromIndex === toIndex
        ) {
            return;
        }

        const nextMedia = [...currentMedia];
        const [moved] = nextMedia.splice(fromIndex, 1);
        nextMedia.splice(toIndex, 0, moved);
        updateSection(sectionId, { media: nextMedia });
    };

    const handleMediaUpload = async (sectionId: string, files: FileList | null) => {
        if (!files || files.length === 0) return;
        const selectedFiles = Array.from(files);

        const imageFiles = selectedFiles.filter((f) => f.type.startsWith('image/'));
        const videoFiles = selectedFiles.filter((f) => f.type.startsWith('video/'));

        setSectionUploading(sectionId, true);
        try {
            const newMedia: ProcedureStructuredSectionMedia[] = [];

            // Upload images via the generic images endpoint
            if (imageFiles.length > 0) {
                const uploaded = await adminApi.uploadImages(imageFiles, 'procedures-sections');
                for (const image of uploaded.data ?? []) {
                    newMedia.push({ url: image.url, alt: image.alt_text || '', type: 'image' });
                }
            }

            // Upload videos via the procedure media endpoint (requires saved procedureId)
            if (videoFiles.length > 0) {
                if (!procedureId) {
                    console.warn(
                        '[StructuredSections] Save procedure first to enable video uploads'
                    );
                    alert(
                        'Zapisz zabieg przed przesłaniem wideo. Wideo wymaga istniejącego ID zabiegu.'
                    );
                } else {
                    // Use resumable upload for large videos, direct for smaller ones
                    const CHUNK_SIZE = 5 * 1024 * 1024;
                    for (const videoFile of videoFiles) {
                        if (videoFile.size > 50 * 1024 * 1024) {
                            const totalChunks = Math.ceil(videoFile.size / CHUNK_SIZE);
                            const initRes = await adminApi.initiateProcedureMediaUpload(
                                procedureId,
                                {
                                    mimeType: videoFile.type,
                                    originalName: videoFile.name,
                                    totalBytes: videoFile.size,
                                    totalChunks,
                                    chunkSizeBytes: CHUNK_SIZE,
                                }
                            );
                            const uploadId = initRes.data?.uploadId;
                            if (!uploadId)
                                throw new Error('Could not initiate video upload session');
                            for (let idx = 0; idx < totalChunks; idx++) {
                                const start = idx * CHUNK_SIZE;
                                const end = Math.min(start + CHUNK_SIZE, videoFile.size);
                                await adminApi.uploadProcedureMediaChunk(
                                    procedureId,
                                    uploadId,
                                    idx,
                                    videoFile.slice(start, end)
                                );
                            }
                            const completeRes = await adminApi.completeProcedureMediaUpload(
                                procedureId,
                                uploadId
                            );
                            const asset = completeRes.data;
                            if (asset) {
                                newMedia.push({
                                    url: asset.cdnUrl || asset.url,
                                    alt: asset.originalName || asset.filename || '',
                                    type: 'video',
                                    mimeType: asset.mimeType,
                                    posterUrl: asset.posterUrl ?? undefined,
                                });
                            }
                        } else {
                            const uploadRes = await adminApi.uploadProcedureMedia(procedureId, [
                                videoFile,
                            ]);
                            for (const asset of uploadRes.data ?? []) {
                                newMedia.push({
                                    url: asset.cdnUrl || asset.url,
                                    alt: asset.originalName || asset.filename || '',
                                    type: 'video',
                                    mimeType: asset.mimeType,
                                    posterUrl: asset.posterUrl ?? undefined,
                                });
                            }
                        }
                    }
                }
            }

            if (newMedia.length === 0) return;
            const targetSection = sortedSections.find((section) => section.id === sectionId);
            if (!targetSection) return;
            updateSection(sectionId, {
                media: [...(targetSection.media ?? []), ...newMedia],
            });
        } catch (error) {
            console.error('Failed to upload section media', error);
        } finally {
            setSectionUploading(sectionId, false);
        }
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
                    <BlockListCard
                        key={section.id}
                        index={index}
                        total={sortedSections.length}
                        typeLabel={`${SECTION_HEADING_PREFIX[section.type] ?? ''}${section.type}${section.emoji ? ` ${section.emoji}` : ''}`}
                        collapsed={section.isCollapsed}
                        onCollapseToggle={() =>
                            updateSection(section.id, { isCollapsed: !section.isCollapsed })
                        }
                        onMoveUp={() => moveSection(section.id, 'up')}
                        onMoveDown={() => moveSection(section.id, 'down')}
                        onDuplicate={() => duplicateSection(section.id)}
                        onRemove={() => removeSection(section.id)}
                        headerExtra={
                            <>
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
                                    onChange={(event) => {
                                        const newType =
                                            event.target.value as ProcedureSectionType;
                                        updateSection(section.id, {
                                            type: newType,
                                            title: SECTION_TYPE_DEFAULT_TITLE[newType],
                                        });
                                    }}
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
                                <EmojiSelector
                                    value={section.emoji}
                                    onChange={(emoji) => updateSection(section.id, { emoji })}
                                />
                            </>
                        }
                    >
                        {section.type !== 'faq' && (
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
                                    rows={12}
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
                                {(section.bullets ?? []).length > 0 && (
                                    <label className="flex items-center gap-1.5 text-xs text-[#5A6A7E]">
                                        <input
                                            type="checkbox"
                                            checked={!!section.openBulletStyle}
                                            onChange={(e) =>
                                                updateSection(section.id, {
                                                    openBulletStyle: e.target.checked,
                                                })
                                            }
                                            aria-label="Use open bullet style"
                                        />
                                        {SYMBOL_BULLET_OPEN} Open bullet style (instead of{' '}
                                        {SYMBOL_BULLET_FILLED})
                                    </label>
                                )}
                                <input
                                    aria-label="Section CTA"
                                    value={section.cta || ''}
                                    onChange={(event) =>
                                        updateSection(section.id, { cta: event.target.value })
                                    }
                                    className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm"
                                    placeholder="Optional CTA"
                                />
                                {/* Trust statement */}
                                <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
                                    <span
                                        className="mt-2.5 text-sm font-bold text-emerald-700"
                                        aria-hidden="true"
                                    >
                                        {SYMBOL_TRUST}
                                    </span>
                                    <input
                                        aria-label="Trust statement"
                                        value={section.trustStatement || ''}
                                        onChange={(event) =>
                                            updateSection(section.id, {
                                                trustStatement: event.target.value,
                                            })
                                        }
                                        className="flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-[#2D202C] transition-colors duration-200 ease-in-out focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                                        placeholder="Trust or assurance statement (credibility signalling)"
                                    />
                                </div>
                                {/* SEO Keywords (editor-only) */}
                                <div className="space-y-2 rounded-lg border border-dashed border-amber-300 bg-amber-50/40 p-3">
                                    <p className="text-xs font-medium text-amber-700">
                                        SEO Keywords (editor only — not rendered on public pages)
                                    </p>
                                    <div className="flex flex-wrap gap-1.5">
                                        {(section.seoKeywords ?? []).map((kw, kwIdx) => (
                                            <div key={kwIdx} className="flex items-center gap-1">
                                                <input
                                                    aria-label={`Keyword ${kwIdx + 1}`}
                                                    value={kw}
                                                    onChange={(e) => {
                                                        const next = [
                                                            ...(section.seoKeywords ?? []),
                                                        ];
                                                        next[kwIdx] = e.target.value;
                                                        updateSection(section.id, {
                                                            seoKeywords: next,
                                                        });
                                                    }}
                                                    className="w-48 rounded border border-amber-200 bg-white px-2 py-1 text-xs transition-colors duration-200 ease-in-out focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                                                    placeholder="keyword phrase"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        updateSection(section.id, {
                                                            seoKeywords: (
                                                                section.seoKeywords ?? []
                                                            ).filter((_, i) => i !== kwIdx),
                                                        })
                                                    }
                                                    className="text-amber-500 transition-colors duration-200 hover:text-amber-700"
                                                    aria-label={`Remove keyword ${kwIdx + 1}`}
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateSection(section.id, {
                                                seoKeywords: [...(section.seoKeywords ?? []), ''],
                                            })
                                        }
                                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 transition-colors duration-200 hover:text-amber-900"
                                    >
                                        <Plus className="h-3 w-3" /> Add keyword
                                    </button>
                                </div>
                                <div className="rounded-lg border border-[#D4DCE5] bg-[#F9FBFD] p-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-xs font-medium text-[#5A6A7E]">
                                                Section media
                                            </span>
                                            {!procedureId && (
                                                <span
                                                    className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] text-amber-700"
                                                    title="Save the procedure first to enable video uploads"
                                                >
                                                    <Info className="h-3 w-3" />
                                                    Save to upload video
                                                </span>
                                            )}
                                        </div>
                                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#D4DCE5] bg-white px-2.5 py-1.5 text-xs text-[#2D202C] transition-colors hover:bg-[#F4F7FA]">
                                            {uploadingSectionIds[section.id] ? (
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                            ) : (
                                                <ImagePlus className="h-3.5 w-3.5" />
                                            )}
                                            Upload images{procedureId ? ' & video' : ''}
                                            <input
                                                type="file"
                                                accept={procedureId ? 'image/*,video/*' : 'image/*'}
                                                multiple
                                                className="hidden"
                                                disabled={Boolean(uploadingSectionIds[section.id])}
                                                onChange={(event) => {
                                                    void handleMediaUpload(
                                                        section.id,
                                                        event.target.files
                                                    );
                                                    event.target.value = '';
                                                }}
                                            />
                                        </label>
                                    </div>
                                    {section.media.length > 0 ? (
                                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                            {section.media.map((mediaItem, mediaIndex) => (
                                                <div
                                                    key={`${section.id}-media-admin-${mediaIndex}`}
                                                    draggable
                                                    onDragStart={(event) => {
                                                        event.dataTransfer.setData(
                                                            'text/section-media-from-index',
                                                            String(mediaIndex)
                                                        );
                                                        event.dataTransfer.effectAllowed = 'move';
                                                    }}
                                                    onDragOver={(event) => {
                                                        event.preventDefault();
                                                        event.dataTransfer.dropEffect = 'move';
                                                    }}
                                                    onDrop={(event) => {
                                                        event.preventDefault();
                                                        const rawFromIndex =
                                                            event.dataTransfer.getData(
                                                                'text/section-media-from-index'
                                                            );
                                                        const fromIndex = Number(rawFromIndex);
                                                        if (!Number.isFinite(fromIndex)) return;
                                                        reorderSectionMedia(
                                                            section.id,
                                                            fromIndex,
                                                            mediaIndex,
                                                            section.media
                                                        );
                                                    }}
                                                    className="rounded-lg border border-[#E2E8F0] bg-white p-2"
                                                >
                                                    <div className="relative mb-2 aspect-[4/3] overflow-hidden rounded-md bg-[#EEF2F7]">
                                                        {mediaItem.type === 'video' ? (
                                                            <div className="flex h-full w-full items-center justify-center gap-1.5 bg-[#1A2332] text-xs text-white">
                                                                <Film className="h-4 w-4" />
                                                                <span>Video</span>
                                                            </div>
                                                        ) : (
                                                            <Image
                                                                src={resolveMediaUrl(mediaItem.url)}
                                                                alt={
                                                                    mediaItem.alt ||
                                                                    `${section.title} image ${
                                                                        mediaIndex + 1
                                                                    }`
                                                                }
                                                                fill
                                                                sizes="(max-width: 640px) 100vw, 50vw"
                                                                className="h-full w-full object-cover"
                                                                unoptimized
                                                            />
                                                        )}
                                                    </div>
                                                    <input
                                                        aria-label={`Alt text for section ${
                                                            mediaItem.type === 'video'
                                                                ? 'video'
                                                                : 'image'
                                                        } ${mediaIndex + 1}`}
                                                        value={mediaItem.alt}
                                                        onChange={(event) =>
                                                            updateSection(section.id, {
                                                                media: section.media.map(
                                                                    (entry, entryIndex) =>
                                                                        entryIndex === mediaIndex
                                                                            ? {
                                                                                  ...entry,
                                                                                  alt: event.target
                                                                                      .value,
                                                                              }
                                                                            : entry
                                                                ),
                                                            })
                                                        }
                                                        className="w-full rounded-md border border-[#D4DCE5] px-2 py-1.5 text-xs"
                                                        placeholder={
                                                            mediaItem.type === 'video'
                                                                ? 'Video title / alt (recommended)'
                                                                : 'Image alt text (recommended)'
                                                        }
                                                    />
                                                    <p className="mt-1 text-[11px] text-[#8FA0B4]">
                                                        Drag to reorder
                                                    </p>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateSection(section.id, {
                                                                media: section.media.filter(
                                                                    (_, entryIndex) =>
                                                                        entryIndex !== mediaIndex
                                                                ),
                                                            })
                                                        }
                                                        className="mt-2 text-xs font-medium text-red-600 hover:text-red-700"
                                                    >
                                                        Remove{' '}
                                                        {mediaItem.type === 'video'
                                                            ? 'video'
                                                            : 'image'}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="mt-2 text-xs text-[#7B899A]">
                                            Upload images or videos to display a section media
                                            carousel on the frontend.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {section.type === 'faq' && (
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
                    </BlockListCard>
                ))}
            </div>
        </div>
    );
}
