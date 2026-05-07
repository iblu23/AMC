/**
 * Clinic NAP Service
 *
 * Loads clinic NAP data from the database with an in-process TTL cache.
 * Falls back to the static SEO_CONFIG values when the DB is unavailable
 * (e.g. during next build or cold edge starts).
 *
 * Usage (Server Components / API routes only):
 *   const nap = await getClinicNap();
 */

import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { clinicNapSettings } from '@/db/schema';
import { SEO_CONFIG, type OpeningHours, type SocialLink } from '@/lib/seoConfig';
import { log } from '@/lib/logger';

export interface ClinicNap {
    name: string;
    legalName: string;
    email: string;
    phone: string;
    phoneFormatted: string;
    phone2: string | null;
    phone2Formatted: string | null;
    address: {
        streetAddress: string;
        addressLocality: string;
        addressRegion: string;
        postalCode: string;
        addressCountry: string;
    };
    geo: { latitude: number; longitude: number };
    openingHours: OpeningHours[];
    priceRange: string;
    mapUrl: string;
    logo: string;
    foundingDate: string;
    socialLinks: SocialLink[];
}

let _cache: ClinicNap | null = null;
let _cachedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function staticFallback(): ClinicNap {
    const c = SEO_CONFIG.clinic;
    return {
        name: c.name,
        legalName: c.legalName,
        email: c.email,
        phone: c.phone,
        phoneFormatted: c.phoneFormatted,
        phone2: c.phone2 ?? null,
        phone2Formatted: c.phone2Formatted ?? null,
        address: { ...c.address },
        geo: { ...c.geo },
        openingHours: [...c.openingHours],
        priceRange: c.priceRange,
        mapUrl: c.mapUrl,
        logo: c.logo,
        foundingDate: c.foundingDate,
        socialLinks: [...c.socialLinks],
    };
}

function rowToNap(row: typeof clinicNapSettings.$inferSelect): ClinicNap {
    const fallback = staticFallback();
    const parseOpeningHours = (v: unknown): OpeningHours[] => {
        if (Array.isArray(v)) return v as OpeningHours[];
        return fallback.openingHours;
    };
    const parseSocialLinks = (v: unknown): SocialLink[] => {
        if (Array.isArray(v)) return v as SocialLink[];
        return fallback.socialLinks;
    };

    return {
        name: row.clinicName ?? fallback.name,
        legalName: row.legalName ?? fallback.legalName,
        email: row.email ?? fallback.email,
        phone: row.phonePrimary ?? fallback.phone,
        phoneFormatted: row.phonePrimaryFormatted ?? fallback.phoneFormatted,
        phone2: row.phoneSecondary ?? fallback.phone2,
        phone2Formatted: row.phoneSecondaryFormatted ?? fallback.phone2Formatted,
        address: {
            streetAddress: row.streetAddress ?? fallback.address.streetAddress,
            addressLocality: row.addressLocality ?? fallback.address.addressLocality,
            addressRegion: row.addressRegion ?? fallback.address.addressRegion,
            postalCode: row.postalCode ?? fallback.address.postalCode,
            addressCountry: row.addressCountry ?? fallback.address.addressCountry,
        },
        geo: {
            latitude: row.latitude !== null ? parseFloat(String(row.latitude)) : fallback.geo.latitude,
            longitude:
                row.longitude !== null ? parseFloat(String(row.longitude)) : fallback.geo.longitude,
        },
        openingHours: parseOpeningHours(row.openingHours),
        priceRange: row.priceRange ?? fallback.priceRange,
        mapUrl: row.mapUrl ?? fallback.mapUrl,
        logo: row.logoUrl ?? fallback.logo,
        foundingDate: row.foundingDate ?? fallback.foundingDate,
        socialLinks: parseSocialLinks(row.socialLinks),
    };
}

export async function getClinicNap(): Promise<ClinicNap> {
    const now = Date.now();
    if (_cache && now - _cachedAt < CACHE_TTL_MS) {
        return _cache;
    }

    try {
        const rows = await db
            .select()
            .from(clinicNapSettings)
            .where(eq(clinicNapSettings.id, 1))
            .limit(1);

        if (rows[0]) {
            _cache = rowToNap(rows[0]);
            _cachedAt = now;
            return _cache;
        }
    } catch (err) {
        log.warn('clinicNapService: DB unavailable, using static fallback', {
            error: err instanceof Error ? err.message : String(err),
        });
    }

    return staticFallback();
}

/** Invalidate in-process cache — call after PUT /api/admin/clinic-nap */
export function invalidateClinicNapCache(): void {
    _cache = null;
    _cachedAt = 0;
}
