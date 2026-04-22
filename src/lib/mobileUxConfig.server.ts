import 'server-only';

import { eq } from 'drizzle-orm';

import { db } from '@/db/drizzle';
import { siteSettings } from '@/db/schema';
import { log } from '@/lib/logger';

import {
    createDefaultMobileUxConfig,
    MOBILE_UX_CONFIG_KEY,
    normalizeMobileUxConfig,
    type MobileUxConfig,
} from './mobileUxConfig';

export async function loadMobileUxConfig(): Promise<MobileUxConfig> {
    try {
        const rows = await db
            .select({ value: siteSettings.value, updatedAt: siteSettings.updatedAt })
            .from(siteSettings)
            .where(eq(siteSettings.key, MOBILE_UX_CONFIG_KEY))
            .limit(1);

        if (!rows[0]?.value) return createDefaultMobileUxConfig();

        const parsed = JSON.parse(rows[0].value);
        const normalized = normalizeMobileUxConfig(parsed);
        if (rows[0].updatedAt) normalized.updatedAt = rows[0].updatedAt.toISOString();
        return normalized;
    } catch (error) {
        log.warn('Failed to load mobile UX config, using defaults', { error });
        return createDefaultMobileUxConfig();
    }
}

export async function saveMobileUxConfig(config: MobileUxConfig): Promise<MobileUxConfig> {
    const normalized = normalizeMobileUxConfig(config);
    const serialized = JSON.stringify(normalized, null, 2);
    const now = new Date();

    const existing = await db
        .select({ id: siteSettings.id })
        .from(siteSettings)
        .where(eq(siteSettings.key, MOBILE_UX_CONFIG_KEY))
        .limit(1);

    if (existing[0]) {
        await db
            .update(siteSettings)
            .set({ value: serialized, updatedAt: now })
            .where(eq(siteSettings.key, MOBILE_UX_CONFIG_KEY));
    } else {
        await db.insert(siteSettings).values({ key: MOBILE_UX_CONFIG_KEY, value: serialized });
    }

    normalized.updatedAt = now.toISOString();
    return normalized;
}
