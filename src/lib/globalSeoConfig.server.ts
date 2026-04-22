import 'server-only';

import { eq } from 'drizzle-orm';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';

import { db } from '@/db/drizzle';
import { siteSettings } from '@/db/schema';
import { log } from '@/lib/logger';

import {
    createDefaultRobotsTxtConfig,
    createDefaultSitemapConfig,
    createEmptyGlobalSeoConfig,
    GLOBAL_SEO_CONFIG_KEY,
    normalizeGlobalSeoConfig,
    normalizeRobotsTxtConfig,
    normalizeSitemapConfig,
    ROBOTS_TXT_CONFIG_KEY,
    SITEMAP_CONFIG_KEY,
    type GlobalSeoConfig,
    type RobotsTxtConfig,
    type SitemapConfig,
} from './globalSeoConfig';

export const GLOBAL_SEO_CACHE_TAG = 'global-seo-config';

async function readSiteSettingUncached(
    key: string
): Promise<{ value: string | null; updatedAt: Date | null } | null> {
    try {
        const rows = await db
            .select({ value: siteSettings.value, updatedAt: siteSettings.updatedAt })
            .from(siteSettings)
            .where(eq(siteSettings.key, key))
            .limit(1);
        return rows[0]
            ? { value: rows[0].value ?? null, updatedAt: rows[0].updatedAt ?? null }
            : null;
    } catch (error) {
        log.error('Failed to read site setting', { key, error });
        return null;
    }
}

async function writeSiteSetting(key: string, serialized: string): Promise<Date> {
    const existing = await db
        .select({ id: siteSettings.id })
        .from(siteSettings)
        .where(eq(siteSettings.key, key))
        .limit(1);

    const now = new Date();
    if (existing[0]) {
        await db
            .update(siteSettings)
            .set({ value: serialized, updatedAt: now })
            .where(eq(siteSettings.key, key));
    } else {
        await db.insert(siteSettings).values({ key, value: serialized });
    }
    return now;
}

// ─── Global SEO defaults ────────────────────────────────────────────────────────
async function loadGlobalSeoConfigUncached(): Promise<GlobalSeoConfig> {
    const row = await readSiteSettingUncached(GLOBAL_SEO_CONFIG_KEY);
    if (!row?.value) return createEmptyGlobalSeoConfig();
    try {
        const parsed = JSON.parse(row.value);
        const normalized = normalizeGlobalSeoConfig(parsed);
        if (row.updatedAt) normalized.updatedAt = row.updatedAt.toISOString();
        return normalized;
    } catch (error) {
        log.warn('Stored global SEO config is not valid JSON', { error });
        return createEmptyGlobalSeoConfig();
    }
}

export async function loadGlobalSeoConfig(): Promise<GlobalSeoConfig> {
    const cached = unstable_cache(
        () => loadGlobalSeoConfigUncached(),
        ['global-seo-config'],
        { tags: [GLOBAL_SEO_CACHE_TAG] }
    );
    return cached();
}

export async function saveGlobalSeoConfig(
    config: GlobalSeoConfig
): Promise<GlobalSeoConfig> {
    const normalized = normalizeGlobalSeoConfig(config);
    const serialized = JSON.stringify(normalized, null, 2);
    const now = await writeSiteSetting(GLOBAL_SEO_CONFIG_KEY, serialized);
    normalized.updatedAt = now.toISOString();
    revalidateTag(GLOBAL_SEO_CACHE_TAG, { expire: 0 });
    return normalized;
}

// ─── Robots.txt config ──────────────────────────────────────────────────────────
async function loadRobotsTxtConfigUncached(): Promise<RobotsTxtConfig> {
    const row = await readSiteSettingUncached(ROBOTS_TXT_CONFIG_KEY);
    if (!row?.value) return createDefaultRobotsTxtConfig();
    try {
        const parsed = JSON.parse(row.value);
        const normalized = normalizeRobotsTxtConfig(parsed);
        if (row.updatedAt) normalized.updatedAt = row.updatedAt.toISOString();
        return normalized;
    } catch (error) {
        log.warn('Stored robots.txt config is not valid JSON', { error });
        return createDefaultRobotsTxtConfig();
    }
}

