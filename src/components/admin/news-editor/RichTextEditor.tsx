'use client';

import React, { useRef, useCallback } from 'react';
import {
    Bold,
    Italic,
    Underline,
    Heading1,
    Heading2,
    Heading3,
    List,
    ListOrdered,
    Link as LinkIcon,
    Quote,
    Code,
} from 'lucide-react';

interface RichTextEditorProps {
    value: string;
    onChange: (html: string) => void;
    focusKeyword?: string;
    placeholder?: string;
}

interface ToolbarAction {
    icon: React.ReactNode;
    label: string;
    tag: string;
    block?: boolean;
}

const TOOLBAR_ACTIONS: ToolbarAction[] = [
    { icon: <Bold size={16} />, label: 'Bold', tag: 'strong' },
    { icon: <Italic size={16} />, label: 'Italic', tag: 'em' },
    { icon: <Underline size={16} />, label: 'Underline', tag: 'u' },
    { icon: <Heading1 size={16} />, label: 'Heading 1', tag: 'h1', block: true },
    { icon: <Heading2 size={16} />, label: 'Heading 2', tag: 'h2', block: true },
    { icon: <Heading3 size={16} />, label: 'Heading 3', tag: 'h3', block: true },
    { icon: <List size={16} />, label: 'Bullet List', tag: 'ul', block: true },
    { icon: <ListOrdered size={16} />, label: 'Numbered List', tag: 'ol', block: true },
    { icon: <Quote size={16} />, label: 'Blockquote', tag: 'blockquote', block: true },
    { icon: <Code size={16} />, label: 'Code', tag: 'code' },
    { icon: <LinkIcon size={16} />, label: 'Link', tag: 'a' },
];

function highlightKeyword(html: string, keyword: string): string {
    if (!keyword.trim()) return html;
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    return html.replace(/(<[^>]*>)|([^<]+)/g, (_match, tag: string, text: string) => {
        if (tag) return tag;
        if (text)
            return text.replace(
                regex,
                '<mark class="bg-yellow-200 dark:bg-yellow-800 rounded px-0.5">$1</mark>'
            );
        return '';
    });
}

export default function RichTextEditor({
    value,
    onChange,
    focusKeyword = '',
    placeholder = 'Start writing your article…',
}: RichTextEditorProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const insertTag = useCallback(
        (action: ToolbarAction) => {
            const ta = textareaRef.current;
            if (!ta) return;

            const start = ta.selectionStart;
            const end = ta.selectionEnd;
            const selected = value.slice(start, end);
            const { tag, block } = action;

            let replacement: string;
            if (tag === 'a') {
                const url = 'https://';
                replacement = selected
                    ? `<a href="${url}">${selected}</a>`
                    : `<a href="${url}">link text</a>`;
            } else if (tag === 'ul' || tag === 'ol') {
                const items = selected
                    ? selected
                          .split('\n')
                          .map((line) => `  <li>${line}</li>`)
                          .join('\n')
                    : '  <li>Item</li>';
                replacement = `<${tag}>\n${items}\n</${tag}>`;
            } else if (block) {
                replacement = `<${tag}>${selected || 'Heading'}</${tag}>`;
            } else {
                replacement = `<${tag}>${selected || tag}</${tag}>`;
            }

            const newValue = value.slice(0, start) + replacement + value.slice(end);
            onChange(newValue);

            requestAnimationFrame(() => {
                if (ta) {
                    ta.selectionStart = start;
                    ta.selectionEnd = start + replacement.length;
                    ta.focus();
                }
            });
        },
        [value, onChange]
    );

    const previewHtml = focusKeyword ? highlightKeyword(value, focusKeyword) : value;

    return (
        <div className="rounded-lg border border-gray-200 dark:border-gray-700">
            <div
                className="flex flex-wrap gap-0.5 border-b border-gray-200 bg-gray-50 p-1.5 dark:border-gray-700 dark:bg-gray-800"
                role="toolbar"
                aria-label="Text formatting"
            >
                {TOOLBAR_ACTIONS.map((action) => (
                    <button
                        key={action.label}
                        type="button"
                        onClick={() => insertTag(action)}
                        title={action.label}
                        aria-label={action.label}
                        className="rounded p-1.5 text-gray-600 hover:bg-gray-200 hover:text-gray-900 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-100"
                    >
                        {action.icon}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-x lg:divide-y-0 divide-gray-200 dark:divide-gray-700">
                <div className="relative">
                    <label htmlFor="article-content-editor" className="sr-only">
                        Article content
                    </label>
                    <textarea
                        id="article-content-editor"
                        ref={textareaRef}
                        value={value}
                        onChange={(e) => onChange(e.target.value)}
                        placeholder={placeholder}
                        rows={20}
                        className="w-full resize-none bg-transparent p-4 font-mono text-sm text-gray-900 placeholder-gray-400 focus:outline-none dark:text-gray-100 dark:placeholder-gray-500"
                        aria-label="Article content editor"
                    />
                </div>

                <div className="overflow-auto p-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Preview
                    </p>
                    {value ? (
                        <div
                            className="prose prose-sm max-w-none dark:prose-invert"
                            dangerouslySetInnerHTML={{ __html: previewHtml }}
                            aria-label="Content preview with keyword highlights"
                        />
                    ) : (
                        <p className="text-sm italic text-gray-400">
                            Content preview will appear here…
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
}
