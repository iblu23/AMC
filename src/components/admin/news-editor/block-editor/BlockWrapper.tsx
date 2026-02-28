'use client';

import React, { useCallback, useRef, useState } from 'react';
import {
    GripVertical,
    Trash2,
    Copy,
    ChevronUp,
    ChevronDown,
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
    AlignLeft,
    AlignCenter,
    AlignRight,
    AlignJustify,
    MoreHorizontal,
} from 'lucide-react';
import type { EditorBlock, BlockType, TextAlign } from './types';
import type { DraggableAttributes } from '@dnd-kit/core';

interface BlockWrapperProps {
    block: EditorBlock;
    isActive: boolean;
    isDragging?: boolean;
    onSelect: () => void;
    onRemove: () => void;
    onDuplicate: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onAddAfter: (type: BlockType) => void;
    onAlignChange: (align: TextAlign) => void;
    onChangeType: (type: BlockType, options?: Record<string, unknown>) => void;
    dragAttributes?: DraggableAttributes;
    dragListeners?: Record<string, unknown>;
    setNodeRef?: (node: HTMLElement | null) => void;
    style?: React.CSSProperties;
    children: React.ReactNode;
}

const BLOCK_INSERT_OPTIONS: {
    type: BlockType;
    icon: React.ReactNode;
    label: string;
    options?: Record<string, unknown>;
}[] = [
    { type: 'paragraph', icon: <Type size={14} />, label: 'Paragraph' },
    { type: 'heading', icon: <Heading2 size={14} />, label: 'Heading 2', options: { level: 2 } },
    { type: 'heading', icon: <Heading3 size={14} />, label: 'Heading 3', options: { level: 3 } },
    { type: 'heading', icon: <Heading4 size={14} />, label: 'Heading 4', options: { level: 4 } },
    { type: 'image', icon: <ImageIcon size={14} />, label: 'Image' },
    { type: 'quote', icon: <Quote size={14} />, label: 'Quote' },
    {
        type: 'list',
        icon: <List size={14} />,
        label: 'Bullet List',
        options: { style: 'unordered' },
    },
    {
        type: 'list',
        icon: <ListOrdered size={14} />,
        label: 'Numbered List',
        options: { style: 'ordered' },
    },
    { type: 'table', icon: <Table2 size={14} />, label: 'Table' },
    { type: 'infobox', icon: <Lightbulb size={14} />, label: 'Info Box' },
    { type: 'code', icon: <Code size={14} />, label: 'Code Block' },
    { type: 'divider', icon: <Minus size={14} />, label: 'Divider' },
    { type: 'embed', icon: <FileCode size={14} />, label: 'Embed HTML' },
];

const TRANSFORM_OPTIONS: {
    type: BlockType;
    icon: React.ReactNode;
    label: string;
    options?: Record<string, unknown>;
}[] = [
    { type: 'paragraph', icon: <Type size={14} />, label: 'Paragraph' },
    { type: 'heading', icon: <Heading2 size={14} />, label: 'Heading 2', options: { level: 2 } },
    { type: 'heading', icon: <Heading3 size={14} />, label: 'Heading 3', options: { level: 3 } },
    { type: 'quote', icon: <Quote size={14} />, label: 'Quote' },
    { type: 'code', icon: <Code size={14} />, label: 'Code' },
];

function BlockLabel({ type }: { type: BlockType }) {
    const labels: Record<BlockType, string> = {
        paragraph: 'Paragraph',
        heading: 'Heading',
        image: 'Image',
        quote: 'Quote',
        list: 'List',
        table: 'Table',
        divider: 'Divider',
        infobox: 'Info Box',
        embed: 'Embed',
        code: 'Code',
    };
    return (
        <span className="text-[10px] font-medium text-[#8FA0B4] uppercase tracking-wider">
            {labels[type]}
        </span>
    );
}

