export const CONTENT_SEO_CONFIG_KEY = 'content_seo_config';

export interface ContentSeoConfig {
    freshnessThresholdDays: number;
    updatedAt?: string;
}

const DEFAULTS: ContentSeoConfig = {
    freshnessThresholdDays: 365,
};

export function normalizeContentSeoConfig(raw: unknown): ContentSeoConfig {
    const src = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};

    const days = Number(src.freshnessThresholdDays);

    return {
        freshnessThresholdDays: Number.isFinite(days) && days > 0 ? days : DEFAULTS.freshnessThresholdDays,
        updatedAt: typeof src.updatedAt === 'string' ? src.updatedAt : undefined,
    };
}
