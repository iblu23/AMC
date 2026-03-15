import { safeJsonStringify } from '@/lib/safeJson';

export function serializeJsonLd(data: unknown, pretty = false): string {
    const spacing = pretty ? 2 : undefined;

    return safeJsonStringify(data, spacing)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028/g, '\\u2028')
        .replace(/\u2029/g, '\\u2029');
}

export function buildJsonLdScriptTag(data: unknown, pretty = false): string {
    return `<script type="application/ld+json">${serializeJsonLd(data, pretty)}</script>`;
}