export default function BlockWrapper({
    block,
    isActive,
    isDragging,
    onSelect,
    onRemove,
    onDuplicate,
    onMoveUp,
    onMoveDown,
    onAddAfter,
    onAlignChange,
    onChangeType,
    dragAttributes,
    dragListeners,
    setNodeRef,
    style,
    children,
}: BlockWrapperProps) {
    const [showInsertMenu, setShowInsertMenu] = useState(false);
    const [showTransformMenu, setShowTransformMenu] = useState(false);
    const insertMenuRef = useRef<HTMLDivElement>(null);
    const transformMenuRef = useRef<HTMLDivElement>(null);

    const handleInsertBlur = useCallback((e: React.FocusEvent) => {
        if (insertMenuRef.current && !insertMenuRef.current.contains(e.relatedTarget as Node)) {
            setShowInsertMenu(false);
        }
    }, []);

    const handleTransformBlur = useCallback((e: React.FocusEvent) => {
        if (
            transformMenuRef.current &&
            !transformMenuRef.current.contains(e.relatedTarget as Node)
        ) {
            setShowTransformMenu(false);
        }
    }, []);

    const hasTextAlign = ['paragraph', 'heading', 'quote'].includes(block.type);
    const hasTransform = ['paragraph', 'heading', 'quote', 'code'].includes(block.type);

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`group/block relative transition-all duration-150 ${
                isDragging
                    ? 'opacity-50 scale-[0.98] z-50'
                    : isActive
                      ? 'ring-2 ring-[#1D5394]/30 rounded-lg'
                      : 'hover:ring-1 hover:ring-[#D0D8E2] rounded-lg'
            }`}
            onClick={onSelect}
        >
            {/* Left gutter with drag handle and block type label */}
            <div className="absolute -left-10 top-0 bottom-0 flex flex-col items-center pt-2 gap-1 opacity-0 group-hover/block:opacity-100 transition-opacity">
                <button
                    type="button"
                    className="cursor-grab active:cursor-grabbing p-1 rounded text-[#B8C4D0] hover:text-[#5A6A7E] hover:bg-[#F0F4F8] transition-colors"
                    aria-label="Drag to reorder"
                    {...dragAttributes}
                    {...dragListeners}
                >
                    <GripVertical size={16} />
                </button>
                <BlockLabel type={block.type} />
            </div>

            {/* Block content area */}
            <div className="relative px-4 py-2">{children}</div>

            {/* Block action toolbar (appears on hover/active) */}
            <div
                className={`absolute -right-2 top-0 flex flex-col gap-0.5 transition-opacity ${
                    isActive ? 'opacity-100' : 'opacity-0 group-hover/block:opacity-100'
                }`}
            >
                <div className="flex flex-col bg-white rounded-lg shadow-md border border-[#E8ECF0] p-0.5">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onMoveUp();
                        }}
                        className="p-1 rounded text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] transition-colors"
                        title="Move up"
                        aria-label="Move block up"
                    >
                        <ChevronUp size={14} />
                    </button>
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onMoveDown();
                        }}
                        className="p-1 rounded text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] transition-colors"
                        title="Move down"
                        aria-label="Move block down"
                    >
                        <ChevronDown size={14} />
                    </button>

                    {/* Alignment controls */}
                    {hasTextAlign && isActive && (
                        <>
                            <div className="h-px bg-[#E8ECF0] mx-0.5 my-0.5" />
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onAlignChange('left');
                                }}
                                className={`p-1 rounded transition-colors ${
                                    !block.align || block.align === 'left'
                                        ? 'text-[#1D5394] bg-[#EAF1FB]'
                                        : 'text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB]'
                                }`}
                                title="Align left"
                                aria-label="Align left"
                            >
                                <AlignLeft size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onAlignChange('center');
                                }}
                                className={`p-1 rounded transition-colors ${
                                    block.align === 'center'
                                        ? 'text-[#1D5394] bg-[#EAF1FB]'
                                        : 'text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB]'
                                }`}
                                title="Align center"
                                aria-label="Align center"
                            >
                                <AlignCenter size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onAlignChange('right');
                                }}
                                className={`p-1 rounded transition-colors ${
                                    block.align === 'right'
                                        ? 'text-[#1D5394] bg-[#EAF1FB]'
                                        : 'text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB]'
                                }`}
                                title="Align right"
                                aria-label="Align right"
                            >
                                <AlignRight size={14} />
                            </button>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onAlignChange('justify');
                                }}
                                className={`p-1 rounded transition-colors ${
                                    block.align === 'justify'
                                        ? 'text-[#1D5394] bg-[#EAF1FB]'
                                        : 'text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB]'
                                }`}
                                title="Justify"
                                aria-label="Justify"
                            >
                                <AlignJustify size={14} />
                            </button>
                        </>
                    )}

                    <div className="h-px bg-[#E8ECF0] mx-0.5 my-0.5" />

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDuplicate();
                        }}
                        className="p-1 rounded text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] transition-colors"
                        title="Duplicate block"
                        aria-label="Duplicate block"
                    >
                        <Copy size={14} />
                    </button>

                    {/* Transform type */}
                    {hasTransform && (
                        <div
                            className="relative"
                            ref={transformMenuRef}
                            onBlur={handleTransformBlur}
                        >
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setShowTransformMenu(!showTransformMenu);
                                }}
                                className="p-1 rounded text-[#8FA0B4] hover:text-[#1D5394] hover:bg-[#EAF1FB] transition-colors"
                                title="Change block type"
                                aria-label="Change block type"
                                aria-expanded={showTransformMenu}
                            >
                                <MoreHorizontal size={14} />
                            </button>
                            {showTransformMenu && (
                                <div className="absolute right-full top-0 mr-1 w-44 bg-white rounded-lg shadow-lg border border-[#E8ECF0] py-1 z-50">
                                    <p className="px-3 py-1 text-[10px] font-semibold text-[#8FA0B4] uppercase tracking-wider">
                                        Transform to
                                    </p>
                                    {TRANSFORM_OPTIONS.map((opt, i) => (
                                        <button
                                            key={`${opt.type}-${i}`}
                                            type="button"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onChangeType(opt.type, opt.options);
                                                setShowTransformMenu(false);
                                            }}
                                            className="flex items-center gap-2 w-full px-3 py-1.5 text-xs text-[#1A2332] hover:bg-[#F0F4F8] transition-colors"
                                        >
                                            <span className="text-[#8FA0B4]">{opt.icon}</span>
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onRemove();
                        }}
                        className="p-1 rounded text-[#8FA0B4] hover:text-red-500 hover:bg-red-50 transition-colors"
                        title="Delete block"
                        aria-label="Delete block"
                    >
                        <Trash2 size={14} />
                    </button>
                </div>
            </div>

            {/* Add block after (between blocks) */}
            <div
                className="relative h-0 group/insert"
                ref={insertMenuRef}
                onBlur={handleInsertBlur}
            >
                <div className="absolute left-1/2 -translate-x-1/2 -bottom-3 z-30 opacity-0 group-hover/block:opacity-100 transition-opacity">
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setShowInsertMenu(!showInsertMenu);
                        }}
                        className="flex items-center justify-center w-6 h-6 rounded-full bg-[#1D5394] text-white shadow-md hover:bg-[#174680] transition-colors"
                        title="Add block below"
                        aria-label="Add block below"
                        aria-expanded={showInsertMenu}
                    >
                        <Plus size={14} />
                    </button>

                    {showInsertMenu && (
                        <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 w-56 bg-white rounded-lg shadow-lg border border-[#E8ECF0] py-1 z-50">
                            <p className="px-3 py-1.5 text-[10px] font-semibold text-[#8FA0B4] uppercase tracking-wider">
                                Insert block
                            </p>
                            {BLOCK_INSERT_OPTIONS.map((opt, i) => (
                                <button
                                    key={`${opt.type}-${i}`}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onAddAfter(opt.type);
                                        setShowInsertMenu(false);
                                    }}
                                    className="flex items-center gap-2.5 w-full px-3 py-1.5 text-xs text-[#1A2332] hover:bg-[#F0F4F8] transition-colors"
                                >
                                    <span className="text-[#8FA0B4]">{opt.icon}</span>
                                    {opt.label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
