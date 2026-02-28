'use client';

import React, { useRef, useCallback, useEffect } from 'react';

interface EditableContentProps {
    html: string;
    onChange: (html: string) => void;
    onFocus?: () => void;
    onBlur?: () => void;
    onKeyDown?: (e: React.KeyboardEvent) => void;
    className?: string;
    placeholder?: string;
    tagName?: keyof React.JSX.IntrinsicElements;
    disabled?: boolean;
    'aria-label'?: string;
}

/**
 * Controlled contentEditable wrapper that preserves cursor position.
 * Uses innerHTML for rich text support (bold, italic, links, etc.)
 */
export default function EditableContent({
    html,
    onChange,
    onFocus,
    onBlur,
    onKeyDown,
    className = '',
    placeholder,
    tagName: Tag = 'div',
    disabled = false,
    'aria-label': ariaLabel,
}: EditableContentProps) {
    const ref = useRef<HTMLElement>(null);
    const lastHtmlRef = useRef(html);
    const isComposingRef = useRef(false);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (html !== lastHtmlRef.current) {
            lastHtmlRef.current = html;
            if (el.innerHTML !== html) {
                el.innerHTML = html;
            }
        }
    }, [html]);

    const handleInput = useCallback(() => {
        if (isComposingRef.current) return;
        const el = ref.current;
        if (!el) return;
        const newHtml = el.innerHTML;
        if (newHtml !== lastHtmlRef.current) {
            lastHtmlRef.current = newHtml;
            onChange(newHtml);
        }
    }, [onChange]);

    const handleCompositionStart = useCallback(() => {
        isComposingRef.current = true;
    }, []);

    const handleCompositionEnd = useCallback(() => {
        isComposingRef.current = false;
        handleInput();
    }, [handleInput]);

    const handlePaste = useCallback(
        (e: React.ClipboardEvent) => {
            e.preventDefault();
            const text =
                e.clipboardData.getData('text/html') || e.clipboardData.getData('text/plain');
            document.execCommand('insertHTML', false, text);
            const el = ref.current;
            if (el) {
                const newHtml = el.innerHTML;
                lastHtmlRef.current = newHtml;
                onChange(newHtml);
            }
        },
        [onChange]
    );

    const TagComponent = Tag as React.ElementType;

    return (
        <TagComponent
            ref={ref}
            contentEditable={!disabled}
            suppressContentEditableWarning
            onInput={handleInput}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            onFocus={onFocus}
            onBlur={onBlur}
            onKeyDown={onKeyDown}
            onPaste={handlePaste}
            className={`outline-none ${className}`}
            data-placeholder={placeholder}
            aria-label={ariaLabel}
            dangerouslySetInnerHTML={{ __html: html }}
            role="textbox"
            aria-multiline="true"
        />
    );
}
