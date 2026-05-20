import 'server-only';

import { and, eq } from 'drizzle-orm';

import { db, query } from '@/db/drizzle';
import { pageSeoOverrides, seoOperationLog } from '@/db/schema';
import { isSchemaCompatibilityError } from '@/lib/dbSchemaCompatibility';
import { log } from '@/lib/logger';
import { SEO_CONFIG } from '@/features/seo/services/seoConfig';
import type {
    SupportedLocale,
    GeographicMetadata,
    LocalBusinessMetadata,
} from '@/features/seo/types/seoCommandCenter';

const LEGACY_OVERRIDE_SELECT = `
    SELECT
        id,
        page_key,
        locale,
        title_tag,
        meta_description,
        canonical_url,
        h1_override,
        focus_keywords,
        meta_robots,
        noindex,
        og_title,
        og_description,
        og_image_url,
        og_image_alt,
        twitter_card,
        twitter_title,
        twitter_description,
        hreflang_overrides,
        schema_markup,
        breadcrumbs_enabled,
        seo_score,
        updated_by,
        created_at,
        updated_at
    FROM page_seo_overrides
    WHERE page_key = $1 AND locale = $2
    LIMIT 1
`;

type LegacyOverrideRow = {
    id: number;
    page_key: string;
    locale: string;
    title_tag: string | null;
    meta_description: string | null;
    canonical_url: string | null;
    h1_override: string | null;
    focus_keywords: string | null;
    meta_robots: string | null;
    noindex: number;
    og_title: string | null;
    og_description: string | null;
    og_image_url: string | null;
    og_image_alt: string | null;
    twitter_card: string | null;
    twitter_title: string | null;
    twitter_description: string | null;
    hreflang_overrides: unknown;
    schema_markup: unknown;
    breadcrumbs_enabled: number;
    seo_score: number | null;
    updated_by: number | null;
    created_at: Date | string;
    updated_at: Date | string;
};

type OverrideSourceRow = typeof pageSeoOverrides.$inferSelect | LegacyOverrideRow;

export type PageSeoOverrideEditorPayload = {
    id: number;
    pageKey: string;
    locale: SupportedLocale;
    core: {
        titleTag: string;
        metaDescription: string;
        metaKeywords: string;
        canonicalUrl: string;
        metaRobots: string;
        h1Override: string;
        focusKeywords: string[];
    };
    openGraph: {
        ogTitle: string;
        ogDescription: string;
        ogImageUrl: string;
        ogImageAlt: string;
        ogType: string;
        ogLocale: SupportedLocale;
        ogSiteName: string;
    };
    twitter: {
        twitterCard: string;
        twitterTitle: string;
        twitterDescription: string;
        twitterImageUrl: string;
        twitterImageAlt: string;
    };
    geographic: GeographicMetadata;
    localBusiness: LocalBusinessMetadata;
    schemaIds: string[];
    customSchemas: [];
    hreflangOverrides: Partial<Record<SupportedLocale, string>>;
    breadcrumbsEnabled: boolean;
    speakableEnabled: boolean;
    ampEnabled: boolean;
    aiGenerated: boolean;
    aiPrompt: string;
    lastAiGeneratedAt?: string;
    seoScore: number;
    validationErrors: string[];
    warnings: string[];
    createdAt: string;
    updatedAt: string;
    updatedBy?: number;
};

function safeArray(v: unknown): string[] {
    if (Array.isArray(v)) return v as string[];
    return [];
}

function safeObject<T>(v: unknown): T | null {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as T;
    return null;
}

function toIsoString(value: Date | string | null | undefined): string {
    if (!value) return new Date().toISOString();
    if (value instanceof Date) return value.toISOString();
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? new Date().toISOString() : parsed.toISOString();
}

function buildFallbackGeographic(): GeographicMetadata {
    return {
        geoRegion: 'PL-32',
        geoPlacename: SEO_CONFIG.clinic.address.addressLocality,
        geoPosition: `${SEO_CONFIG.clinic.geo.latitude};${SEO_CONFIG.clinic.geo.longitude}`,
        icbm: `${SEO_CONFIG.clinic.geo.latitude}, ${SEO_CONFIG.clinic.geo.longitude}`,
        geoCountry: SEO_CONFIG.clinic.address.addressCountry,
        geoLocation: {
            latitude: SEO_CONFIG.clinic.geo.latitude,
            longitude: SEO_CONFIG.clinic.geo.longitude,
        },
    };
}

