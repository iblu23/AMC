'use client';

import { useCallback, useRef, useState } from 'react';
import type {
    EditorBlock,
    BlockType,
    HeadingLevel,
    ListStyle,
    InfoBoxVariant,
    TextAlign,
} from '../types';
import { parseHtmlToBlocks } from '../utils/html-parser';
import { serializeBlocksToHtml } from '../utils/html-serializer';
import {
    createParagraph,
    createHeading,
    createImage,
    createQuote,
    createList,
    createTable,
    createDivider,
    createInfoBox,
    createEmbed,
    createCode,
    duplicateBlock,
} from '../utils/block-factory';

interface UseBlockEditorOptions {
    initialHtml: string;
    onChange: (html: string) => void;
}

const MAX_UNDO_HISTORY = 50;

export function useBlockEditor({ initialHtml, onChange }: UseBlockEditorOptions) {
    const [blocks, setBlocks] = useState<EditorBlock[]>(() => parseHtmlToBlocks(initialHtml));
    const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
    const [selectedBlockIds, setSelectedBlockIds] = useState<string[]>([]);
    const undoStack = useRef<EditorBlock[][]>([]);
    const redoStack = useRef<EditorBlock[][]>([]);
    const lastHtmlRef = useRef(initialHtml);

    const emitChange = useCallback(
        (nextBlocks: EditorBlock[]) => {
            const html = serializeBlocksToHtml(nextBlocks);
            if (html !== lastHtmlRef.current) {
                lastHtmlRef.current = html;
                onChange(html);
            }
        },
        [onChange]
    );

    const pushUndo = useCallback((currentBlocks: EditorBlock[]) => {
        undoStack.current = [
            ...undoStack.current.slice(-MAX_UNDO_HISTORY + 1),
            structuredClone(currentBlocks),
        ];
        redoStack.current = [];
    }, []);

    const updateBlocks = useCallback(
        (updater: (prev: EditorBlock[]) => EditorBlock[]) => {
            setBlocks((prev) => {
                pushUndo(prev);
                const next = updater(prev);
                emitChange(next);
                return next;
            });
        },
        [emitChange, pushUndo]
    );

    const undo = useCallback(() => {
        if (undoStack.current.length === 0) return;
        setBlocks((prev) => {
            redoStack.current.push(structuredClone(prev));
            const restored = undoStack.current.pop()!;
            emitChange(restored);
            return restored;
        });
    }, [emitChange]);

    const redo = useCallback(() => {
        if (redoStack.current.length === 0) return;
        setBlocks((prev) => {
            undoStack.current.push(structuredClone(prev));
            const restored = redoStack.current.pop()!;
            emitChange(restored);
            return restored;
        });
    }, [emitChange]);

    const addBlock = useCallback(
        (type: BlockType, afterId?: string, options?: Record<string, unknown>) => {
            let newBlock: EditorBlock;
            switch (type) {
                case 'paragraph':
                    newBlock = createParagraph((options?.content as string) ?? '');
                    break;
                case 'heading':
                    newBlock = createHeading(
                        (options?.level as HeadingLevel) ?? 2,
                        (options?.content as string) ?? ''
                    );
                    break;
                case 'image':
                    newBlock = createImage(
                        (options?.src as string) ?? '',
                        (options?.alt as string) ?? '',
                        (options?.caption as string) ?? ''
                    );
                    break;
                case 'quote':
                    newBlock = createQuote(
                        (options?.content as string) ?? '',
                        (options?.citation as string) ?? '',
                        (options?.isExpert as boolean) ?? false
                    );
                    break;
                case 'list':
                    newBlock = createList(
                        (options?.style as ListStyle) ?? 'unordered',
                        (options?.items as string[]) ?? ['']
                    );
                    break;
                case 'table':
                    newBlock = createTable(
                        (options?.headers as string[]) ?? undefined,
                        (options?.rows as string[][]) ?? undefined
                    );
                    break;
                case 'divider':
                    newBlock = createDivider();
                    break;
                case 'infobox':
                    newBlock = createInfoBox(
                        (options?.variant as InfoBoxVariant) ?? 'info',
                        (options?.title as string) ?? '',
                        (options?.content as string) ?? ''
                    );
                    break;
                case 'embed':
                    newBlock = createEmbed((options?.html as string) ?? '');
                    break;
                case 'code':
                    newBlock = createCode(
                        (options?.content as string) ?? '',
                        (options?.language as string) ?? ''
                    );
                    break;
                default:
                    newBlock = createParagraph();
            }

            updateBlocks((prev) => {
                if (!afterId) return [...prev, newBlock];
                const idx = prev.findIndex((b) => b.id === afterId);
                if (idx === -1) return [...prev, newBlock];
                const next = [...prev];
                next.splice(idx + 1, 0, newBlock);
                return next;
            });

            setActiveBlockId(newBlock.id);
            return newBlock.id;
        },
        [updateBlocks]
    );

    const removeBlock = useCallback(
        (blockId: string) => {
            updateBlocks((prev) => {
                const filtered = prev.filter((b) => b.id !== blockId);
                return filtered.length === 0 ? [createParagraph()] : filtered;
            });
            if (activeBlockId === blockId) {
                setActiveBlockId(null);
            }
        },
        [activeBlockId, updateBlocks]
    );

    const updateBlock = useCallback(
        (blockId: string, updates: Partial<EditorBlock>) => {
            updateBlocks((prev) =>
                prev.map((b) => (b.id === blockId ? ({ ...b, ...updates } as EditorBlock) : b))
            );
        },
        [updateBlocks]
    );

    const updateBlockContent = useCallback(
        (blockId: string, content: string) => {
            setBlocks((prev) => {
                const next = prev.map((b) => {
                    if (b.id !== blockId) return b;
                    if ('content' in b) return { ...b, content } as EditorBlock;
                    return b;
                });
                const html = serializeBlocksToHtml(next);
                if (html !== lastHtmlRef.current) {
                    lastHtmlRef.current = html;
                    onChange(html);
                }
                return next;
            });
        },
        [onChange]
    );

    const moveBlock = useCallback(
        (blockId: string, direction: 'up' | 'down') => {
            updateBlocks((prev) => {
                const idx = prev.findIndex((b) => b.id === blockId);
                if (idx === -1) return prev;
                const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
                if (targetIdx < 0 || targetIdx >= prev.length) return prev;
                const next = [...prev];
                [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
                return next;
            });
        },
        [updateBlocks]
    );

    const reorderBlocks = useCallback(
        (activeId: string, overId: string) => {
            updateBlocks((prev) => {
                const oldIdx = prev.findIndex((b) => b.id === activeId);
                const newIdx = prev.findIndex((b) => b.id === overId);
                if (oldIdx === -1 || newIdx === -1 || oldIdx === newIdx) return prev;
                const next = [...prev];
                const [moved] = next.splice(oldIdx, 1);
                next.splice(newIdx, 0, moved);
                return next;
            });
        },
        [updateBlocks]
    );

    const duplicateBlockById = useCallback(
        (blockId: string) => {
            updateBlocks((prev) => {
                const idx = prev.findIndex((b) => b.id === blockId);
                if (idx === -1) return prev;
                const dup = duplicateBlock(prev[idx]);
                const next = [...prev];
                next.splice(idx + 1, 0, dup);
                return next;
            });
        },
        [updateBlocks]
    );

    const setBlockAlign = useCallback(
        (blockId: string, align: TextAlign) => {
            updateBlock(blockId, { align });
        },
        [updateBlock]
    );

    const changeBlockType = useCallback(
        (blockId: string, newType: BlockType, options?: Record<string, unknown>) => {
            updateBlocks((prev) =>
                prev.map((b) => {
                    if (b.id !== blockId) return b;
                    const content = 'content' in b ? b.content : '';

                    switch (newType) {
                        case 'paragraph':
                            return { ...createParagraph(content), id: b.id, align: b.align };
                        case 'heading':
                            return {
                                ...createHeading((options?.level as HeadingLevel) ?? 2, content),
                                id: b.id,
                                align: b.align,
                            };
                        case 'quote':
                            return { ...createQuote(content), id: b.id, align: b.align };
                        case 'code':
                            return { ...createCode(content), id: b.id };
                        default:
                            return b;
                    }
                })
            );
        },
        [updateBlocks]
    );

    const replaceFromHtml = useCallback(
        (html: string) => {
            const parsed = parseHtmlToBlocks(html);
            pushUndo(blocks);
            setBlocks(parsed);
            emitChange(parsed);
            lastHtmlRef.current = html;
        },
        [blocks, emitChange, pushUndo]
    );

    const canUndo = undoStack.current.length > 0;
    const canRedo = redoStack.current.length > 0;

    return {
        blocks,
        activeBlockId,
        selectedBlockIds,
        setActiveBlockId,
        setSelectedBlockIds,
        addBlock,
        removeBlock,
        updateBlock,
        updateBlockContent,
        moveBlock,
        reorderBlocks,
        duplicateBlockById,
        setBlockAlign,
        changeBlockType,
        replaceFromHtml,
        undo,
        redo,
        canUndo,
        canRedo,
    };
}
