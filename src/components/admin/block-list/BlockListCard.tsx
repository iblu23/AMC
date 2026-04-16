'use client';

import { useState, type ReactNode } from 'react';
import {
    GripVertical,
    ChevronUp,
    ChevronDown,
    Copy,
    Trash2,
    ChevronDown as CollapseIcon,
} from 'lucide-react';

// ---------------------------------------------------------------------------
// Shared card wrapper for block-list items across procedure editors.
//
// Provides: index badge, drag handle (visual), move up/down, duplicate,
// remove, and collapse toggle — with consistent AMC admin styling.
// ---------------------------------------------------------------------------

export interface BlockListCardProps {
    /** 0-based index in the list */
    index: number;
    /** Total items in the list */
    total: number;
    /** Short label shown next to the index badge (e.g. block type name) */
    typeLabel?: string;
    /** Extra controls rendered between the type label and action buttons */
    headerExtra?: ReactNode;
    /** The editable content rendered inside the card body */
    children: ReactNode;
    /** Whether the card body is currently collapsed */
    collapsed?: boolean;
    /** Called when the user toggles collapse */
    onCollapseToggle?: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onDuplicate: () => void;
    onRemove: () => void;
}

export default function BlockListCard({
    index,
    total,
    typeLabel,
    headerExtra,
    children,
    collapsed: controlledCollapsed,
    onCollapseToggle,
    onMoveUp,
    onMoveDown,
    onDuplicate,
    onRemove,
}: BlockListCardProps) {
    const [internalCollapsed, setInternalCollapsed] = useState(false);
    const isCollapsed = controlledCollapsed ?? internalCollapsed;
    const toggleCollapse = onCollapseToggle ?? (() => setInternalCollapsed((v) => !v));

    return (
        <article
            className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition-shadow duration-200 ease-in-out hover:shadow-md"
            aria-label={typeLabel ? `${typeLabel} block ${index + 1}` : `Block ${index + 1}`}
        >
            {/* Header */}
            <div className="mb-3 flex items-center gap-2">
                <GripVertical className="h-4 w-4 text-[#8FA0B4]" aria-hidden="true" />
                <span className="rounded-full bg-[#EAF1FB] px-2 py-0.5 text-xs font-semibold text-[#1D5394]">
                    {index + 1}
                </span>
                {typeLabel && (
                    <span className="text-xs font-medium text-[#5A6A7E]">{typeLabel}</span>
                )}
                {headerExtra}
                <div className="flex-1" />
                <button
                    type="button"
                    onClick={onMoveUp}
                    disabled={index === 0}
                    className="rounded-lg border border-[#D4DCE5] px-2 py-1.5 text-xs transition-colors duration-200 disabled:opacity-40"
                    aria-label="Move up"
                >
                    <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={onMoveDown}
                    disabled={index === total - 1}
                    className="rounded-lg border border-[#D4DCE5] px-2 py-1.5 text-xs transition-colors duration-200 disabled:opacity-40"
                    aria-label="Move down"
                >
                    <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={onDuplicate}
                    className="rounded-lg border border-[#D4DCE5] px-2 py-1.5 text-xs transition-colors duration-200 hover:bg-[#F4F7FA]"
                    aria-label="Duplicate"
                >
                    <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={onRemove}
                    className="rounded-lg border border-red-200 bg-red-50 px-2 py-1.5 text-xs text-red-700 transition-colors duration-200 hover:bg-red-100"
                    aria-label="Remove"
                >
                    <Trash2 className="h-3.5 w-3.5" />
                </button>
                <button
                    type="button"
                    onClick={toggleCollapse}
                    className="text-xs font-medium text-[#1D5394] transition-colors duration-200"
                    aria-expanded={!isCollapsed}
                    aria-label={isCollapsed ? 'Expand' : 'Collapse'}
                >
                    <CollapseIcon
                        className={`h-4 w-4 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`}
                    />
                </button>
            </div>

            {/* Body */}
            {!isCollapsed && children}
        </article>
    );
}
