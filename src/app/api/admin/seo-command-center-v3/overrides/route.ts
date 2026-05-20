/**
 * SEO Command Center v3 - Overrides API
 *
 * Full CRUD for page SEO metadata overrides.
 * Covers Core, Social (OG + Twitter), Local (geographic + localBusiness),
 * Schema (linked schemaIds), Hreflang (per-locale URL overrides), Settings.
 *
 * @route GET  /api/admin/seo-command-center-v3/overrides?pageKey=&locale=
 * @route POST /api/admin/seo-command-center-v3/overrides
 */

import { NextRequest } from 'next/server';
import { revalidateTag } from 'next/cache';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { pageSeoOverrides, seoOperationLog } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { PAGE_SEO_CACHE_TAG } from '@/lib/pageSeoOverrides.server';
import { SEO_CONFIG } from '@/features/seo/services/seoConfig';
import type {
    SupportedLocale,
    GeographicMetadata,
    LocalBusinessMetadata,
} from '@/features/seo/types/seoCommandCenter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center-v3/overrides';

// ── Helpers ──────────────────────────────────────────────────────────────────

function safeArray(v: unknown): string[] {
    if (Array.isArray(v)) return v as string[];
    return [];
}

function safeObject<T>(v: unknown): T | null {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as T;
    return null;
}

/** Build the fallback geographic metadata from SEO_CONFIG */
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

/** Build the fallback LocalBusiness metadata from SEO_CONFIG */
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
            (h) => `${Array.isArray(h.dayOfWeek) ? h.dayOfWeek.join(',') : h.dayOfWeek} ${h.opens}-${h.closes}`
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

// ── GET ───────────────────────────────────────────────────────────────────────

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const { searchParams } = new URL(request.url);
    const pageKey = searchParams.get('pageKey');
    const locale = searchParams.get('locale') as SupportedLocale | null;

    if (!pageKey || !locale) {
        return error('Missing pageKey or locale', 400);
    }

    try {
        const rows = await db
            .select()
            .from(pageSeoOverrides)
            .where(and(eq(pageSeoOverrides.pageKey, pageKey), eq(pageSeoOverrides.locale, locale)))
            .limit(1);

        const result = rows[0];

        // When no row exists, return null so the editor shows empty (fallback) state
        if (!result) {
            return success(null);
        }

        // Parse hreflangOverrides — DB stores a JSON object {locale: url, …}
        const hreflangRaw = result.hreflangOverrides;
        const hreflangOverrides: Partial<Record<SupportedLocale, string>> =
            safeObject<Partial<Record<SupportedLocale, string>>>(hreflangRaw) ?? {};

        // Parse schemaIds — DB stores a JSON array of strings
        const schemaIds = safeArray(result.schemaIds);

        // Merge stored geographic with live fallback (stored wins)
        const storedGeo = safeObject<GeographicMetadata>(result.geographic);
        const geographic: GeographicMetadata = storedGeo
            ? { ...buildFallbackGeographic(), ...storedGeo }
            : buildFallbackGeographic();

        // Merge stored localBusiness with live fallback (stored wins)
        const storedLb = safeObject<LocalBusinessMetadata>(result.localBusiness);
        const localBusiness: LocalBusinessMetadata = storedLb
            ? { ...buildFallbackLocalBusiness(), ...storedLb }
            : buildFallbackLocalBusiness();

        return success({
            id: result.id,
            pageKey: result.pageKey,
            locale: result.locale,

            // ── Core SEO ──────────────────────────────────────────────────
            core: {
                titleTag: result.titleTag ?? '',
                metaDescription: result.metaDescription ?? '',
                metaKeywords: result.focusKeywords ?? '',
                canonicalUrl: result.canonicalUrl ?? '',
                metaRobots: result.metaRobots ?? 'index, follow',
                h1Override: result.h1Override ?? '',
                focusKeywords: result.focusKeywords
                    ? result.focusKeywords.split(',').map((k: string) => k.trim()).filter(Boolean)
                    : [],
            },

            // ── Social ────────────────────────────────────────────────────
            openGraph: {
                ogTitle: result.ogTitle ?? '',
                ogDescription: result.ogDescription ?? '',
                ogImageUrl: result.ogImageUrl ?? '',
                ogImageAlt: result.ogImageAlt ?? '',
                ogType: 'website',
                ogLocale: locale,
                ogSiteName: SEO_CONFIG.siteName,
            },
            twitter: {
                twitterCard: result.twitterCard ?? 'summary_large_image',
                twitterTitle: result.twitterTitle ?? '',
                twitterDescription: result.twitterDescription ?? '',
                twitterImageUrl: result.ogImageUrl ?? '',
                twitterImageAlt: result.ogImageAlt ?? '',
            },

            // ── Local / Geographic ────────────────────────────────────────
            geographic,
            localBusiness,

            // ── Structured Data ───────────────────────────────────────────
            schemaIds,
            customSchemas: [],

            // ── Hreflang ─────────────────────────────────────────────────
            hreflangOverrides,

            // ── Settings ─────────────────────────────────────────────────
            breadcrumbsEnabled: result.breadcrumbsEnabled === 1,
            speakableEnabled: result.speakableEnabled === 1,
            ampEnabled: result.ampEnabled === 1,

            // ── AI ────────────────────────────────────────────────────────
            aiGenerated: result.aiGenerated === 1,
            aiPrompt: result.aiPrompt ?? '',
            lastAiGeneratedAt: result.lastAiGeneratedAt?.toISOString(),

            // ── Scoring ───────────────────────────────────────────────────
            seoScore: result.seoScore ?? 0,
            validationErrors: safeArray(result.validationErrors),
            warnings: safeArray(result.warnings),

            // ── Timestamps ────────────────────────────────────────────────
            createdAt: result.createdAt.toISOString(),
            updatedAt: result.updatedAt.toISOString(),
            updatedBy: result.updatedBy ?? undefined,
        });
    } catch (e) {
        log.error('Failed to fetch override', { route: ROUTE, error: e });
        return error('Failed to fetch override', 500);
    }
}

