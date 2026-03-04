'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type DragEndEvent,
    DragOverlay,
    type DragStartEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Undo2,
    Redo2,
    Eye,
    Code2,
    Plus,
    Type,
    Heading2,
    Heading3,
    Heading4,
    Image as ImageIcon,
    Quote,
    List,
    ListOrdered,
    Table2,
    Minus,
    Lightbulb,
    Code,
    FileCode,
    ChevronDown,
    FileText,
} from 'lucide-react';
import type { BlockEditorProps, EditorBlock, BlockType, TextAlign } from './types';
import { useBlockEditor } from './hooks/useBlockEditor';
import BlockWrapper from './BlockWrapper';
import BlockRenderer from './BlockRenderer';
import InlineToolbar from './InlineToolbar';
import { serializeBlocksToHtml } from './utils/html-serializer';

type EditorView = 'visual' | 'preview' | 'html';

interface InsertOption {
    type: BlockType;
    icon: React.ReactNode;
    label: string;
    description: string;
    options?: Record<string, unknown>;
}

const INSERT_OPTIONS: InsertOption[] = [
    {
        type: 'paragraph',
        icon: <Type size={16} />,
        label: 'Paragraph',
        description: 'Plain text block',
    },
    {
        type: 'heading',
        icon: <Heading2 size={16} />,
        label: 'Heading 2',
        description: 'Section title',
        options: { level: 2 },
    },
    {
        type: 'heading',
        icon: <Heading3 size={16} />,
        label: 'Heading 3',
        description: 'Subsection title',
        options: { level: 3 },
    },
    {
        type: 'heading',
        icon: <Heading4 size={16} />,
        label: 'Heading 4',
        description: 'Minor heading',
        options: { level: 4 },
    },
    {
        type: 'image',
        icon: <ImageIcon size={16} />,
        label: 'Image',
        description: 'Upload or embed image with caption',
    },
    {
        type: 'quote',
        icon: <Quote size={16} />,
        label: 'Quote',
        description: 'Blockquote or expert quote',
    },
    {
        type: 'list',
        icon: <List size={16} />,
        label: 'Bullet List',
        description: 'Unordered list items',
        options: { style: 'unordered' },
    },
    {
        type: 'list',
        icon: <ListOrdered size={16} />,
        label: 'Numbered List',
        description: 'Ordered list items',
        options: { style: 'ordered' },
    },
    {
        type: 'table',
        icon: <Table2 size={16} />,
        label: 'Table',
        description: 'Comparison or data table',
    },
    {
        type: 'infobox',
        icon: <Lightbulb size={16} />,
        label: 'Info Box',
        description: 'Highlight key information',
    },
    {
        type: 'code',
        icon: <Code size={16} />,
        label: 'Code Block',
        description: 'Formatted code snippet',
    },
    {
        type: 'divider',
        icon: <Minus size={16} />,
        label: 'Divider',
        description: 'Visual section separator',
    },
    {
        type: 'embed',
        icon: <FileCode size={16} />,
        label: 'Embed',
        description: 'Custom HTML embed',
    },
];

function SortableBlock({
    block,
    isActive,
    onSelect,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onAddAfter,
    onAlignChange,
    onChangeType,
    onContentChange,
    onBlockUpdate,
    onKeyDown,
}: {
    block: EditorBlock;
    isActive: boolean;
    onSelect: () => void;
    onRemove: () => void;
    onDuplicate: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onAddAfter: (type: BlockType) => void;
    onAlignChange: (align: TextAlign) => void;
    onChangeType: (type: BlockType, options?: Record<string, unknown>) => void;
    onContentChange: (content: string) => void;
    onBlockUpdate: (updates: Partial<EditorBlock>) => void;
    onKeyDown: (e: React.KeyboardEvent) => void;
}) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: block.id,
    });

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <BlockWrapper
            block={block}
            isActive={isActive}
            isDragging={isDragging}
            onSelect={onSelect}
            onRemove={onRemove}
            onDuplicate={onDuplicate}
            onMoveUp={onMoveUp}
            onMoveDown={onMoveDown}
            onAddAfter={onAddAfter}
            onAlignChange={onAlignChange}
            onChangeType={onChangeType}
            dragAttributes={attributes}
            dragListeners={listeners}
            setNodeRef={setNodeRef}
            style={style}
        >
            <BlockRenderer
                block={block}
                isActive={isActive}
                onContentChange={onContentChange}
                onBlockUpdate={onBlockUpdate}
                onFocus={onSelect}
                onKeyDown={onKeyDown}
            />
        </BlockWrapper>
    );
}

