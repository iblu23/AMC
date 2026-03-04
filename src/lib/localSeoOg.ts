interface LocalSeoOgOverride {
    imageUrl?: string;
    imageAlt?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        return null;
    }
    return value as Record<string, unknown>;
}

function asString(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function extractImageFromOpenGraph(openGraph: Record<string, unknown>): string | undefined {
    const direct = asString(openGraph.imageUrl) ?? asString(openGraph.image);
    if (direct) return direct;

    const images = openGraph.images;
    if (Array.isArray(images) && images.length > 0) {
        const first = images[0];
        if (typeof first === 'string') {
            const trimmed = first.trim();
            return trimmed.length > 0 ? trimmed : undefined;
        }

        const firstRecord = asRecord(first);
        if (firstRecord) {
            return asString(firstRecord.url) ?? asString(firstRecord.image);
        }
    }

    return undefined;
}

export function extractLocalSeoOgOverride(schemaMarkup: unknown): LocalSeoOgOverride {
    const schema = asRecord(schemaMarkup);
    if (!schema) return {};

    const openGraph = asRecord(schema.openGraph);

    const imageUrl =
        asString(schema.ogImageUrl) ??
        asString(schema.og_image_url) ??
        asString(schema.imageUrl) ??
        asString(schema.image) ??
        (openGraph ? extractImageFromOpenGraph(openGraph) : undefined);

    const imageAlt =
        asString(schema.ogImageAlt) ??
        asString(schema.og_image_alt) ??
        asString(schema.imageAlt) ??
        (openGraph ? asString(openGraph.imageAlt) : undefined);

    return {
        imageUrl,
        imageAlt,
    };
}
