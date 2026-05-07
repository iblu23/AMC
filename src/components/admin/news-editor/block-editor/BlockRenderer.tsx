'use client';

import React, { useCallback, useRef, useState } from 'react';
import Image from 'next/image';
import { Upload, X } from 'lucide-react';
import EditableContent from './EditableContent';
import {
    INFO_BOX_ICONS,
    INFO_BOX_LABELS,
    type EditorBlock,
    type ParagraphBlock,
    type HeadingBlock,
    type ImageBlock,
    type QuoteBlock,
    type ListBlock,
    type TableBlock,
    type InfoBoxBlock,
    type EmbedBlock,
    type CodeBlock,
} from './types';

interface BlockRendererProps {
    block: EditorBlock;
    isActive: boolean;
    onContentChange: (content: string) => void;
    onBlockUpdate: (updates: Partial<EditorBlock>) => void;
    onFocus: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
}

function ParagraphRenderer({
    block,
    onContentChange,
    onFocus,
    onKeyDown,
}: {
    block: ParagraphBlock;
    onContentChange: (content: string) => void;
    onFocus: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
}) {
    return (
        <EditableContent
            html={block.content}
            onChange={onContentChange}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            className="text-base leading-relaxed text-[#1A2332] min-h-[1.5em] empty:before:content-[attr(data-placeholder)] empty:before:text-[#B8C4D0] empty:before:pointer-events-none"
            placeholder="Type something…"
            aria-label="Paragraph text"
            tagName="p"
        />
    );
}

function HeadingRenderer({
    block,
    onContentChange,
    onFocus,
    onKeyDown,
}: {
    block: HeadingBlock;
    onContentChange: (content: string) => void;
    onFocus: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
}) {
    const sizeClasses: Record<number, string> = {
        2: 'text-2xl font-bold',
        3: 'text-xl font-semibold',
        4: 'text-lg font-medium',
    };

    return (
        <EditableContent
            html={block.content}
            onChange={onContentChange}
            onFocus={onFocus}
            onKeyDown={onKeyDown}
            className={`${sizeClasses[block.level] ?? sizeClasses[2]} text-[#1A2332] min-h-[1.2em] empty:before:content-[attr(data-placeholder)] empty:before:text-[#B8C4D0] empty:before:pointer-events-none tracking-tight`}
            placeholder={`Heading ${block.level}`}
            aria-label={`Heading level ${block.level}`}
        />
    );
}

