export function normalizeTextList(rows: string[]): string[] {
    return rows
        .map((r) => r.trim())
        .filter((r) => r.length > 0);
}

export function normalizeUrl(value: string): string {
    try {
        const url = new URL(value);
        return url.href;
    } catch {
        return value.startsWith('/') || value.startsWith('.')
            ? value
            : `/${value}`;
    }
}

export function normalizeProcedureNames(
    items: Array<{ id: string; name: string }>
): Array<{ id: string; name: string }> {
    return items
        .map((item) => ({
            ...item,
            name: item.name.trim(),
        }))
        .filter((item) => item.name.length > 0)
        .sort((a, b) => a.name.localeCompare(b.name, 'pl-PL'));
}

export function normalizeOrderKey(value: string): string {
    return value.trim().toLocaleLowerCase('pl-PL');
}

export function normalizeSimplifiedPricingConfig(
    config: Record<string, unknown>
): Record<string, unknown> {
    const normalized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(config)) {
        if (typeof value === 'string') {
            normalized[key] = value.trim();
        } else if (Array.isArray(value)) {
            normalized[key] = value.filter((v) => v != null);
        } else {
            normalized[key] = value;
        }
    }
    return normalized;
}

export function normalizeSeoSlug(text: string): string {
    return text
        .toLowerCase()
        .replace(/[ąćęłńóśźż]/g, (char) => {
            const map: Record<string, string> = {
                ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n',
                ó: 'o', ś: 's', ź: 'z', ż: 'z',
            };
            return map[char] || char;
        })
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}