function InsertBlockMenu({
    onInsert,
}: {
    onInsert: (type: BlockType, options?: Record<string, unknown>) => void;
}) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const menuRef = useRef<HTMLDivElement>(null);

    const filtered = search.trim()
        ? INSERT_OPTIONS.filter(
              (opt) =>
                  opt.label.toLowerCase().includes(search.toLowerCase()) ||
                  opt.description.toLowerCase().includes(search.toLowerCase())
          )
        : INSERT_OPTIONS;

    const handleBlur = useCallback((e: React.FocusEvent) => {
        if (menuRef.current && !menuRef.current.contains(e.relatedTarget as Node)) {
            setOpen(false);
            setSearch('');
        }
    }, []);

    return (
        <div className="relative" ref={menuRef} onBlur={handleBlur}>
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#1D5394] bg-[#EAF1FB] hover:bg-[#D8E6F8] rounded-lg transition-colors"
            >
                <Plus size={16} />
                Add Block
                <ChevronDown
                    size={14}
                    className={`transition-transform ${open ? 'rotate-180' : ''}`}
                />
            </button>

            {open && (
                <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-[#E8ECF0] bg-white shadow-xl">
                    <div className="p-2 border-b border-[#F0F4F8]">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search blocks…"
                            className="w-full px-3 py-1.5 text-sm bg-[#F8F9FA] border border-[#E2E6EA] rounded-lg focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none"
                            autoFocus
                        />
                    </div>
                    <div className="p-1.5 max-h-[55vh] overflow-y-auto">
                        {filtered.map((opt, i) => (
                            <button
                                key={`${opt.type}-${i}`}
                                type="button"
                                onClick={() => {
                                    onInsert(opt.type, opt.options);
                                    setOpen(false);
                                    setSearch('');
                                }}
                                className="flex items-start gap-3 w-full rounded-lg px-3 py-2.5 text-left hover:bg-[#F0F4F8] transition-colors"
                            >
                                <span className="mt-0.5 text-[#8FA0B4]">{opt.icon}</span>
                                <div className="min-w-0">
                                    <p className="text-sm font-medium text-[#1A2332]">
                                        {opt.label}
                                    </p>
                                    <p className="text-xs text-[#8FA0B4] leading-snug">
                                        {opt.description}
                                    </p>
                                </div>
                            </button>
                        ))}
                        {filtered.length === 0 && (
                            <p className="px-3 py-4 text-sm text-[#8FA0B4] text-center">
                                No matching blocks
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function WordCount({ content }: { content: string }) {
    const text = content.replace(/<[^>]*>/g, '').trim();
    const words = text ? text.split(/\s+/).length : 0;
    return (
        <span className="text-xs text-[#8FA0B4]">
            {words} {words === 1 ? 'word' : 'words'}
        </span>
    );
}

function highlightKeywordInHtml(html: string, keyword: string): string {
    if (!keyword.trim()) return html;
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return html.replace(/(<[^>]*>)|([^<]+)/g, (_match, tag: string, text: string) => {
        if (tag) return tag;
        if (text) {
            return text.replace(
                regex,
                '<mark class="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">$1</mark>'
            );
        }
        return '';
    });
}

export default function BlockEditor({
    value,
    onChange,
    focusKeyword = '',
    placeholder: _placeholder,
}: BlockEditorProps) {
    const {
        blocks,
        activeBlockId,
        setActiveBlockId,
        addBlock,
        removeBlock,
        updateBlock,
        updateBlockContent,
        moveBlock,
        reorderBlocks,
        duplicateBlockById,
        setBlockAlign,
        changeBlockType,
        undo,
        redo,
        canUndo,
        canRedo,
    } = useBlockEditor({ initialHtml: value, onChange });

    const [view, setView] = useState<EditorView>('visual');
    const [htmlSource, setHtmlSource] = useState('');
    const [draggingId, setDraggingId] = useState<string | null>(null);
    const editorRef = useRef<HTMLDivElement>(null);

    const sensors = useSensors(
        useSensor(PointerSensor, {
            activationConstraint: { distance: 8 },
        }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragStart = useCallback((event: DragStartEvent) => {
        setDraggingId(String(event.active.id));
    }, []);

    const handleDragEnd = useCallback(
        (event: DragEndEvent) => {
            const { active, over } = event;
            setDraggingId(null);
            if (over && active.id !== over.id) {
                reorderBlocks(String(active.id), String(over.id));
            }
        },
        [reorderBlocks]
    );

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'z' && !e.shiftKey) {
                e.preventDefault();
                undo();
            }
            if ((e.metaKey || e.ctrlKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
                e.preventDefault();
                redo();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [undo, redo]);

    // Click outside to deselect
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (editorRef.current && !editorRef.current.contains(e.target as Node)) {
                setActiveBlockId(null);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, [setActiveBlockId]);

    const handleBlockKeyDown = useCallback(
        (blockId: string, e: React.KeyboardEvent) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                const block = blocks.find((b) => b.id === blockId);
                if (block?.type === 'heading') {
                    e.preventDefault();
                    addBlock('paragraph', blockId);
                }
            }
            if (e.key === 'Backspace') {
                const block = blocks.find((b) => b.id === blockId);
                if (block && 'content' in block && !block.content.trim() && blocks.length > 1) {
                    e.preventDefault();
                    const idx = blocks.findIndex((b) => b.id === blockId);
                    const prevBlock = idx > 0 ? blocks[idx - 1] : null;
                    removeBlock(blockId);
                    if (prevBlock) {
                        setActiveBlockId(prevBlock.id);
                    }
                }
            }
        },
        [blocks, addBlock, removeBlock, setActiveBlockId]
    );

    const handleAddBlockFromMenu = useCallback(
        (type: BlockType, options?: Record<string, unknown>) => {
            addBlock(type, activeBlockId ?? undefined, options);
        },
        [addBlock, activeBlockId]
    );

    const serializedHtml = serializeBlocksToHtml(blocks);
    const previewHtml = focusKeyword
        ? highlightKeywordInHtml(serializedHtml, focusKeyword)
        : serializedHtml;

    const draggingBlock = draggingId ? blocks.find((b) => b.id === draggingId) : null;

    return (
        <div className="rounded-xl border border-[#E2E6EA] bg-white overflow-hidden shadow-sm">
            {/* Top toolbar */}
            <div className="flex items-center justify-between gap-2 border-b border-[#E8ECF0] bg-[#FAFBFC] px-4 py-2">
                <div className="flex items-center gap-2">
                    {/* Undo/Redo */}
                    <div className="flex items-center gap-0.5">
                        <button
                            type="button"
                            onClick={undo}
                            disabled={!canUndo}
                            className="p-1.5 rounded text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#8FA0B4] transition-colors"
                            title="Undo (Ctrl+Z)"
                            aria-label="Undo"
                        >
                            <Undo2 size={16} />
                        </button>
                        <button
                            type="button"
                            onClick={redo}
                            disabled={!canRedo}
                            className="p-1.5 rounded text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-[#8FA0B4] transition-colors"
                            title="Redo (Ctrl+Y)"
                            aria-label="Redo"
                        >
                            <Redo2 size={16} />
                        </button>
                    </div>

                    <div className="h-5 w-px bg-[#E8ECF0]" />

                    {/* Insert block menu */}
                    <InsertBlockMenu onInsert={handleAddBlockFromMenu} />
                </div>

                <div className="flex items-center gap-3">
                    <WordCount content={serializedHtml} />

                    <div className="h-5 w-px bg-[#E8ECF0]" />

                    {/* View mode toggle */}
                    <div className="flex items-center gap-0.5 bg-[#F0F4F8] rounded-lg p-0.5">
                        <button
                            type="button"
                            onClick={() => setView('visual')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                                view === 'visual'
                                    ? 'bg-white text-[#1A2332] shadow-sm'
                                    : 'text-[#5A6A7E] hover:text-[#1A2332]'
                            }`}
                        >
                            <FileText size={13} />
                            Editor
                        </button>
                        <button
                            type="button"
                            onClick={() => setView('preview')}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                                view === 'preview'
                                    ? 'bg-white text-[#1A2332] shadow-sm'
                                    : 'text-[#5A6A7E] hover:text-[#1A2332]'
                            }`}
                        >
                            <Eye size={13} />
                            Preview
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setView('html');
                                setHtmlSource(serializedHtml);
                            }}
                            className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                                view === 'html'
                                    ? 'bg-white text-[#1A2332] shadow-sm'
                                    : 'text-[#5A6A7E] hover:text-[#1A2332]'
                            }`}
                        >
                            <Code2 size={13} />
                            HTML
                        </button>
                    </div>
                </div>
            </div>

            {/* Writing tips bar */}
            <div className="border-b border-[#F0F4F8] bg-blue-50/40 px-4 py-1.5">
                <p className="text-[11px] text-blue-600/70">
                    <strong>Tips:</strong> Click blocks to edit &middot; Drag handles to reorder
                    &middot; Select text for formatting toolbar &middot; Use + button to add blocks
                </p>
            </div>

            {/* Editor content area */}
            <div ref={editorRef} className="relative">
                {view === 'visual' && (
                    <div className="min-h-[560px] px-12 py-6">
                        {/* Floating inline toolbar */}
                        <InlineToolbar
                            containerRef={editorRef}
                            onFormatChange={() => {
                                if (activeBlockId) {
                                    const el = editorRef.current?.querySelector(
                                        `[data-block-id="${activeBlockId}"] [contenteditable]`
                                    );
                                    if (el) {
                                        updateBlockContent(activeBlockId, el.innerHTML);
                                    }
                                }
                            }}
                        />

                        <DndContext
                            sensors={sensors}
                            collisionDetection={closestCenter}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                        >
                            <SortableContext
                                items={blocks.map((b) => b.id)}
                                strategy={verticalListSortingStrategy}
                            >
                                <div className="space-y-2" role="list" aria-label="Content blocks">
                                    {blocks.map((block) => (
                                        <div
                                            key={block.id}
                                            data-block-id={block.id}
                                            role="listitem"
                                        >
                                            <SortableBlock
                                                block={block}
                                                isActive={activeBlockId === block.id}
                                                onSelect={() => setActiveBlockId(block.id)}
                                                onRemove={() => removeBlock(block.id)}
                                                onDuplicate={() => duplicateBlockById(block.id)}
                                                onMoveUp={() => moveBlock(block.id, 'up')}
                                                onMoveDown={() => moveBlock(block.id, 'down')}
                                                onAddAfter={(type) => addBlock(type, block.id)}
                                                onAlignChange={(align) =>
                                                    setBlockAlign(block.id, align)
                                                }
                                                onChangeType={(type, opts) =>
                                                    changeBlockType(block.id, type, opts)
                                                }
                                                onContentChange={(content) =>
                                                    updateBlockContent(block.id, content)
                                                }
                                                onBlockUpdate={(updates) =>
                                                    updateBlock(block.id, updates)
                                                }
                                                onKeyDown={(e) => handleBlockKeyDown(block.id, e)}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </SortableContext>

                            <DragOverlay>
                                {draggingBlock && (
                                    <div className="rounded-lg bg-white shadow-2xl border border-[#1D5394]/30 p-4 opacity-90 max-w-[80%]">
                                        <BlockRenderer
                                            block={draggingBlock}
                                            isActive={false}
                                            onContentChange={() => {}}
                                            onBlockUpdate={() => {}}
                                            onFocus={() => {}}
                                            onKeyDown={() => {}}
                                        />
                                    </div>
                                )}
                            </DragOverlay>
                        </DndContext>

                        {/* Empty state add button */}
                        {blocks.length === 0 && (
                            <div className="text-center py-12">
                                <p className="text-[#8FA0B4] mb-4 text-sm">
                                    Start building your article
                                </p>
                                <InsertBlockMenu onInsert={handleAddBlockFromMenu} />
                            </div>
                        )}
                    </div>
                )}

                {view === 'preview' && (
                    <div className="min-h-[560px] p-8 max-h-[82vh] overflow-y-auto">
                        <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#8FA0B4]">
                            Live Preview
                        </p>
                        {serializedHtml ? (
                            <div
                                className="news-content-wrapper prose prose-sm max-w-none dark:prose-invert prose-headings:font-semibold prose-headings:tracking-tight prose-p:leading-relaxed prose-li:leading-relaxed"
                                aria-label="Content preview"
                            >
                                <div
                                    className="news-content-rich"
                                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                                />
                            </div>
                        ) : (
                            <p className="text-sm italic text-[#B8C4D0]">
                                No content to preview yet
                            </p>
                        )}
                    </div>
                )}

                {view === 'html' && (
                    <div className="min-h-[400px] p-4">
                        <div className="flex items-center justify-between mb-2">
                            <p className="text-xs font-semibold uppercase tracking-wider text-[#8FA0B4]">
                                HTML Source
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    onChange(htmlSource);
                                    setView('visual');
                                }}
                                className="px-3 py-1 text-xs font-medium bg-[#1D5394] text-white rounded-lg hover:bg-[#174680] transition-colors"
                            >
                                Apply &amp; Return to Editor
                            </button>
                        </div>
                        <textarea
                            value={htmlSource}
                            onChange={(e) => setHtmlSource(e.target.value)}
                            rows={32}
                            className="w-full font-mono text-xs p-4 border border-[#E2E6EA] rounded-lg bg-[#F8F9FA] focus:border-[#1D5394] focus:ring-1 focus:ring-[#1D5394]/20 focus:outline-none resize-y leading-relaxed"
                            spellCheck={false}
                        />
                    </div>
                )}
            </div>

            {/* Block count footer */}
            <div className="flex items-center justify-between border-t border-[#F0F4F8] bg-[#FAFBFC] px-4 py-1.5">
                <span className="text-[10px] text-[#B8C4D0]">
                    {blocks.length} {blocks.length === 1 ? 'block' : 'blocks'}
                </span>
                {focusKeyword && (
                    <span className="text-[10px] text-[#B8C4D0]">
                        Focus keyword: <strong className="text-[#5A6A7E]">{focusKeyword}</strong>
                    </span>
                )}
            </div>
        </div>
    );
}