function buildFallbackLocalBusiness(): LocalBusinessMetadata {
    const c = SEO_CONFIG.clinic;
    return {
        businessName: c.name,
        businessType: 'MedicalClinic',
        address: {
            streetAddress: c.address.streetAddress,
            addressLocality: c.address.addressLocality,
            addressRegion: c.address.addressRegion,
            postalCode: c.address.postalCode,
            addressCountry: c.address.addressCountry,
        },
        telephone: c.phone,
        email: c.email,
        url: SEO_CONFIG.siteUrl,
        logoUrl: SEO_CONFIG.defaultImage,
        imageUrl: SEO_CONFIG.defaultImage,
        openingHours: c.openingHours.map(
            (h) =>
                `${Array.isArray(h.dayOfWeek) ? h.dayOfWeek.join(',') : h.dayOfWeek} ${h.opens}-${h.closes}`
        ),
        priceRange: '$$',
        geoCoordinates: {
            latitude: c.geo.latitude,
            longitude: c.geo.longitude,
        },
        areaServed: ['PL', 'DE', 'GB', 'US'],
        hasMap: `https://www.google.com/maps/search/?api=1&query=${c.geo.latitude},${c.geo.longitude}`,
    };
}

function isLegacyRow(row: OverrideSourceRow): row is LegacyOverrideRow {
    return 'page_key' in row;
}

function readField<T>(row: OverrideSourceRow, camel: keyof typeof pageSeoOverrides.$inferSelect, snake: keyof LegacyOverrideRow): T | null | undefined {
    if (isLegacyRow(row)) {
        return row[snake] as T | null | undefined;
    }
    return row[camel] as T | null | undefined;
}

