'use client';

import { useState, useCallback } from 'react';
import { Plus, Trash2, Sparkles } from 'lucide-react';
import {
    SYMBOL_SECTION,
    SYMBOL_SUBSECTION,
    SYMBOL_TRUST,
    SYMBOL_BULLET_FILLED,
    SYMBOL_BULLET_OPEN,
    ALLOWED_EMOJIS,
    type SeoRichBlock,
    type SeoRichContentPack,
    type SeoRichBlockType,
    type AllowedEmoji,
} from '@/features/procedures/seoRichBlocks/types';
import {
    buildDefaultSeoRichContentPack,
    buildEmptySeoRichContentPack,
} from '@/features/procedures/seoRichBlocks/contentPacks';
import { useBlockList, nextBlockId, BlockListCard } from './block-list';

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface ProcedureSeoRichBlocksEditorProps {
    pack: SeoRichContentPack | null;
    locale: 'pl' | 'en' | 'de';
    onChange: (next: SeoRichContentPack) => void;
}

// ---------------------------------------------------------------------------
// Block type menu configuration
// ---------------------------------------------------------------------------

const BLOCK_TYPE_LABELS: Record<SeoRichBlockType, string> = {
    section_heading: `${SYMBOL_SECTION} Section Heading`,
    subsection: `${SYMBOL_SUBSECTION} Subsection`,
    body_paragraph: 'Body Paragraph',
    trust_statement: `${SYMBOL_TRUST} Trust Statement`,
    bullet_list: 'Bullet List',
    keywords_hint: 'SEO Keywords (editor only)',
    spacer: 'Spacer',
};

