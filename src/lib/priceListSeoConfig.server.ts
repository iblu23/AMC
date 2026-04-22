import 'server-only';

import { eq } from 'drizzle-orm';

import { db } from '@/db/drizzle';
import { siteSettings } from '@/db/schema';
import { log } from '@/lib/logger';

import {
    createEmptyPriceListSeoConfig,
    normalizePriceListSeoConfig,
    PRICE_LIST_SEO_CONFIG_KEY,
    type PriceListSeoConfig,
} from './priceListSeoConfig';

/**
 * Server-only loader for the `/cennik` SEO configuration.
 *
 * Reads directly from the `site_settings` table so the public price list page
 * can pick up admin edits during SSR without round-tripping through an
 * authenticated REST endpoint. Returns a well-formed (normalised) config in
 * all cases — even when the row is missing or the stored value is corrupt —
 * so callers never have to guard against `null`.
 */
export async function loadPriceListSeoConfig(): Promise<PriceListSeoConfig> {
    try {
        const rows = await db
            .select({ value: siteSettings.value, updatedAt: siteSettings.updatedAt })
            .from(siteSettings)
            .where(eq(siteSettings.key, PRICE_LIST_SEO_CONFIG_KEY))
            .limit(1);

        const row = rows[0];
        if (!row?.value) return createEmptyPriceListSeoConfig();

        let parsed: unknown;
        try {
            parsed = JSON.parse(row.value);
        } catch (parseError) {
            log.warn('Stored price list SEO config is not valid JSON', {
                key: PRICE_LIST_SEO_CONFIG_KEY,
                error: parseError,
            });
            return createEmptyPriceListSeoConfig();
        }

        const normalized = normalizePriceListSeoConfig(parsed);
        if (row.updatedAt instanceof Date) {
            normalized.updatedAt = row.updatedAt.toISOString();
        }
        return normalized;
    } catch (e) {
        log.error('Failed to load price list SEO config', {
            key: PRICE_LIST_SEO_CONFIG_KEY,
            error: e,
        });
        return createEmptyPriceListSeoConfig();
    }
}

/**
 * Upsert the `/cennik` SEO configuration. Always stored as a pretty-printed
 * JSON string so `site_settings.value` is human-browsable in psql.
 */
export async function savePriceListSeoConfig(config: PriceListSeoConfig): Promise<PriceListSeoConfig> {
    const normalized = normalizePriceListSeoConfig(config);
    const serialized = JSON.stringify(normalized, null, 2);

    const existing = await db
        .select({ id: siteSettings.id })
        .from(siteSettings)
        .where(eq(siteSettings.key, PRICE_LIST_SEO_CONFIG_KEY))
        .limit(1);

    const now = new Date();
    if (existing[0]) {
        await db
            .update(siteSettings)
            .set({ value: serialized, updatedAt: now })
            .where(eq(siteSettings.key, PRICE_LIST_SEO_CONFIG_KEY));
    } else {
        await db.insert(siteSettings).values({
            key: PRICE_LIST_SEO_CONFIG_KEY,
            value: serialized,
        });
    }

    normalized.updatedAt = now.toISOString();
    return normalized;
}
