/**
 * Clinic NAP Settings API
 *
 * Single-row admin-only endpoint that replaces the hardcoded SEO_CONFIG
 * clinic NAP data with a DB-backed source of truth.
 *
 * @path /api/admin/clinic-nap
 * @methods GET, PUT
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import { clinicNapSettings } from '@/db/schema';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';
import { invalidateClinicNapCache } from '@/server/services/clinicNapService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const openingHoursItemSchema = z.object({
    dayOfWeek: z.union([z.string(), z.array(z.string())]),
    opens: z.string(),
    closes: z.string(),
});

const socialLinkSchema = z.object({
    platform: z.string().trim().max(64),
    url: z.string().trim().url().max(512),
});

// Preprocess arrays to handle both string (JSON) and array inputs
const preprocessArray = <T extends z.ZodTypeAny>(schema: T) =>
    z.preprocess(
        (val) => {
            if (typeof val === 'string') {
                try {
                    return JSON.parse(val);
                } catch {
                    return val;
                }
            }
            return val;
        },
        schema
    );

const napUpdateSchema = z.object({
    clinicName: z.string().trim().min(1).max(200).optional(),
    legalName: z.string().trim().max(200).optional().nullable(),
    email: z.string().trim().email().max(200).optional().nullable(),
    phonePrimary: z.string().trim().max(30).optional().nullable(),
    phonePrimaryFormatted: z.string().trim().max(50).optional().nullable(),
    phoneSecondary: z.string().trim().max(30).optional().nullable(),
    phoneSecondaryFormatted: z.string().trim().max(50).optional().nullable(),
    streetAddress: z.string().trim().max(300).optional().nullable(),
    addressLocality: z.string().trim().max(200).optional().nullable(),
    addressRegion: z.string().trim().max(200).optional().nullable(),
    postalCode: z.string().trim().max(20).optional().nullable(),
    addressCountry: z.string().trim().length(2).optional().nullable(),
    latitude: z.number().min(-90).max(90).optional().nullable(),
    longitude: z.number().min(-180).max(180).optional().nullable(),
    openingHours: preprocessArray(z.array(openingHoursItemSchema).nullable()).optional(),
    priceRange: z.string().trim().max(20).optional().nullable(),
    foundingDate: z.string().trim().max(10).optional().nullable(),
    mapUrl: z.string().trim().url().max(1000).optional().nullable(),
    logoUrl: z.string().trim().url().max(1000).optional().nullable(),
    socialLinks: preprocessArray(z.array(socialLinkSchema).nullable()).optional(),
    gbpReviewLink: z.string().trim().url().max(1000).optional().nullable(),
});

export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const rows = await db.select().from(clinicNapSettings).where(eq(clinicNapSettings.id, 1));
        const row = rows[0] ?? null;

        return NextResponse.json({ success: true, data: row });
    },
    { route: '/api/admin/clinic-nap' }
);

export const PUT = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const body: unknown = await request.json();

        // Debug logging for array fields to diagnose type issues
        const bodyRecord = body as Record<string, unknown>;
        logger.info('Clinic NAP update received', {
            route: '/api/admin/clinic-nap',
            adminId: auth.user.id,
            openingHoursType: typeof bodyRecord.openingHours,
            openingHoursIsArray: Array.isArray(bodyRecord.openingHours),
            socialLinksType: typeof bodyRecord.socialLinks,
            socialLinksIsArray: Array.isArray(bodyRecord.socialLinks),
        });

        const parsed = napUpdateSchema.safeParse(body);
        if (!parsed.success) {
            // Format Zod errors into readable string message
            const fieldErrors = parsed.error.flatten().fieldErrors;
            const messages = Object.entries(fieldErrors).map(([field, errs]) => {
                if (Array.isArray(errs)) {
                    return `${field}: ${errs.join(', ')}`;
                }
                return `${field}: ${String(errs)}`;
            });
            const errorMsg = messages.length > 0 ? messages.join('; ') : 'Validation failed';

            logger.warn('Clinic NAP validation failed', {
                route: '/api/admin/clinic-nap',
                adminId: auth.user.id,
                error: errorMsg,
                receivedTypes: {
                    openingHours: typeof bodyRecord.openingHours,
                    socialLinks: typeof bodyRecord.socialLinks,
                },
            });

            return NextResponse.json(
                { success: false, error: errorMsg },
                { status: 400 }
            );
        }

        const data = parsed.data;

        const updatePayload: Partial<typeof clinicNapSettings.$inferInsert> = {
            ...(data.clinicName !== undefined && { clinicName: data.clinicName }),
            ...(data.legalName !== undefined && { legalName: data.legalName }),
            ...(data.email !== undefined && { email: data.email }),
            ...(data.phonePrimary !== undefined && { phonePrimary: data.phonePrimary }),
            ...(data.phonePrimaryFormatted !== undefined && {
                phonePrimaryFormatted: data.phonePrimaryFormatted,
            }),
            ...(data.phoneSecondary !== undefined && { phoneSecondary: data.phoneSecondary }),
            ...(data.phoneSecondaryFormatted !== undefined && {
                phoneSecondaryFormatted: data.phoneSecondaryFormatted,
            }),
            ...(data.streetAddress !== undefined && { streetAddress: data.streetAddress }),
            ...(data.addressLocality !== undefined && { addressLocality: data.addressLocality }),
            ...(data.addressRegion !== undefined && { addressRegion: data.addressRegion }),
            ...(data.postalCode !== undefined && { postalCode: data.postalCode }),
            ...(data.addressCountry !== undefined && { addressCountry: data.addressCountry }),
            ...(data.latitude !== undefined && {
                latitude: data.latitude !== null ? String(data.latitude) : null,
            }),
            ...(data.longitude !== undefined && {
                longitude: data.longitude !== null ? String(data.longitude) : null,
            }),
            ...(data.openingHours !== undefined && { openingHours: data.openingHours }),
            ...(data.priceRange !== undefined && { priceRange: data.priceRange }),
            ...(data.foundingDate !== undefined && { foundingDate: data.foundingDate }),
            ...(data.mapUrl !== undefined && { mapUrl: data.mapUrl }),
            ...(data.logoUrl !== undefined && { logoUrl: data.logoUrl }),
            ...(data.socialLinks !== undefined && { socialLinks: data.socialLinks }),
            updatedAt: new Date(),
            updatedBy: auth.user.id,
        };

        await db
            .insert(clinicNapSettings)
            .values({ id: 1, ...updatePayload })
            .onConflictDoUpdate({ target: clinicNapSettings.id, set: updatePayload });

        invalidateClinicNapCache();

        logger.info('Clinic NAP settings updated', {
            adminId: auth.user.id,
            route: '/api/admin/clinic-nap',
        });

        const rows = await db.select().from(clinicNapSettings).where(eq(clinicNapSettings.id, 1));

        return NextResponse.json({ success: true, data: rows[0] ?? null });
    },
    { route: '/api/admin/clinic-nap' }
);