function ImageRenderer({
    block,
    isActive,
    onBlockUpdate,
}: {
    block: ImageBlock;
    isActive: boolean;
    onBlockUpdate: (updates: Partial<ImageBlock>) => void;
}) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);

    const handleFileSelect = useCallback(
        async (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (!file) return;

            setUploading(true);
            try {
                const formData = new FormData();
                formData.append('image', file);
                formData.append('category', 'news');
                const res = await fetch('/api/images/upload', {
                    method: 'POST',
                    body: formData,
                });
                if (res.ok) {
                    const data = await res.json();
                    onBlockUpdate({
                        src: data.data?.url ?? data.url ?? '',
                        alt: file.name.replace(/\.\w+$/, ''),
                    });
                }
            } finally {
                setUploading(false);
            }
        },
        [onBlockUpdate]
    );

    if (!block.src) {
        return (
            <div className="border-2 border-dashed border-[#D0D8E2] rounded-lg p-8 text-center hover:border-[#1D5394]/40 transition-colors">
                <Upload size={32} className="mx-auto text-[#B8C4D0] mb-3" />
                <p className="text-sm text-[#5A6A7E] mb-2">Click to upload an image</p>
                <p className="text-xs text-[#8FA0B4]">or paste an image URL below</p>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    className="hidden"
                />
                <div className="flex gap-2 mt-4 max-w-md mx-auto">
                    <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading}
                        className="flex-1 px-4 py-2 bg-[#1D5394] text-white rounded-lg text-sm hover:bg-[#174680] transition-colors disabled:opacity-50"
                    >
                        {uploading ? 'Uploading…' : 'Upload'}
                    </button>
                    <input
                        type="text"
                        placeholder="https://…"
                        value={block.src}
                        onChange={(e) => onBlockUpdate({ src: e.target.value })}
                        className="flex-1 px-3 py-2 text-sm border border-[#E2E6EA] rounded-lg focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none"
                    />
                </div>
            </div>
        );
    }

    return (
        <figure className="relative">
            <div className="relative rounded-lg overflow-hidden">
                <Image
                    src={block.src}
                    alt={block.alt || 'Article image'}
                    width={800}
                    height={450}
                    className="w-full h-auto object-cover"
                    unoptimized
                />
                {isActive && (
                    <button
                        type="button"
                        onClick={() => onBlockUpdate({ src: '' })}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 shadow-lg transition-colors"
                        title="Remove image"
                        aria-label="Remove image"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>
            {isActive && (
                <div className="mt-2 space-y-2">
                    <input
                        type="text"
                        value={block.alt}
                        onChange={(e) => onBlockUpdate({ alt: e.target.value })}
                        placeholder="Alt text (describe the image)"
                        className="w-full px-3 py-1.5 text-sm border border-[#E2E6EA] rounded-lg focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none"
                    />
                    <input
                        type="text"
                        value={block.caption}
                        onChange={(e) => onBlockUpdate({ caption: e.target.value })}
                        placeholder="Caption (optional)"
                        className="w-full px-3 py-1.5 text-sm border border-[#E2E6EA] rounded-lg focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none"
                    />
                </div>
            )}
            {!isActive && block.caption && (
                <figcaption className="mt-2 text-sm text-[#5A6A7E] text-center italic">
                    {block.caption}
                </figcaption>
            )}
        </figure>
    );
}

function QuoteRenderer({
    block,
    isActive,
    onContentChange,
    onBlockUpdate,
    onFocus,
    onKeyDown,
}: {
    block: QuoteBlock;
    isActive: boolean;
    onContentChange: (content: string) => void;
    onBlockUpdate: (updates: Partial<QuoteBlock>) => void;
    onFocus: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
}) {
    return (
        <blockquote className="border-l-4 border-[#cea277] pl-4 py-2">
            <EditableContent
                html={block.content}
                onChange={onContentChange}
                onFocus={onFocus}
                onKeyDown={onKeyDown}
                className="text-base italic text-[#2d202c] min-h-[1.5em] empty:before:content-[attr(data-placeholder)] empty:before:text-[#B8C4D0] empty:before:pointer-events-none empty:before:not-italic"
                placeholder="Quote text…"
                aria-label="Quote text"
            />
            {isActive && (
                <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-[#8FA0B4]">—</span>
                    <input
                        type="text"
                        value={block.citation}
                        onChange={(e) => onBlockUpdate({ citation: e.target.value })}
                        placeholder="Attribution (e.g., Dr. Name, Specialist)"
                        className="flex-1 px-2 py-1 text-xs border border-[#E2E6EA] rounded focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none"
                    />
                    <label className="flex items-center gap-1.5 text-xs text-[#5A6A7E]">
                        <input
                            type="checkbox"
                            checked={block.isExpert ?? false}
                            onChange={(e) => onBlockUpdate({ isExpert: e.target.checked })}
                            className="rounded border-[#D0D8E2]"
                        />
                        Expert
                    </label>
                </div>
            )}
            {!isActive && block.citation && (
                <cite className="block mt-1 text-sm text-[#5A6A7E] not-italic">
                    — {block.citation}
                </cite>
            )}
        </blockquote>
    );
}

function ListRenderer({
    block,
    isActive,
    onBlockUpdate,
    onFocus,
}: {
    block: ListBlock;
    isActive: boolean;
    onBlockUpdate: (updates: Partial<ListBlock>) => void;
    onFocus: () => void;
}) {
    const Tag = block.style === 'ordered' ? 'ol' : 'ul';

    const updateItem = useCallback(
        (index: number, value: string) => {
            const newItems = [...block.items];
            newItems[index] = value;
            onBlockUpdate({ items: newItems });
        },
        [block.items, onBlockUpdate]
    );

    const addItem = useCallback(() => {
        onBlockUpdate({ items: [...block.items, ''] });
    }, [block.items, onBlockUpdate]);

    const removeItem = useCallback(
        (index: number) => {
            if (block.items.length <= 1) return;
            onBlockUpdate({ items: block.items.filter((_, i) => i !== index) });
        },
        [block.items, onBlockUpdate]
    );

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent, index: number) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                const newItems = [...block.items];
                newItems.splice(index + 1, 0, '');
                onBlockUpdate({ items: newItems });
            }
            if (e.key === 'Backspace' && block.items[index] === '' && block.items.length > 1) {
                e.preventDefault();
                removeItem(index);
            }
        },
        [block.items, onBlockUpdate, removeItem]
    );

    return (
        <div onClick={onFocus}>
            {isActive && (
                <div className="flex gap-1 mb-2">
                    <button
                        type="button"
                        onClick={() => onBlockUpdate({ style: 'unordered' })}
                        className={`px-2 py-0.5 text-xs rounded ${
                            block.style === 'unordered'
                                ? 'bg-[#1D5394] text-white'
                                : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E2E8EF]'
                        } transition-colors`}
                    >
                        Bullet
                    </button>
                    <button
                        type="button"
                        onClick={() => onBlockUpdate({ style: 'ordered' })}
                        className={`px-2 py-0.5 text-xs rounded ${
                            block.style === 'ordered'
                                ? 'bg-[#1D5394] text-white'
                                : 'bg-[#F0F4F8] text-[#5A6A7E] hover:bg-[#E2E8EF]'
                        } transition-colors`}
                    >
                        Numbered
                    </button>
                </div>
            )}
            <Tag
                className={`space-y-1 ${block.style === 'ordered' ? 'list-decimal' : 'list-disc'} list-inside`}
            >
                {block.items.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-1 group/item">
                        {isActive ? (
                            <>
                                <input
                                    type="text"
                                    value={item}
                                    onChange={(e) => updateItem(idx, e.target.value)}
                                    onKeyDown={(e) => handleKeyDown(e, idx)}
                                    placeholder="List item…"
                                    className="flex-1 px-1 py-0.5 text-sm bg-transparent border-b border-transparent focus:border-[#D0D8E2] focus:outline-none"
                                />
                                {block.items.length > 1 && (
                                    <button
                                        type="button"
                                        onClick={() => removeItem(idx)}
                                        className="opacity-0 group-hover/item:opacity-100 p-0.5 text-[#B8C4D0] hover:text-red-500 transition-all"
                                        aria-label="Remove item"
                                    >
                                        <X size={12} />
                                    </button>
                                )}
                            </>
                        ) : (
                            <span
                                className="text-sm text-[#1A2332]"
                                dangerouslySetInnerHTML={{ __html: item }}
                            />
                        )}
                    </li>
                ))}
            </Tag>
            {isActive && (
                <button
                    type="button"
                    onClick={addItem}
                    className="mt-1 text-xs text-[#1D5394] hover:underline"
                >
                    + Add item
                </button>
            )}
        </div>
    );
}

