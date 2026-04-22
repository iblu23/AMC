import 'server-only';

import { eq } from 'drizzle-orm';

import { db } from '@/db/drizzle';
import { siteSettings } from '@/db/schema';
import { log } from '@/lib/logger';

import {
    CONTENT_SEO_CONFIG_KEY,
    normalizeContentSeoConfig,
    type ContentSeoConfig,
} from './contentSeoConfig';

export async function loadContentSeoConfig(): Promise<ContentSeoConfig> {
    try {
        const rows = await db
            .select({ value: siteSettings.value, updatedAt: siteSettings.updatedAt })
            .from(siteSettings)
            .where(eq(siteSettings.key, CONTENT_SEO_CONFIG_KEY))
            .limit(1);

        if (!rows[0]?.value) return normalizeContentSeoConfig({});

        const parsed = JSON.parse(rows[0].value);
        const normalized = normalizeContentSeoConfig(parsed);
        if (rows[0].updatedAt) normalized.updatedAt = rows[0].updatedAt.toISOString();
        return normalized;
    } catch (error) {
        log.warn('Failed to load content SEO config, using defaults', { error });
        return normalizeContentSeoConfig({});
    }
}

export async function saveContentSeoConfig(config: ContentSeoConfig): Promise<ContentSeoConfig> {
    const normalized = normalizeContentSeoConfig(config);
    const serialized = JSON.stringify(normalized, null, 2);
    const now = new Date();

    const existing = await db
        .select({ id: siteSettings.id })
        .from(siteSettings)
        .where(eq(siteSettings.key, CONTENT_SEO_CONFIG_KEY))
        .limit(1);

    if (existing[0]) {
        await db
            .update(siteSettings)
            .set({ value: serialized, updatedAt: now })
            .where(eq(siteSettings.key, CONTENT_SEO_CONFIG_KEY));
    } else {
        await db.insert(siteSettings).values({ key: CONTENT_SEO_CONFIG_KEY, value: serialized });
    }

    normalized.updatedAt = now.toISOString();
    return normalized;
}
