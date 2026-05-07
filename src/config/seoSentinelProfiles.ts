export type SeoSentinelProfile =
    | 'default'
    | 'procedures'
    | 'staff'
    | 'news'
    | 'local-seo'
    | 'patient-content';

export interface SeoSentinelProfileConfig {
    weights: {
        metaTitle: number;
        metaDescription: number;
        h1: number;
        slug: number;
        schema: number;
        hreflang: number;
        aggregateRating?: number;
        focusKeywordCluster?: number;
    };
    thresholds: {
        green: number;
        yellow: number;
        publish: number;
        publishDraft: number;
    };
}

export const SEO_SENTINEL_PROFILE_CONFIGS: Record<SeoSentinelProfile, SeoSentinelProfileConfig> = {
    default: {
        weights: {
            metaTitle: 15,
            metaDescription: 15,
            h1: 10,
            slug: 10,
            schema: 20,
            hreflang: 20,
        },
        thresholds: {
            green: 80,
            yellow: 50,
            publish: 70,
            publishDraft: 60,
        },
    },
    procedures: {
        weights: {
            metaTitle: 20,
            metaDescription: 20,
            h1: 15,
            slug: 15,
            schema: 30,
            hreflang: 0,
        },
        thresholds: {
            green: 82,
            yellow: 55,
            publish: 74,
            publishDraft: 64,
        },
    },
    staff: {
        weights: {
            metaTitle: 18,
            metaDescription: 18,
            h1: 14,
            slug: 12,
            schema: 38,
            hreflang: 0,
        },
        thresholds: {
            green: 82,
            yellow: 55,
            publish: 74,
            publishDraft: 64,
        },
    },
    news: {
        weights: {
            metaTitle: 18,
            metaDescription: 18,
            h1: 12,
            slug: 14,
            schema: 24,
            hreflang: 14,
        },
        thresholds: {
            green: 80,
            yellow: 52,
            publish: 75,
            publishDraft: 62,
        },
    },
    'local-seo': {
        weights: {
            metaTitle: 14,
            metaDescription: 14,
            h1: 10,
            slug: 10,
            schema: 23,
            hreflang: 23,
            aggregateRating: 4,
            focusKeywordCluster: 2,
        },
        thresholds: {
            green: 82,
            yellow: 55,
            publish: 80,
            publishDraft: 65,
        },
    },
    'patient-content': {
        weights: {
            metaTitle: 20,
            metaDescription: 20,
            h1: 15,
            slug: 15,
            schema: 15,
            hreflang: 15,
        },
        thresholds: {
            green: 78,
            yellow: 50,
            publish: 68,
            publishDraft: 58,
        },
    },
};

export function getSeoSentinelProfileConfig(
    profile?: SeoSentinelProfile
): SeoSentinelProfileConfig {
    if (!profile) return SEO_SENTINEL_PROFILE_CONFIGS.default;
    return SEO_SENTINEL_PROFILE_CONFIGS[profile] ?? SEO_SENTINEL_PROFILE_CONFIGS.default;
}