function TableRenderer({
    block,
    isActive,
    onBlockUpdate,
    onFocus,
}: {
    block: TableBlock;
    isActive: boolean;
    onBlockUpdate: (updates: Partial<TableBlock>) => void;
    onFocus: () => void;
}) {
    const updateHeader = useCallback(
        (index: number, value: string) => {
            const newHeaders = [...block.headers];
            newHeaders[index] = value;
            onBlockUpdate({ headers: newHeaders });
        },
        [block.headers, onBlockUpdate]
    );

    const updateCell = useCallback(
        (rowIdx: number, colIdx: number, value: string) => {
            const newRows = block.rows.map((row) => [...row]);
            newRows[rowIdx][colIdx] = value;
            onBlockUpdate({ rows: newRows });
        },
        [block.rows, onBlockUpdate]
    );

    const addRow = useCallback(() => {
        const newRow = Array(block.headers.length).fill('');
        onBlockUpdate({ rows: [...block.rows, newRow] });
    }, [block.headers.length, block.rows, onBlockUpdate]);

    const addColumn = useCallback(() => {
        onBlockUpdate({
            headers: [...block.headers, `Column ${block.headers.length + 1}`],
            rows: block.rows.map((row) => [...row, '']),
        });
    }, [block.headers, block.rows, onBlockUpdate]);

    const removeRow = useCallback(
        (idx: number) => {
            if (block.rows.length <= 1) return;
            onBlockUpdate({ rows: block.rows.filter((_, i) => i !== idx) });
        },
        [block.rows, onBlockUpdate]
    );

    const removeColumn = useCallback(
        (idx: number) => {
            if (block.headers.length <= 1) return;
            onBlockUpdate({
                headers: block.headers.filter((_, i) => i !== idx),
                rows: block.rows.map((row) => row.filter((_, i) => i !== idx)),
            });
        },
        [block.headers, block.rows, onBlockUpdate]
    );

    return (
        <div className="overflow-x-auto" onClick={onFocus}>
            <table className="w-full border-collapse text-sm">
                <thead>
                    <tr>
                        {block.headers.map((header, idx) => (
                            <th
                                key={idx}
                                className="border border-[#E2E6EA] bg-[#F8F9FA] px-3 py-2 text-left font-semibold text-[#1A2332]"
                            >
                                {isActive ? (
                                    <div className="flex items-center gap-1">
                                        <input
                                            type="text"
                                            value={header}
                                            onChange={(e) => updateHeader(idx, e.target.value)}
                                            className="flex-1 bg-transparent font-semibold focus:outline-none"
                                        />
                                        {block.headers.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => removeColumn(idx)}
                                                className="text-[#B8C4D0] hover:text-red-500"
                                                aria-label="Remove column"
                                            >
                                                <X size={12} />
                                            </button>
                                        )}
                                    </div>
                                ) : (
                                    header
                                )}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {block.rows.map((row, rowIdx) => (
                        <tr key={rowIdx}>
                            {row.map((cell, colIdx) => (
                                <td
                                    key={colIdx}
                                    className="border border-[#E2E6EA] px-3 py-2 text-[#1A2332]"
                                >
                                    {isActive ? (
                                        <input
                                            type="text"
                                            value={cell}
                                            onChange={(e) =>
                                                updateCell(rowIdx, colIdx, e.target.value)
                                            }
                                            className="w-full bg-transparent focus:outline-none"
                                        />
                                    ) : (
                                        cell
                                    )}
                                </td>
                            ))}
                            {isActive && block.rows.length > 1 && (
                                <td className="border-0 w-6">
                                    <button
                                        type="button"
                                        onClick={() => removeRow(rowIdx)}
                                        className="text-[#B8C4D0] hover:text-red-500"
                                        aria-label="Remove row"
                                    >
                                        <X size={12} />
                                    </button>
                                </td>
                            )}
                        </tr>
                    ))}
                </tbody>
            </table>
            {isActive && (
                <div className="flex gap-2 mt-2">
                    <button
                        type="button"
                        onClick={addRow}
                        className="text-xs text-[#1D5394] hover:underline"
                    >
                        + Add row
                    </button>
                    <button
                        type="button"
                        onClick={addColumn}
                        className="text-xs text-[#1D5394] hover:underline"
                    >
                        + Add column
                    </button>
                </div>
            )}
        </div>
    );
}

function DividerRenderer() {
    return <hr className="border-t-2 border-[#E8ECF0] my-4" />;
}

function InfoBoxRenderer({
    block,
    isActive,
    onContentChange,
    onBlockUpdate,
    onFocus,
    onKeyDown,
}: {
    block: InfoBoxBlock;
    isActive: boolean;
    onContentChange: (content: string) => void;
    onBlockUpdate: (updates: Partial<InfoBoxBlock>) => void;
    onFocus: () => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
}) {
    const variantColors: Record<string, string> = {
        info: 'border-blue-300 bg-blue-50/60',
        warning: 'border-amber-300 bg-amber-50/60',
        tip: 'border-green-300 bg-green-50/60',
        important: 'border-red-300 bg-red-50/60',
    };

    return (
        <div
            className={`rounded-lg border-l-4 p-4 ${variantColors[block.variant] ?? variantColors.info}`}
        >
            {isActive && (
                <div className="flex gap-1 mb-2">
                    {(['info', 'warning', 'tip', 'important'] as const).map((v) => (
                        <button
                            key={v}
                            type="button"
                            onClick={() => onBlockUpdate({ variant: v })}
                            className={`px-2 py-0.5 text-xs rounded ${
                                block.variant === v
                                    ? 'bg-[#1D5394] text-white'
                                    : 'bg-white/80 text-[#5A6A7E] hover:bg-white'
                            } transition-colors`}
                        >
                            {INFO_BOX_ICONS[v]} {INFO_BOX_LABELS[v]}
                        </button>
                    ))}
                </div>
            )}
            <div className="flex items-start gap-3">
                <span className="text-lg flex-shrink-0">{INFO_BOX_ICONS[block.variant]}</span>
                <div className="flex-1 min-w-0">
                    {isActive ? (
                        <input
                            type="text"
                            value={block.title || INFO_BOX_LABELS[block.variant]}
                            onChange={(e) => onBlockUpdate({ title: e.target.value })}
                            className="font-semibold text-sm bg-transparent w-full focus:outline-none mb-1"
                        />
                    ) : (
                        <strong className="text-sm">
                            {block.title || INFO_BOX_LABELS[block.variant]}:
                        </strong>
                    )}
                    <EditableContent
                        html={block.content}
                        onChange={onContentChange}
                        onFocus={onFocus}
                        onKeyDown={onKeyDown}
                        className="text-sm leading-relaxed min-h-[1.5em] empty:before:content-[attr(data-placeholder)] empty:before:text-[#B8C4D0] empty:before:pointer-events-none"
                        placeholder="Info box content…"
                        aria-label="Info box content"
                    />
                </div>
            </div>
        </div>
    );
}

function EmbedRenderer({
    block,
    isActive,
    onBlockUpdate,
    onFocus,
}: {
    block: EmbedBlock;
    isActive: boolean;
    onBlockUpdate: (updates: Partial<EmbedBlock>) => void;
    onFocus: () => void;
}) {
    return (
        <div onClick={onFocus}>
            {isActive ? (
                <div className="space-y-2">
                    <label className="text-xs font-medium text-[#5A6A7E]">Embed HTML</label>
                    <textarea
                        value={block.html}
                        onChange={(e) => onBlockUpdate({ html: e.target.value })}
                        rows={12}
                        className="w-full font-mono text-xs p-3 border border-[#E2E6EA] rounded-lg bg-[#F8F9FA] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none resize-y"
                        placeholder="Paste embed HTML here…"
                    />
                </div>
            ) : block.html ? (
                <div
                    className="rounded-lg overflow-hidden border border-[#E8ECF0]"
                    dangerouslySetInnerHTML={{ __html: block.html }}
                />
            ) : (
                <div className="border-2 border-dashed border-[#D0D8E2] rounded-lg p-6 text-center text-sm text-[#8FA0B4]">
                    Click to add embed HTML
                </div>
            )}
        </div>
    );
}

function CodeRenderer({
    block,
    isActive,
    onBlockUpdate,
    onFocus,
}: {
    block: CodeBlock;
    isActive: boolean;
    onBlockUpdate: (updates: Partial<CodeBlock>) => void;
    onFocus: () => void;
}) {
    return (
        <div onClick={onFocus}>
            {isActive && (
                <input
                    type="text"
                    value={block.language ?? ''}
                    onChange={(e) => onBlockUpdate({ language: e.target.value })}
                    placeholder="Language (e.g., javascript)"
                    className="mb-2 px-2 py-1 text-xs border border-[#E2E6EA] rounded focus:border-[#1D5394] focus:outline-none"
                />
            )}
            <pre className="bg-[#1A2332] text-[#E8ECF0] rounded-lg p-4 overflow-x-auto">
                {isActive ? (
                    <textarea
                        value={block.content}
                        onChange={(e) => onBlockUpdate({ content: e.target.value })}
                        rows={12}
                        className="w-full bg-transparent font-mono text-sm focus:outline-none resize-y"
                        placeholder="Your code here…"
                    />
                ) : (
                    <code className="text-sm font-mono">{block.content || 'Code block'}</code>
                )}
            </pre>
        </div>
    );
}

export default function BlockRenderer(props: BlockRendererProps) {
    const { block, isActive, onContentChange, onBlockUpdate, onFocus, onKeyDown } = props;

    switch (block.type) {
        case 'paragraph':
            return (
                <ParagraphRenderer
                    block={block}
                    onContentChange={onContentChange}
                    onFocus={onFocus}
                    onKeyDown={onKeyDown}
                />
            );
        case 'heading':
            return (
                <HeadingRenderer
                    block={block}
                    onContentChange={onContentChange}
                    onFocus={onFocus}
                    onKeyDown={onKeyDown}
                />
            );
        case 'image':
            return (
                <ImageRenderer
                    block={block}
                    isActive={isActive}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<ImageBlock>) => void}
                />
            );
        case 'quote':
            return (
                <QuoteRenderer
                    block={block}
                    isActive={isActive}
                    onContentChange={onContentChange}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<QuoteBlock>) => void}
                    onFocus={onFocus}
                    onKeyDown={onKeyDown}
                />
            );
        case 'list':
            return (
                <ListRenderer
                    block={block}
                    isActive={isActive}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<ListBlock>) => void}
                    onFocus={onFocus}
                />
            );
        case 'table':
            return (
                <TableRenderer
                    block={block}
                    isActive={isActive}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<TableBlock>) => void}
                    onFocus={onFocus}
                />
            );
        case 'divider':
            return <DividerRenderer />;
        case 'infobox':
            return (
                <InfoBoxRenderer
                    block={block}
                    isActive={isActive}
                    onContentChange={onContentChange}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<InfoBoxBlock>) => void}
                    onFocus={onFocus}
                    onKeyDown={onKeyDown}
                />
            );
        case 'embed':
            return (
                <EmbedRenderer
                    block={block}
                    isActive={isActive}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<EmbedBlock>) => void}
                    onFocus={onFocus}
                />
            );
        case 'code':
            return (
                <CodeRenderer
                    block={block}
                    isActive={isActive}
                    onBlockUpdate={onBlockUpdate as (updates: Partial<CodeBlock>) => void}
                    onFocus={onFocus}
                />
            );
        default:
            return null;
    }
}
