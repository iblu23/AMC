import type { CSSProperties } from 'react';

interface LocalSeoParagraphTextProps {
    text?: string | null;
    className?: string;
    paragraphClassName?: string;
    style?: CSSProperties;
    paragraphStyle?: CSSProperties;
}

function toParagraphs(text: string): string[] {
    const normalized = text.replace(/\r\n/g, '\n').trim();
    if (!normalized) {
        return [];
    }

    const newlineParagraphs = normalized
        .split(/\n\s*\n+/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);

    if (newlineParagraphs.length > 1) {
        return newlineParagraphs;
    }

    const lineParagraphs = normalized
        .split(/\n+/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);

    if (lineParagraphs.length > 1) {
        return lineParagraphs;
    }

    // Fallback: long single-line descriptions become sentence-based paragraphs.
    if (normalized.length > 260) {
        const sentences =
            normalized.match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((sentence) => sentence.trim()) ?? [];

        if (sentences.length >= 3) {
            const grouped: string[] = [];
            for (let i = 0; i < sentences.length; i += 2) {
                grouped.push(sentences.slice(i, i + 2).join(' '));
            }
            return grouped;
        }
    }

    return [normalized];
}

export function LocalSeoParagraphText({
    text,
    className = '',
    paragraphClassName = '',
    style,
    paragraphStyle,
}: LocalSeoParagraphTextProps) {
    const paragraphs = toParagraphs(text ?? '');

    if (paragraphs.length === 0) {
        return null;
    }

    return (
        <div className={`space-y-4 ${className}`} style={style}>
            {paragraphs.map((paragraph, index) => (
                <p
                    key={`${index}-${paragraph.slice(0, 24)}`}
                    className={paragraphClassName}
                    style={paragraphStyle}
                >
                    {paragraph}
                </p>
            ))}
        </div>
    );
}