function mapOverrideRowToEditorPayload(
    row: OverrideSourceRow,
    locale: SupportedLocale
): PageSeoOverrideEditorPayload {
    const hreflangRaw = readField<unknown>(row, 'hreflangOverrides', 'hreflang_overrides');
    const hreflangOverrides: Partial<Record<SupportedLocale, string>> =
        safeObject<Partial<Record<SupportedLocale, string>>>(hreflangRaw) ?? {};

    const schemaIds = safeArray(
        isLegacyRow(row) ? [] : (row as typeof pageSeoOverrides.$inferSelect).schemaIds
    );

    const storedGeo = safeObject<GeographicMetadata>(
        isLegacyRow(row) ? null : (row as typeof pageSeoOverrides.$inferSelect).geographic
    );
    const geographic: GeographicMetadata = storedGeo
        ? { ...buildFallbackGeographic(), ...storedGeo }
        : buildFallbackGeographic();

    const storedLb = safeObject<LocalBusinessMetadata>(
        isLegacyRow(row) ? null : (row as typeof pageSeoOverrides.$inferSelect).localBusiness
    );
    const localBusiness: LocalBusinessMetadata = storedLb
        ? { ...buildFallbackLocalBusiness(), ...storedLb }
        : buildFallbackLocalBusiness();

    const focusKeywordsRaw = readField<string>(row, 'focusKeywords', 'focus_keywords') ?? '';
    const modernRow = isLegacyRow(row) ? null : row;
    const breadcrumbsEnabled = readField<number>(row, 'breadcrumbsEnabled', 'breadcrumbs_enabled') ?? 1;
    const seoScore = readField<number | null>(row, 'seoScore', 'seo_score') ?? 0;
    const updatedBy = readField<number | null>(row, 'updatedBy', 'updated_by') ?? undefined;
    const createdAt = readField<Date | string>(row, 'createdAt', 'created_at');
    const updatedAt = readField<Date | string>(row, 'updatedAt', 'updated_at');

    return {
        id: row.id,
        pageKey: isLegacyRow(row) ? row.page_key : row.pageKey,
        locale: (isLegacyRow(row) ? row.locale : row.locale) as SupportedLocale,

        core: {
            titleTag: readField<string>(row, 'titleTag', 'title_tag') ?? '',
            metaDescription: readField<string>(row, 'metaDescription', 'meta_description') ?? '',
            metaKeywords: focusKeywordsRaw,
            canonicalUrl: readField<string>(row, 'canonicalUrl', 'canonical_url') ?? '',
            metaRobots: readField<string>(row, 'metaRobots', 'meta_robots') ?? 'index, follow',
            h1Override: readField<string>(row, 'h1Override', 'h1_override') ?? '',
            focusKeywords: focusKeywordsRaw
                ? focusKeywordsRaw.split(',').map((k) => k.trim()).filter(Boolean)
                : [],
        },

        openGraph: {
            ogTitle: readField<string>(row, 'ogTitle', 'og_title') ?? '',
            ogDescription: readField<string>(row, 'ogDescription', 'og_description') ?? '',
            ogImageUrl: readField<string>(row, 'ogImageUrl', 'og_image_url') ?? '',
            ogImageAlt: readField<string>(row, 'ogImageAlt', 'og_image_alt') ?? '',
            ogType: 'website',
            ogLocale: locale,
            ogSiteName: SEO_CONFIG.siteName,
        },
        twitter: {
            twitterCard: readField<string>(row, 'twitterCard', 'twitter_card') ?? 'summary_large_image',
            twitterTitle: readField<string>(row, 'twitterTitle', 'twitter_title') ?? '',
            twitterDescription: readField<string>(row, 'twitterDescription', 'twitter_description') ?? '',
            twitterImageUrl: readField<string>(row, 'ogImageUrl', 'og_image_url') ?? '',
            twitterImageAlt: readField<string>(row, 'ogImageAlt', 'og_image_alt') ?? '',
        },

        geographic,
        localBusiness,
        schemaIds,
        customSchemas: [],
        hreflangOverrides,

        breadcrumbsEnabled: breadcrumbsEnabled === 1,
        speakableEnabled: modernRow?.speakableEnabled === 1,
        ampEnabled: modernRow?.ampEnabled === 1,

        aiGenerated: modernRow?.aiGenerated === 1,
        aiPrompt: modernRow?.aiPrompt ?? '',
        lastAiGeneratedAt: modernRow?.lastAiGeneratedAt?.toISOString(),

        seoScore,
        validationErrors: safeArray(modernRow?.validationErrors),
        warnings: safeArray(modernRow?.warnings),

        createdAt: toIsoString(createdAt),
        updatedAt: toIsoString(updatedAt),
        updatedBy: updatedBy ?? undefined,
    };
}

async function fetchLegacyOverride(pageKey: string, locale: SupportedLocale): Promise<LegacyOverrideRow | null> {
    const { rows } = await query<LegacyOverrideRow>(LEGACY_OVERRIDE_SELECT, [pageKey, locale]);
    return rows[0] ?? null;
}

export async function fetchPageSeoOverrideForEditor(
    pageKey: string,
    locale: SupportedLocale
): Promise<PageSeoOverrideEditorPayload | null> {
    try {
        const rows = await db
            .select()
            .from(pageSeoOverrides)
            .where(and(eq(pageSeoOverrides.pageKey, pageKey), eq(pageSeoOverrides.locale, locale)))
            .limit(1);

        if (!rows[0]) return null;
        return mapOverrideRowToEditorPayload(rows[0], locale);
    } catch (error) {
        if (!isSchemaCompatibilityError(error)) {
            throw error;
        }

        log.warn('Page SEO override schema is pre-v3; using legacy column projection', {
            pageKey,
            locale,
            error,
        });

        const legacyRow = await fetchLegacyOverride(pageKey, locale);
        if (!legacyRow) return null;
        return mapOverrideRowToEditorPayload(legacyRow, locale);
    }
}