// ── POST ──────────────────────────────────────────────────────────────────────

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = await request.json() as Record<string, unknown> & {
            pageKey?: string;
            locale?: string;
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

        if (!body.pageKey || !body.locale) {
            return error('Missing required fields: pageKey, locale', 400);
        }

        const now = new Date();
        const data = {
            pageKey: body.pageKey,
            locale: body.locale,

            // Core
            titleTag: (body.core?.titleTag as string) || null,
            metaDescription: (body.core?.metaDescription as string) || null,
            focusKeywords: Array.isArray(body.core?.focusKeywords)
                ? (body.core.focusKeywords as string[]).join(', ')
                : (body.core?.focusKeywords as string) || null,
            canonicalUrl: (body.core?.canonicalUrl as string) || null,
            metaRobots: (body.core?.metaRobots as string) || 'index, follow',
            h1Override: (body.core?.h1Override as string) || null,
            noindex: (body.core?.metaRobots as string)?.includes('noindex') ? 1 : 0,

            // Social
            ogTitle: (body.openGraph?.ogTitle as string) || null,
            ogDescription: (body.openGraph?.ogDescription as string) || null,
            ogImageUrl: (body.openGraph?.ogImageUrl as string) || null,
            ogImageAlt: (body.openGraph?.ogImageAlt as string) || null,
            twitterCard: (body.twitter?.twitterCard as string) || 'summary_large_image',
            twitterTitle: (body.twitter?.twitterTitle as string) || null,
            twitterDescription: (body.twitter?.twitterDescription as string) || null,

            // Local / Geographic — stored as JSON, null = use live fallback
            geographic: body.geographic ?? null,
            localBusiness: body.localBusiness ?? null,

            // Structured Data
            schemaIds: body.schemaIds ?? [],

            // Hreflang
            hreflangOverrides: body.hreflangOverrides ?? null,

            // Settings
            breadcrumbsEnabled: body.breadcrumbsEnabled ? 1 : 0,
            speakableEnabled: body.speakableEnabled ? 1 : 0,
            ampEnabled: body.ampEnabled ? 1 : 0,

            // AI
            aiGenerated: body.aiGenerated ? 1 : 0,
            aiPrompt: body.aiPrompt || null,
            lastAiGeneratedAt: body.lastAiGeneratedAt ? new Date(body.lastAiGeneratedAt) : null,

            // Scoring
            seoScore: body.seoScore || null,
            validationErrors: body.validationErrors ?? [],
            warnings: body.warnings ?? [],

            updatedAt: now,
            updatedBy: auth.user.id,
        };

        const existingRows = await db
            .select({ id: pageSeoOverrides.id })
            .from(pageSeoOverrides)
            .where(and(eq(pageSeoOverrides.pageKey, body.pageKey!), eq(pageSeoOverrides.locale, body.locale!)))
            .limit(1);
        const existing = existingRows[0];

        let result;
        if (existing) {
            [result] = await db.update(pageSeoOverrides)
                .set(data)
                .where(eq(pageSeoOverrides.id, existing.id))
                .returning();
        } else {
            [result] = await db.insert(pageSeoOverrides)
                .values({ ...data, createdAt: now })
                .returning();
        }

        await db.insert(seoOperationLog).values({
            operationType: existing ? 'update_override' : 'create_override',
            entityType: 'page_seo_override',
            entityId: String(result.id),
            pageKey: body.pageKey,
            locale: body.locale,
            adminId: auth.user.id,
            adminEmail: auth.user.email,
            newValues: data,
            status: 'success',
            createdAt: now,
        });

        revalidateTag(PAGE_SEO_CACHE_TAG, { expire: 0 });
        revalidateTag(`${PAGE_SEO_CACHE_TAG}:${body.pageKey}`, { expire: 0 });

        log.info('SEO override saved', {
            route: ROUTE,
            adminId: auth.user.id,
            pageKey: body.pageKey,
            locale: body.locale,
        });

        return success({ id: result.id });
    } catch (e) {
        log.error('Failed to save override', { route: ROUTE, error: e });
        return error('Failed to save override', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
