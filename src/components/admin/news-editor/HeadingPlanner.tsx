'use client';

import React from 'react';
import { Plus, Trash2, GripVertical } from 'lucide-react';
import type { HeadingItem } from '@/domains/news/types';

interface HeadingPlannerProps {
    headings: HeadingItem[];
    onChange: (headings: HeadingItem[]) => void;
    focusKeyword?: string;
}

const HEADING_LEVELS = [1, 2, 3, 4, 5, 6] as const;

function generateId(): string {
    return `h-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function HeadingPlanner({
    headings,
    onChange,
    focusKeyword = '',
}: HeadingPlannerProps) {
    const addHeading = () => {
        onChange([...headings, { id: generateId(), level: 2, text: '' }]);
    };

    const removeHeading = (id: string) => {
        onChange(headings.filter((h) => h.id !== id));
    };

    const updateHeading = (id: string, updates: Partial<HeadingItem>) => {
        onChange(headings.map((h) => (h.id === id ? { ...h, ...updates } : h)));
    };

    const hasKeyword = (text: string): boolean => {
        if (!focusKeyword.trim()) return false;
        return text.toLowerCase().includes(focusKeyword.toLowerCase());
    };

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Heading Structure
                </h3>
                <button
                    type="button"
                    onClick={addHeading}
                    className="flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-600 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400 dark:hover:bg-blue-900/50"
                    aria-label="Add heading"
                >
                    <Plus size={14} />
                    Add
                </button>
            </div>

            {headings.length === 0 ? (
                <p className="text-center text-sm italic text-gray-400 py-4">
                    Plan your heading hierarchy for better SEO structure
                </p>
            ) : (
                <ul className="space-y-2" aria-label="Heading hierarchy">
                    {headings.map((heading) => {
                        const kwPresent = hasKeyword(heading.text);
                        const indent = (heading.level - 1) * 12;
                        return (
                            <li
                                key={heading.id}
                                className="flex items-center gap-2"
                                style={{ paddingLeft: `${indent}px` }}
                            >
                                <GripVertical
                                    size={14}
                                    className="flex-shrink-0 text-gray-300 dark:text-gray-600"
                                    aria-hidden="true"
                                />
                                <select
                                    value={heading.level}
                                    onChange={(e) =>
                                        updateHeading(heading.id, {
                                            level: Number(e.target.value) as HeadingItem['level'],
                                        })
                                    }
                                    className="w-16 rounded border border-gray-200 bg-white px-1.5 py-1 text-xs font-mono dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200"
                                    aria-label={`Heading level for ${heading.text || 'new heading'}`}
                                >
                                    {HEADING_LEVELS.map((lvl) => (
                                        <option key={lvl} value={lvl}>
                                            H{lvl}
                                        </option>
                                    ))}
                                </select>
                                <div className="relative flex-1">
                                    <input
                                        type="text"
                                        value={heading.text}
                                        onChange={(e) =>
                                            updateHeading(heading.id, { text: e.target.value })
                                        }
                                        placeholder={`H${heading.level} heading text…`}
                                        className={`w-full rounded border px-2 py-1 text-sm focus:outline-none focus:ring-1 dark:bg-gray-800 dark:text-gray-100 ${
                                            kwPresent
                                                ? 'border-green-300 focus:ring-green-400 dark:border-green-700'
                                                : 'border-gray-200 focus:ring-blue-400 dark:border-gray-600'
                                        }`}
                                        aria-label={`H${heading.level} heading text`}
                                    />
                                    {kwPresent && (
                                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-green-500">
                                            ✓ kw
                                        </span>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => removeHeading(heading.id)}
                                    className="rounded p-1 text-gray-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30"
                                    aria-label={`Remove heading ${heading.text || ''}`}
                                >
                                    <Trash2 size={14} />
                                </button>
                            </li>
                        );
                    })}
                </ul>
            )}

            {focusKeyword && headings.length > 0 && (
                <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
                    {headings.some((h) => hasKeyword(h.text)) ? (
                        <span className="text-green-600 dark:text-green-400">
                            ✓ Focus keyword found in headings
                        </span>
                    ) : (
                        <span className="text-yellow-600 dark:text-yellow-400">
                            ⚠ Consider adding &quot;{focusKeyword}&quot; to a heading
                        </span>
                    )}
                </p>
            )}
        </div>
    );
}