type SaveOverrideInput = {
    pageKey: string;
    locale: string;
    core?: Record<string, unknown>;
    openGraph?: Record<string, unknown>;
    twitter?: Record<string, unknown>;
    geographic?: Record<string, unknown> | null;
    localBusiness?: Record<string, unknown> | null;
    hreflangOverrides?: Record<string, string>;
    schemaIds?: string[];
    breadcrumbsEnabled?: boolean;
    speakableEnabled?: boolean;
    ampEnabled?: boolean;
    aiGenerated?: boolean;
    aiPrompt?: string;
    lastAiGeneratedAt?: string;
    seoScore?: number;
    validationErrors?: string[];
    warnings?: string[];
};

async function saveLegacyOverride(
    body: SaveOverrideInput,
    updatedBy: number
): Promise<{ id: number; created: boolean }> {
    const now = new Date();
    const focusKeywords = Array.isArray(body.core?.focusKeywords)
        ? (body.core.focusKeywords as string[]).join(', ')
        : ((body.core?.focusKeywords as string) || null);
    const metaRobots = (body.core?.metaRobots as string) || 'index, follow';

    const existing = await query<{ id: number }>(
        'SELECT id FROM page_seo_overrides WHERE page_key = $1 AND locale = $2 LIMIT 1',
        [body.pageKey, body.locale]
    );

    const values = [
        body.pageKey,
        body.locale,
        (body.core?.titleTag as string) || null,
        (body.core?.metaDescription as string) || null,
        (body.core?.canonicalUrl as string) || null,
        (body.core?.h1Override as string) || null,
        focusKeywords,
        metaRobots,
        metaRobots.includes('noindex') ? 1 : 0,
        (body.openGraph?.ogTitle as string) || null,
        (body.openGraph?.ogDescription as string) || null,
        (body.openGraph?.ogImageUrl as string) || null,
        (body.openGraph?.ogImageAlt as string) || null,
        (body.twitter?.twitterCard as string) || 'summary_large_image',
        (body.twitter?.twitterTitle as string) || null,
        (body.twitter?.twitterDescription as string) || null,
        body.hreflangOverrides ? JSON.stringify(body.hreflangOverrides) : null,
        body.breadcrumbsEnabled === false ? 0 : 1,
        body.seoScore ?? null,
        updatedBy,
        now,
    ];

    if (existing.rows[0]) {
        const { rows } = await query<{ id: number }>(
            `
            UPDATE page_seo_overrides SET
                title_tag = $3,
                meta_description = $4,
                canonical_url = $5,
                h1_override = $6,
                focus_keywords = $7,
                meta_robots = $8,
                noindex = $9,
                og_title = $10,
                og_description = $11,
                og_image_url = $12,
                og_image_alt = $13,
                twitter_card = $14,
                twitter_title = $15,
                twitter_description = $16,
                hreflang_overrides = $17::json,
                breadcrumbs_enabled = $18,
                seo_score = $19,
                updated_by = $20,
                updated_at = $21
            WHERE id = $22
            RETURNING id
            `,
            [...values, existing.rows[0].id]
        );
        return { id: rows[0].id, created: false };
    }

    const { rows } = await query<{ id: number }>(
        `
        INSERT INTO page_seo_overrides (
            page_key,
            locale,
            title_tag,
            meta_description,
            canonical_url,
            h1_override,
            focus_keywords,
            meta_robots,
            noindex,
            og_title,
            og_description,
            og_image_url,
            og_image_alt,
            twitter_card,
            twitter_title,
            twitter_description,
            hreflang_overrides,
            breadcrumbs_enabled,
            seo_score,
            updated_by,
            created_at,
            updated_at
        ) VALUES (
            $1, $2, $3, $4, $5, $6, $7, $8, $9,
            $10, $11, $12, $13, $14, $15, $16, $17::json,
            $18, $19, $20, $21, $21
        )
        RETURNING id
        `,
        values
    );

    return { id: rows[0].id, created: true };
}

