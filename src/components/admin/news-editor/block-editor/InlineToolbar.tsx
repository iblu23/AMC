'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
    Bold,
    Italic,
    Underline,
    Strikethrough,
    Code,
    Link as LinkIcon,
    Unlink,
    Palette,
    RemoveFormatting,
    Superscript,
    Subscript,
    Highlighter,
} from 'lucide-react';
import {
    toggleBold,
    toggleItalic,
    toggleUnderline,
    toggleStrikethrough,
    toggleInlineCode,
    insertLink,
    removeLink,
    setTextColor,
    setHighlightColor,
    clearFormatting,
    getActiveFormats,
    getCurrentLink,
    hasSelection,
    getSelectionRect,
    execInlineCommand,
} from './utils/selection';

interface InlineToolbarProps {
    containerRef: React.RefObject<HTMLElement | null>;
    onFormatChange?: () => void;
}

const TEXT_COLORS = [
    { label: 'Default', value: '#1A2332' },
    { label: 'Dark Plum', value: '#2d202c' },
    { label: 'Gold', value: '#cea277' },
    { label: 'Blue', value: '#1D5394' },
    { label: 'Red', value: '#dc2626' },
    { label: 'Green', value: '#0F7A52' },
    { label: 'Gray', value: '#5A6A7E' },
];

const HIGHLIGHT_COLORS = [
    { label: 'None', value: 'transparent' },
    { label: 'Yellow', value: '#fef08a' },
    { label: 'Green', value: '#bbf7d0' },
    { label: 'Blue', value: '#bfdbfe' },
    { label: 'Pink', value: '#fbcfe8' },
    { label: 'Purple', value: '#e9d5ff' },
];

function ToolbarButton({
    icon,
    label,
    active,
    onClick,
    className = '',
}: {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    onClick: () => void;
    className?: string;
}) {
    return (
        <button
            type="button"
            onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClick();
            }}
            onMouseDown={(e) => e.preventDefault()}
            title={label}
            aria-label={label}
            aria-pressed={active}
            className={`p-1.5 rounded transition-colors ${
                active
                    ? 'bg-[#1D5394] text-white'
                    : 'text-gray-200 hover:bg-white/20 hover:text-white'
            } ${className}`}
        >
            {icon}
        </button>
    );
}

function ToolbarDivider() {
    return <div className="h-5 w-px bg-white/20 mx-0.5" />;
}

