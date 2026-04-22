type TranslateFn = (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;

function toSupplementaryKey(value: string): string {
    return value
        .trim()
        .toLocaleLowerCase('pl-PL')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .replace(/_+/g, '_');
}

function translateSegment(segment: string, t: TranslateFn): string {
    const key = toSupplementaryKey(segment);
    if (!key) return segment;
    return t(`pricing.supplementaryContent.${key}`, segment);
}

/**
 * Localizes free-form supplementary pricing copy used in:
 * - "Price includes"
 * - "Additional costs"
 *
 * It first attempts a full-string translation key, then falls back
 * to line-by-line translation while preserving bullet markers.
 */
export function localizeSupplementaryContent(value: string, t: TranslateFn): string {
    const wholeValue = value.trim();
    if (!wholeValue) return value;

    const wholeKey = toSupplementaryKey(wholeValue);
    if (wholeKey) {
        const translatedWhole = t(`pricing.supplementaryContent.${wholeKey}`, wholeValue);
        if (translatedWhole !== wholeValue) {
            return translatedWhole;
        }
    }

    const lines = value.split('\n');
    return lines
        .map((line) => {
            const match = line.match(/^(\s*[•❖*\-]\s*)?(.*)$/);
            if (!match) return line;
            const prefix = match[1] ?? '';
            const body = match[2] ?? '';
            const trimmedBody = body.trim();
            if (!trimmedBody) return line;
            const translatedBody = translateSegment(trimmedBody, t);
            return `${prefix}${translatedBody}`;
        })
        .join('\n');
}