const BLOCK_TYPE_OPTIONS: SeoRichBlockType[] = [
    'section_heading',
    'subsection',
    'body_paragraph',
    'trust_statement',
    'bullet_list',
    'keywords_hint',
    'spacer',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createEmptyBlock(type: SeoRichBlockType, orderIndex: number): SeoRichBlock {
    const base = { id: nextBlockId('seo-blk'), orderIndex };
    switch (type) {
        case 'section_heading':
            return { ...base, type, heading: '', leadIn: '' };
        case 'subsection':
            return { ...base, type, title: '', body: '' };
        case 'body_paragraph':
            return { ...base, type, content: '' };
        case 'trust_statement':
            return { ...base, type, statement: '' };
        case 'bullet_list':
            return { ...base, type, items: [''], heading: '' };
        case 'keywords_hint':
            return { ...base, type, keywords: [''] };
        case 'spacer':
            return { ...base, type };
    }
}

// ---------------------------------------------------------------------------
// Individual block editors
// ---------------------------------------------------------------------------

function EmojiSelector({
    value,
    onChange,
}: {
    value?: AllowedEmoji;
    onChange: (v: AllowedEmoji | undefined) => void;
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

function SectionHeadingEditor({
    block,
    onUpdate,
}: {
    block: Extract<SeoRichBlock, { type: 'section_heading' }>;
    onUpdate: (u: Partial<typeof block>) => void;
}) {
    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <span className="text-lg font-semibold text-[#6B3A6B]" aria-hidden="true">
                    {SYMBOL_SECTION}
                </span>
                <input
                    aria-label="Section heading"
                    value={block.heading}
                    onChange={(e) => onUpdate({ heading: e.target.value })}
                    className="flex-1 rounded-lg border border-[#D4DCE5] px-3 py-2 text-base font-semibold tracking-tight text-[#1A2332] transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                    placeholder="Section heading (H2)"
                />
                <EmojiSelector value={block.emoji} onChange={(emoji) => onUpdate({ emoji })} />
            </div>
            <input
                aria-label="Section lead-in"
                value={block.leadIn ?? ''}
                onChange={(e) => onUpdate({ leadIn: e.target.value })}
                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm text-[#5A6A7E] transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                placeholder="Optional lead-in sentence"
            />
        </div>
    );
}

function SubsectionEditor({
    block,
    onUpdate,
}: {
    block: Extract<SeoRichBlock, { type: 'subsection' }>;
    onUpdate: (u: Partial<typeof block>) => void;
}) {
    return (
        <div className="space-y-2 pl-4">
            <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-[#CEA277]" aria-hidden="true">
                    {SYMBOL_SUBSECTION}
                </span>
                <input
                    aria-label="Subsection title"
                    value={block.title}
                    onChange={(e) => onUpdate({ title: e.target.value })}
                    className="flex-1 rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm font-medium text-[#1A2332] transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                    placeholder="Subsection title (H3)"
                />
                <EmojiSelector value={block.emoji} onChange={(emoji) => onUpdate({ emoji })} />
            </div>
            <textarea
                aria-label="Subsection body"
                value={block.body}
                onChange={(e) => onUpdate({ body: e.target.value })}
                rows={3}
                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm text-[#2D202C] transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                placeholder="Subsection body content"
            />
        </div>
    );
}

function BodyParagraphEditor({
    block,
    onUpdate,
}: {
    block: Extract<SeoRichBlock, { type: 'body_paragraph' }>;
    onUpdate: (u: Partial<typeof block>) => void;
}) {
    return (
        <div className="space-y-2">
            <textarea
                aria-label="Body paragraph"
                value={block.content}
                onChange={(e) => onUpdate({ content: e.target.value })}
                rows={4}
                className="w-full rounded-lg border border-[#D4DCE5] px-3 py-2 text-sm leading-relaxed text-[#2D202C] transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                placeholder="Write SEO-friendly body copy…"
            />
            <EmojiSelector value={block.emoji} onChange={(emoji) => onUpdate({ emoji })} />
        </div>
    );
}

function TrustStatementEditor({
    block,
    onUpdate,
}: {
    block: Extract<SeoRichBlock, { type: 'trust_statement' }>;
    onUpdate: (u: Partial<typeof block>) => void;
}) {
    return (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
            <span className="mt-0.5 text-sm font-bold text-emerald-700" aria-hidden="true">
                {SYMBOL_TRUST}
            </span>
            <input
                aria-label="Trust statement"
                value={block.statement}
                onChange={(e) => onUpdate({ statement: e.target.value })}
                className="flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-[#2D202C] transition-colors duration-200 ease-in-out focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                placeholder="Trust or assurance statement"
            />
        </div>
    );
}

function BulletListEditor({
    block,
    onUpdate,
}: {
    block: Extract<SeoRichBlock, { type: 'bullet_list' }>;
    onUpdate: (u: Partial<typeof block>) => void;
}) {
    const symbol = block.openStyle ? SYMBOL_BULLET_OPEN : SYMBOL_BULLET_FILLED;

    const addItem = () => onUpdate({ items: [...block.items, ''] });
    const removeItem = (idx: number) =>
        onUpdate({ items: block.items.filter((_, i) => i !== idx) });
    const updateItem = (idx: number, val: string) =>
        onUpdate({ items: block.items.map((item, i) => (i === idx ? val : item)) });

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <input
                    aria-label="List heading"
                    value={block.heading ?? ''}
                    onChange={(e) => onUpdate({ heading: e.target.value })}
                    className="flex-1 rounded-lg border border-[#D4DCE5] px-3 py-1.5 text-xs font-medium text-[#5A6A7E] transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                    placeholder="Optional list heading"
                />
                <label className="flex items-center gap-1 text-xs text-[#5A6A7E]">
                    <input
                        type="checkbox"
                        checked={!!block.openStyle}
                        onChange={(e) => onUpdate({ openStyle: e.target.checked })}
                        aria-label="Use open bullet style"
                    />
                    {SYMBOL_BULLET_OPEN} Open style
                </label>
            </div>
            <div className="space-y-1">
                {block.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                        <span className="text-xs text-[#8FA0B4]" aria-hidden="true">
                            {symbol}
                        </span>
                        <input
                            aria-label={`Bullet item ${idx + 1}`}
                            value={item}
                            onChange={(e) => updateItem(idx, e.target.value)}
                            className="flex-1 rounded-lg border border-[#D4DCE5] px-2 py-1.5 text-sm transition-colors duration-200 ease-in-out focus:border-[#1D5394] focus:outline-none focus:ring-1 focus:ring-[#1D5394]"
                            placeholder="Bullet item"
                        />
                        <button
                            type="button"
                            onClick={() => removeItem(idx)}
                            className="rounded p-1 text-red-400 transition-colors duration-200 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Remove bullet ${idx + 1}`}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>
            <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D5394] transition-colors duration-200 hover:text-[#164079]"
            >
                <Plus className="h-3 w-3" /> Add bullet
            </button>
        </div>
    );
}

function KeywordsHintEditor({
    block,
    onUpdate,
}: {
    block: Extract<SeoRichBlock, { type: 'keywords_hint' }>;
    onUpdate: (u: Partial<typeof block>) => void;
}) {
    const addKw = () => onUpdate({ keywords: [...block.keywords, ''] });
    const removeKw = (idx: number) =>
        onUpdate({ keywords: block.keywords.filter((_, i) => i !== idx) });
    const updateKw = (idx: number, val: string) =>
        onUpdate({ keywords: block.keywords.map((kw, i) => (i === idx ? val : kw)) });

    return (
        <div className="space-y-2 rounded-lg border border-dashed border-amber-300 bg-amber-50/40 p-3">
            <p className="text-xs font-medium text-amber-700">
                SEO Keywords (editor only — not rendered on public pages)
            </p>
            <div className="flex flex-wrap gap-1.5">
                {block.keywords.map((kw, idx) => (
                    <div key={idx} className="flex items-center gap-1">
                        <input
                            aria-label={`Keyword ${idx + 1}`}
                            value={kw}
                            onChange={(e) => updateKw(idx, e.target.value)}
                            className="w-48 rounded border border-amber-200 bg-white px-2 py-1 text-xs transition-colors duration-200 ease-in-out focus:border-amber-500 focus:outline-none focus:ring-1 focus:ring-amber-500"
                            placeholder="keyword phrase"
                        />
                        <button
                            type="button"
                            onClick={() => removeKw(idx)}
                            className="text-amber-500 transition-colors duration-200 hover:text-amber-700"
                            aria-label={`Remove keyword ${idx + 1}`}
                        >
                            <Trash2 className="h-3 w-3" />
                        </button>
                    </div>
                ))}
            </div>
            <button
                type="button"
                onClick={addKw}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 transition-colors duration-200 hover:text-amber-900"
            >
                <Plus className="h-3 w-3" /> Add keyword
            </button>
        </div>
    );
}

function SpacerEditor() {
    return (
        <div
            className="flex items-center justify-center rounded-lg border border-dashed border-[#D4DCE5] py-3 text-xs text-[#8FA0B4]"
            aria-label="Visual spacer block"
        >
            — spacer —
        </div>
    );
}

// ---------------------------------------------------------------------------
// Block content renderer (renders type-specific sub-editor)
// ---------------------------------------------------------------------------

function SeoBlockContent({
    block,
    onUpdate,
}: {
    block: SeoRichBlock;
    onUpdate: (u: Partial<SeoRichBlock>) => void;
}) {
    switch (block.type) {
        case 'section_heading':
            return <SectionHeadingEditor block={block} onUpdate={onUpdate} />;
        case 'subsection':
            return <SubsectionEditor block={block} onUpdate={onUpdate} />;
        case 'body_paragraph':
            return <BodyParagraphEditor block={block} onUpdate={onUpdate} />;
        case 'trust_statement':
            return <TrustStatementEditor block={block} onUpdate={onUpdate} />;
        case 'bullet_list':
            return <BulletListEditor block={block} onUpdate={onUpdate} />;
        case 'keywords_hint':
            return <KeywordsHintEditor block={block} onUpdate={onUpdate} />;
        case 'spacer':
            return <SpacerEditor />;
    }
}

// ---------------------------------------------------------------------------
// Main editor
// ---------------------------------------------------------------------------

export default function ProcedureSeoRichBlocksEditor({
    pack,
    locale,
    onChange,
}: ProcedureSeoRichBlocksEditorProps) {
    const [addMenuOpen, setAddMenuOpen] = useState(false);

    const currentPack = pack ?? buildEmptySeoRichContentPack(locale);
    const blocks = [...currentPack.blocks].sort((a, b) => a.orderIndex - b.orderIndex);

    const commit = useCallback(
        (nextBlocks: SeoRichBlock[]) => {
            const reindexed = nextBlocks.map((b, i) => ({ ...b, orderIndex: i }));
            onChange({
                ...currentPack,
                version: currentPack.version + 1,
                blocks: reindexed,
            });
        },
        [currentPack, onChange]
    );

    const { updateItem, removeItem, duplicateItem, moveItem, appendItem } =
        useBlockList<SeoRichBlock>({
            items: blocks,
            commit,
            cloneItem: (source) => ({ ...source, id: nextBlockId('seo-blk') }),
        });

    const addBlock = useCallback(
        (type: SeoRichBlockType) => {
            appendItem(createEmptyBlock(type, blocks.length));
            setAddMenuOpen(false);
        },
        [appendItem, blocks.length]
    );

    const loadDefaultPack = useCallback(() => {
        const defaultPack = buildDefaultSeoRichContentPack(locale);
        onChange(defaultPack);
    }, [locale, onChange]);

    return (
        <section className="space-y-4" aria-label="SEO Rich Content Blocks">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                    <button
                        type="button"
                        onClick={() => setAddMenuOpen((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#D4DCE5] bg-white px-3 py-1.5 text-xs text-[#2D202C] transition-colors duration-200 hover:bg-[#F4F7FA]"
                        aria-expanded={addMenuOpen}
                        aria-haspopup="true"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Add Block
                    </button>
                    {addMenuOpen && (
                        <div
                            className="absolute left-0 top-full z-20 mt-1 min-w-[220px] rounded-lg border border-[#E2E8F0] bg-white py-1 shadow-lg"
                            role="menu"
                        >
                            {BLOCK_TYPE_OPTIONS.map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    role="menuitem"
                                    onClick={() => addBlock(type)}
                                    className="block w-full px-3 py-2 text-left text-xs text-[#2D202C] transition-colors duration-200 hover:bg-[#F4F7FA]"
                                >
                                    {BLOCK_TYPE_LABELS[type]}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <button
                    type="button"
                    onClick={loadDefaultPack}
                    className="inline-flex items-center gap-1 rounded-full border border-[#CEA277]/40 bg-[#FFF9F2] px-3 py-1.5 text-xs text-[#2D202C] transition-colors duration-200 hover:bg-[#FEF1E1]"
                >
                    <Sparkles className="h-3.5 w-3.5" />
                    Load Premium Template
                </button>

                {blocks.length > 0 && (
                    <span className="text-xs text-[#8FA0B4]">
                        {blocks.length} block{blocks.length !== 1 ? 's' : ''} · v
                        {currentPack.version}
                    </span>
                )}
            </div>

            {/* Empty state */}
            {blocks.length === 0 && (
                <div className="rounded-lg border border-dashed border-[#D4DCE5] bg-[#FAFCFE] p-6 text-center text-sm text-[#5A6A7E]">
                    <p className="mb-2">No SEO rich content blocks yet.</p>
                    <p className="text-xs text-[#8FA0B4]">
                        Add individual blocks or load the premium medical template to get started.
                    </p>
                </div>
            )}

            {/* Block list */}
            <div className="space-y-3">
                {blocks.map((block, index) => (
                    <BlockListCard
                        key={block.id}
                        index={index}
                        total={blocks.length}
                        typeLabel={BLOCK_TYPE_LABELS[block.type]}
                        onMoveUp={() => moveItem(block.id, 'up')}
                        onMoveDown={() => moveItem(block.id, 'down')}
                        onDuplicate={() => duplicateItem(block.id)}
                        onRemove={() => removeItem(block.id)}
                    >
                        <SeoBlockContent block={block} onUpdate={(u) => updateItem(block.id, u)} />
                    </BlockListCard>
                ))}
            </div>
        </section>
    );
}