export default function InlineToolbar({ containerRef, onFormatChange }: InlineToolbarProps) {
    const toolbarRef = useRef<HTMLDivElement>(null);
    const [visible, setVisible] = useState(false);
    const [position, setPosition] = useState({ top: 0, left: 0 });
    const [activeFormats, setActiveFormats] = useState<Set<string>>(new Set());
    const [showLinkInput, setShowLinkInput] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');
    const [showColors, setShowColors] = useState(false);
    const [showHighlight, setShowHighlight] = useState(false);
    const linkInputRef = useRef<HTMLInputElement>(null);

    const updatePosition = useCallback(() => {
        if (!containerRef.current) return;

        if (!hasSelection()) {
            setVisible(false);
            return;
        }

        const sel = window.getSelection();
        if (!sel || sel.rangeCount === 0) return;

        const range = sel.getRangeAt(0);
        if (!containerRef.current.contains(range.commonAncestorContainer)) {
            setVisible(false);
            return;
        }

        const rect = getSelectionRect();
        if (!rect) {
            setVisible(false);
            return;
        }

        const containerRect = containerRef.current.getBoundingClientRect();
        const toolbarWidth = 380;
        const toolbarHeight = 40;

        let left = rect.left + rect.width / 2 - containerRect.left - toolbarWidth / 2;
        left = Math.max(0, Math.min(left, containerRect.width - toolbarWidth));

        const top = rect.top - containerRect.top - toolbarHeight - 8;

        setPosition({ top, left });
        setActiveFormats(getActiveFormats());
        setVisible(true);
        setShowColors(false);
        setShowHighlight(false);

        const existingLink = getCurrentLink();
        if (existingLink) {
            setLinkUrl(existingLink);
        }
    }, [containerRef]);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const handleSelectionChange = () => {
            requestAnimationFrame(updatePosition);
        };

        document.addEventListener('selectionchange', handleSelectionChange);
        return () => {
            document.removeEventListener('selectionchange', handleSelectionChange);
        };
    }, [containerRef, updatePosition]);

    const handleFormatAction = useCallback(
        (action: () => void) => {
            action();
            onFormatChange?.();
            requestAnimationFrame(() => {
                setActiveFormats(getActiveFormats());
            });
        },
        [onFormatChange]
    );

    const handleInsertLink = useCallback(() => {
        if (linkUrl.trim()) {
            insertLink(linkUrl.trim());
            onFormatChange?.();
        }
        setShowLinkInput(false);
        setLinkUrl('');
    }, [linkUrl, onFormatChange]);

    const handleRemoveLink = useCallback(() => {
        removeLink();
        onFormatChange?.();
        setShowLinkInput(false);
    }, [onFormatChange]);

    if (!visible) return null;

    return (
        <div
            ref={toolbarRef}
            className="absolute z-50 flex items-center gap-0.5 rounded-lg bg-[#1A2332] shadow-xl border border-white/10 px-1.5 py-1 transition-all"
            style={{
                top: position.top,
                left: position.left,
            }}
            role="toolbar"
            aria-label="Text formatting"
            onMouseDown={(e) => e.preventDefault()}
        >
            {showLinkInput ? (
                <div className="flex items-center gap-1 px-1">
                    <input
                        ref={linkInputRef}
                        type="url"
                        value={linkUrl}
                        onChange={(e) => setLinkUrl(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleInsertLink();
                            if (e.key === 'Escape') setShowLinkInput(false);
                        }}
                        placeholder="https://…"
                        className="w-48 px-2 py-1 text-xs bg-white/10 text-white rounded border border-white/20 focus:outline-none focus:border-[#1D5394]"
                        autoFocus
                    />
                    <button
                        type="button"
                        onClick={handleInsertLink}
                        onMouseDown={(e) => e.preventDefault()}
                        className="px-2 py-1 text-xs bg-[#1D5394] text-white rounded hover:bg-[#174680]"
                    >
                        Apply
                    </button>
                    {activeFormats.has('link') && (
                        <button
                            type="button"
                            onClick={handleRemoveLink}
                            onMouseDown={(e) => e.preventDefault()}
                            className="p-1 text-red-400 hover:text-red-300"
                            title="Remove link"
                        >
                            <Unlink size={14} />
                        </button>
                    )}
                </div>
            ) : (
                <>
                    <ToolbarButton
                        icon={<Bold size={14} />}
                        label="Bold (Ctrl+B)"
                        active={activeFormats.has('bold')}
                        onClick={() => handleFormatAction(toggleBold)}
                    />
                    <ToolbarButton
                        icon={<Italic size={14} />}
                        label="Italic (Ctrl+I)"
                        active={activeFormats.has('italic')}
                        onClick={() => handleFormatAction(toggleItalic)}
                    />
                    <ToolbarButton
                        icon={<Underline size={14} />}
                        label="Underline (Ctrl+U)"
                        active={activeFormats.has('underline')}
                        onClick={() => handleFormatAction(toggleUnderline)}
                    />
                    <ToolbarButton
                        icon={<Strikethrough size={14} />}
                        label="Strikethrough"
                        active={activeFormats.has('strikethrough')}
                        onClick={() => handleFormatAction(toggleStrikethrough)}
                    />
                    <ToolbarButton
                        icon={<Code size={14} />}
                        label="Inline Code"
                        active={activeFormats.has('code')}
                        onClick={() => handleFormatAction(toggleInlineCode)}
                    />

                    <ToolbarDivider />

                    <ToolbarButton
                        icon={<Superscript size={14} />}
                        label="Superscript"
                        onClick={() => handleFormatAction(() => execInlineCommand('superscript'))}
                    />
                    <ToolbarButton
                        icon={<Subscript size={14} />}
                        label="Subscript"
                        onClick={() => handleFormatAction(() => execInlineCommand('subscript'))}
                    />

                    <ToolbarDivider />

                    <ToolbarButton
                        icon={<LinkIcon size={14} />}
                        label="Insert Link"
                        active={activeFormats.has('link')}
                        onClick={() => {
                            setShowLinkInput(true);
                            setLinkUrl(getCurrentLink() ?? 'https://');
                        }}
                    />

                    <ToolbarDivider />

                    {/* Text color */}
                    <div className="relative">
                        <ToolbarButton
                            icon={<Palette size={14} />}
                            label="Text Color"
                            onClick={() => {
                                setShowColors(!showColors);
                                setShowHighlight(false);
                            }}
                        />
                        {showColors && (
                            <div className="absolute top-full left-0 mt-1 p-1.5 bg-[#1A2332] rounded-lg shadow-xl border border-white/10 flex gap-1 z-50">
                                {TEXT_COLORS.map((color) => (
                                    <button
                                        key={color.value}
                                        type="button"
                                        onClick={() => {
                                            handleFormatAction(() => setTextColor(color.value));
                                            setShowColors(false);
                                        }}
                                        onMouseDown={(e) => e.preventDefault()}
                                        className="w-6 h-6 rounded-full border border-white/20 hover:scale-110 transition-transform"
                                        style={{ backgroundColor: color.value }}
                                        title={color.label}
                                        aria-label={`Text color: ${color.label}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Highlight color */}
                    <div className="relative">
                        <ToolbarButton
                            icon={<Highlighter size={14} />}
                            label="Highlight"
                            onClick={() => {
                                setShowHighlight(!showHighlight);
                                setShowColors(false);
                            }}
                        />
                        {showHighlight && (
                            <div className="absolute top-full left-0 mt-1 p-1.5 bg-[#1A2332] rounded-lg shadow-xl border border-white/10 flex gap-1 z-50">
                                {HIGHLIGHT_COLORS.map((color) => (
                                    <button
                                        key={color.value}
                                        type="button"
                                        onClick={() => {
                                            handleFormatAction(() =>
                                                setHighlightColor(color.value)
                                            );
                                            setShowHighlight(false);
                                        }}
                                        onMouseDown={(e) => e.preventDefault()}
                                        className="w-6 h-6 rounded-full border border-white/20 hover:scale-110 transition-transform"
                                        style={{
                                            backgroundColor:
                                                color.value === 'transparent'
                                                    ? 'white'
                                                    : color.value,
                                        }}
                                        title={color.label}
                                        aria-label={`Highlight: ${color.label}`}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    <ToolbarDivider />

                    <ToolbarButton
                        icon={<RemoveFormatting size={14} />}
                        label="Clear Formatting"
                        onClick={() => handleFormatAction(clearFormatting)}
                    />
                </>
            )}
        </div>
    );
}