export async function loadRobotsTxtConfig(): Promise<RobotsTxtConfig> {
    const cached = unstable_cache(
        () => loadRobotsTxtConfigUncached(),
        ['robots-txt-config'],
        { tags: [GLOBAL_SEO_CACHE_TAG, 'robots-txt'] }
    );
    return cached();
}

export async function saveRobotsTxtConfig(
    config: RobotsTxtConfig
): Promise<RobotsTxtConfig> {
    const normalized = normalizeRobotsTxtConfig(config);
    const serialized = JSON.stringify(normalized, null, 2);
    const now = await writeSiteSetting(ROBOTS_TXT_CONFIG_KEY, serialized);
    normalized.updatedAt = now.toISOString();
    revalidateTag(GLOBAL_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag('robots-txt', { expire: 0 });
    try { revalidatePath('/robots.txt'); } catch { /* noop */ }
    return normalized;
}

// ─── Sitemap config ─────────────────────────────────────────────────────────────
async function loadSitemapConfigUncached(): Promise<SitemapConfig> {
    const row = await readSiteSettingUncached(SITEMAP_CONFIG_KEY);
    if (!row?.value) return createDefaultSitemapConfig();
    try {
        const parsed = JSON.parse(row.value);
        const normalized = normalizeSitemapConfig(parsed);
        if (row.updatedAt) normalized.updatedAt = row.updatedAt.toISOString();
        return normalized;
    } catch (error) {
        log.warn('Stored sitemap config is not valid JSON', { error });
        return createDefaultSitemapConfig();
    }
}

export async function loadSitemapConfig(): Promise<SitemapConfig> {
    const cached = unstable_cache(
        () => loadSitemapConfigUncached(),
        ['sitemap-config'],
        { tags: [GLOBAL_SEO_CACHE_TAG, 'sitemap-config'] }
    );
    return cached();
}

export async function saveSitemapConfig(config: SitemapConfig): Promise<SitemapConfig> {
    const normalized = normalizeSitemapConfig(config);
    const serialized = JSON.stringify(normalized, null, 2);
    const now = await writeSiteSetting(SITEMAP_CONFIG_KEY, serialized);
    normalized.updatedAt = now.toISOString();
    revalidateTag(GLOBAL_SEO_CACHE_TAG, { expire: 0 });
    revalidateTag('sitemap-config', { expire: 0 });
    return normalized;
}

// ─── Custom sitemap XML overrides ────────────────────────────────────────────

const SITEMAP_CUSTOM_PREFIX = 'sitemap_custom_xml_';

function customSitemapKey(segment: string): string {
    return `${SITEMAP_CUSTOM_PREFIX}${segment.replace(/[^a-z0-9_-]/gi, '_')}`;
}

export async function loadCustomSitemapXml(
    segment: string
): Promise<{ xml: string; updatedAt: string | null } | null> {
    const row = await readSiteSettingUncached(customSitemapKey(segment));
    if (!row?.value) return null;
    return {
        xml: row.value,
        updatedAt: row.updatedAt?.toISOString() ?? null,
    };
}

export async function saveCustomSitemapXml(
    segment: string,
    xml: string
): Promise<{ updatedAt: string }> {
    const now = await writeSiteSetting(customSitemapKey(segment), xml);
    revalidateTag('sitemap-config', { expire: 0 });
    return { updatedAt: now.toISOString() };
}

export async function deleteCustomSitemapXml(segment: string): Promise<void> {
    const key = customSitemapKey(segment);
    try {
        await db.delete(siteSettings).where(eq(siteSettings.key, key));
        revalidateTag('sitemap-config', { expire: 0 });
    } catch (error) {
        log.error('Failed to delete custom sitemap XML', { segment, error });
    }
}
