'use client';

import { useEffect, useId, useState } from 'react';
import type { TypingSuggestion } from '@/features/procedures/aiOrchestration/types';

export interface ProcedureFieldSuggestionsProps {
    suggestions: TypingSuggestion[];
    enabled: boolean;
    open: boolean;
    activeIndex: number;
    listLabel: string;
    onApply: (suggestion: TypingSuggestion) => void;
    onActiveChange: (index: number) => void;
}

/**
 * Lightweight suggestion list with keyboard navigation (Arrow keys, Enter, Escape).
 */
export default function ProcedureFieldSuggestions({
    suggestions,
    enabled,
    open,
    activeIndex,
    listLabel,
    onApply,
    onActiveChange,
}: ProcedureFieldSuggestionsProps) {
    const listId = useId();

    if (!enabled || suggestions.length === 0) {
        return null;
    }

    const visible = open && suggestions.length > 0;

    return (
        <div className="relative">
            {visible && (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label={listLabel}
                    className="absolute z-40 mt-1 max-h-48 w-full overflow-auto rounded-lg border border-[#D4DCE5] bg-white py-1 shadow-lg"
                >
                    {suggestions.map((s, index) => (
                        <li
                            key={s.id}
                            id={`${listId}-opt-${index}`}
                            role="option"
                            aria-selected={index === activeIndex}
                            className={`cursor-pointer px-3 py-2 text-left text-xs ${
                                index === activeIndex
                                    ? 'bg-[#EEF3FA] text-[#1A2332]'
                                    : 'text-[#2D202C]'
                            }`}
                            onMouseEnter={() => onActiveChange(index)}
                            onMouseDown={(e) => {
                                e.preventDefault();
                                onApply(s);
                            }}
                        >
                            <span className="font-medium">{s.label}</span>
                            {s.value && s.kind === 'keyword' && (
                                <span className="ml-2 text-[#5A6A7E]">→ {s.value}</span>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            <span className="sr-only" aria-live="polite">
                {visible ? `${listLabel}: ${suggestions.length}` : ''}
            </span>
        </div>
    );
}

export function useProcedureFieldSuggestionKeyboard(params: {
    suggestions: TypingSuggestion[];
    enabled: boolean;
    onApply: (suggestion: TypingSuggestion) => void;
}): {
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
    onFocus: () => void;
    onBlur: () => void;
    open: boolean;
    setOpen: (v: boolean) => void;
    activeIndex: number;
    setActiveIndex: (n: number | ((p: number) => number)) => void;
} {
    const [open, setOpen] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);

    useEffect(() => {
        setActiveIndex(0);
    }, [params.suggestions]);

    const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        if (!params.enabled || params.suggestions.length === 0) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => Math.min(params.suggestions.length - 1, i + 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            setActiveIndex((i) => Math.max(0, i - 1));
        } else if (e.key === 'Enter' && open && params.suggestions[activeIndex]) {
            e.preventDefault();
            params.onApply(params.suggestions[activeIndex]);
            setOpen(false);
        } else if (e.key === 'Escape' && open) {
            e.preventDefault();
            setOpen(false);
        }
    };

    return {
        onKeyDown,
        onFocus: () => setOpen(true),
        onBlur: () => {
            window.setTimeout(() => setOpen(false), 120);
        },
        open,
        setOpen,
        activeIndex,
        setActiveIndex,
    };
}
