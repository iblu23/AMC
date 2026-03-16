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

export function buildJsonLdScriptTag(data: unknown, pretty = false, nonce?: string): string {
    const nonceAttribute = nonce ? ` nonce="${nonce}"` : '';
    return `<script type="application/ld+json"${nonceAttribute}>${serializeJsonLd(data, pretty)}</script>`;
}