async function logSeoOperation(
    operationType: 'update_override' | 'create_override',
    entityId: string,
    body: SaveOverrideInput,
    admin: { id: number; email: string },
    newValues: Record<string, unknown>
): Promise<void> {
    try {
        await db.insert(seoOperationLog).values({
            operationType,
            entityType: 'page_seo_override',
            entityId,
            pageKey: body.pageKey,
            locale: body.locale,
            adminId: admin.id,
            adminEmail: admin.email,
            newValues,
            status: 'success',
            createdAt: new Date(),
        });
    } catch (error) {
        if (isSchemaCompatibilityError(error)) {
            log.warn('seo_operation_log unavailable; skipping audit entry', {
                pageKey: body.pageKey,
                locale: body.locale,
            });
            return;
        }
        throw error;
    }
}

export async function savePageSeoOverrideFromEditor(
    body: SaveOverrideInput,
    admin: { id: number; email: string }
): Promise<{ id: number; created: boolean }> {
    const now = new Date();
    const data = {
        pageKey: body.pageKey,
        locale: body.locale,
        titleTag: (body.core?.titleTag as string) || null,
        metaDescription: (body.core?.metaDescription as string) || null,
        focusKeywords: Array.isArray(body.core?.focusKeywords)
            ? (body.core.focusKeywords as string[]).join(', ')
            : (body.core?.focusKeywords as string) || null,
        canonicalUrl: (body.core?.canonicalUrl as string) || null,
        metaRobots: (body.core?.metaRobots as string) || 'index, follow',
        h1Override: (body.core?.h1Override as string) || null,
        noindex: (body.core?.metaRobots as string)?.includes('noindex') ? 1 : 0,
        ogTitle: (body.openGraph?.ogTitle as string) || null,
        ogDescription: (body.openGraph?.ogDescription as string) || null,
        ogImageUrl: (body.openGraph?.ogImageUrl as string) || null,
        ogImageAlt: (body.openGraph?.ogImageAlt as string) || null,
        twitterCard: (body.twitter?.twitterCard as string) || 'summary_large_image',
        twitterTitle: (body.twitter?.twitterTitle as string) || null,
        twitterDescription: (body.twitter?.twitterDescription as string) || null,
        geographic: body.geographic ?? null,
        localBusiness: body.localBusiness ?? null,
        schemaIds: body.schemaIds ?? [],
        hreflangOverrides: body.hreflangOverrides ?? null,
        breadcrumbsEnabled: body.breadcrumbsEnabled ? 1 : 0,
        speakableEnabled: body.speakableEnabled ? 1 : 0,
        ampEnabled: body.ampEnabled ? 1 : 0,
        aiGenerated: body.aiGenerated ? 1 : 0,
        aiPrompt: body.aiPrompt || null,
        lastAiGeneratedAt: body.lastAiGeneratedAt ? new Date(body.lastAiGeneratedAt) : null,
        seoScore: body.seoScore || null,
        validationErrors: body.validationErrors ?? [],
        warnings: body.warnings ?? [],
        updatedAt: now,
        updatedBy: admin.id,
    };

    try {
        const existingRows = await db
            .select({ id: pageSeoOverrides.id })
            .from(pageSeoOverrides)
            .where(and(eq(pageSeoOverrides.pageKey, body.pageKey!), eq(pageSeoOverrides.locale, body.locale!)))
            .limit(1);
        const existing = existingRows[0];

        let result;
        if (existing) {
            [result] = await db
                .update(pageSeoOverrides)
                .set(data)
                .where(eq(pageSeoOverrides.id, existing.id))
                .returning({ id: pageSeoOverrides.id });
        } else {
            [result] = await db
                .insert(pageSeoOverrides)
                .values({ ...data, createdAt: now })
                .returning({ id: pageSeoOverrides.id });
        }

        await logSeoOperation(
            existing ? 'update_override' : 'create_override',
            String(result.id),
            body,
            admin,
            data
        );

        return { id: result.id, created: !existing };
    } catch (error) {
        if (!isSchemaCompatibilityError(error)) {
            throw error;
        }

        log.warn('Page SEO override schema is pre-v3; using legacy upsert', {
            pageKey: body.pageKey,
            locale: body.locale,
            error,
        });

        const legacyResult = await saveLegacyOverride(body, admin.id);
        await logSeoOperation(
            legacyResult.created ? 'create_override' : 'update_override',
            String(legacyResult.id),
            body,
            admin,
            data
        );
        return legacyResult;
    }
}
