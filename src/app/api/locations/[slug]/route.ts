/**
 * Individual Location API Routes
 *
 * GET, PUT, DELETE operations for a specific location.
 *
 * @path /api/locations/[slug]
 */

import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { generateSeoSlug } from '@/lib/procedureSeo';
import { withErrorHandling } from '../../../../../lib/withErrorHandling';
import { log as logger } from '../../../../../lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface LocationRow {
    id: number;
    name: string;
    slug: string;
    type: string;
    country: string;
    country_code: string;
    region: string | null;
    region_code: string | null;
    postal_code: string | null;
    latitude: string | null;
    longitude: string | null;
    population: number | null;
    distance_from_clinic_km: number | null;
    is_active: number;
    is_primary: number;
    order_index: number;
    meta_title: string | null;
    meta_description: string | null;
    seo_keywords: string | null;
    parking_info: string | null;
    public_transport_info: string | null;
    accommodation_info: string | null;
    local_insurance_partners: unknown;
    nearby_landmarks: unknown;
    created_at: Date;
    updated_at: Date;
}

interface UpdateLocationBody {
    name?: string;
    slug?: string;
    type?: string;
    country?: string;
    countryCode?: string;
    region?: string;
    regionCode?: string;
    postalCode?: string;
    latitude?: number;
    longitude?: number;
    population?: number;
    distanceFromClinicKm?: number;
    isActive?: boolean;
    isPrimary?: boolean;
    orderIndex?: number;
    metaTitle?: string;
    metaDescription?: string;
    seoKeywords?: string;
    parkingInfo?: string;
    publicTransportInfo?: string;
    accommodationInfo?: string;
    localInsurancePartners?: Array<{ name: string; url?: string; description?: string }>;
    nearbyLandmarks?: string[];
}

function parseOptionalIntegerField(
    value: number | string | null | undefined,
    fieldName: string
): { value: number | null; error?: string } {
    if (value === undefined || value === null || value === '') {
        return { value: null };
    }

    if (typeof value === 'number') {
        if (!Number.isFinite(value) || !Number.isInteger(value)) {
            return { value: null, error: `${fieldName} must be an integer` };
        }

        return { value };
    }

    const trimmed = value.trim();
    if (!/^[-+]?\d+$/.test(trimmed)) {
        return { value: null, error: `${fieldName} must be an integer` };
    }

    const parsed = Number.parseInt(trimmed, 10);
    if (!Number.isSafeInteger(parsed)) {
        return { value: null, error: `${fieldName} is out of range` };
    }

    return { value: parsed };
}

async function resolveUniqueLocationSlug(baseInput: string, currentSlug: string): Promise<string> {
    const baseSlug = generateSeoSlug(baseInput) || `location-${Date.now()}`;
    let candidate = baseSlug;
    let suffix = 1;

    while (true) {
        const existing = await query<{ id: number }>(
            'SELECT id FROM locations WHERE slug = $1 AND slug != $2',
            [candidate, currentSlug]
        );
        if (existing.rows.length === 0) {
            return candidate;
        }

        suffix += 1;
        candidate = `${baseSlug}-${suffix}`;
    }
}

// GET /api/locations/[slug] - Get a specific location
export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ slug: string }> }) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { slug } = await params;
        const { rows } = await query<LocationRow>('SELECT * FROM locations WHERE slug = $1', [
            slug,
        ]);

        if (rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Location not found' },
                { status: 404 }
            );
        }

        const row = rows[0];
        return NextResponse.json({
            success: true,
            data: {
                id: row.id,
                name: row.name,
                slug: row.slug,
                type: row.type,
                country: row.country,
                countryCode: row.country_code,
                region: row.region,
                regionCode: row.region_code,
                postalCode: row.postal_code,
                latitude: row.latitude ? parseFloat(row.latitude) : null,
                longitude: row.longitude ? parseFloat(row.longitude) : null,
                population: row.population,
                distanceFromClinicKm: row.distance_from_clinic_km,
                isActive: Boolean(row.is_active),
                isPrimary: Boolean(row.is_primary),
                orderIndex: row.order_index,
                metaTitle: row.meta_title,
                metaDescription: row.meta_description,
                seoKeywords: row.seo_keywords,
                parkingInfo: row.parking_info,
                publicTransportInfo: row.public_transport_info,
                accommodationInfo: row.accommodation_info,
                localInsurancePartners: row.local_insurance_partners,
                nearbyLandmarks: row.nearby_landmarks,
                createdAt: row.created_at,
                updatedAt: row.updated_at,
            },
        });
    },
    { route: '/api/locations/[slug]' }
);

// PUT /api/locations/[slug] - Update a location
export const PUT = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ slug: string }> }) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { slug } = await params;
        const body: UpdateLocationBody = await request.json();

        const populationResult = parseOptionalIntegerField(body.population, 'population');
        if (populationResult.error) {
            return NextResponse.json(
                { success: false, error: populationResult.error },
                { status: 400 }
            );
        }

        const distanceResult = parseOptionalIntegerField(
            body.distanceFromClinicKm,
            'distanceFromClinicKm'
        );
        if (distanceResult.error) {
            return NextResponse.json(
                { success: false, error: distanceResult.error },
                { status: 400 }
            );
        }

        const orderIndexResult = parseOptionalIntegerField(body.orderIndex, 'orderIndex');
        if (orderIndexResult.error) {
            return NextResponse.json(
                { success: false, error: orderIndexResult.error },
                { status: 400 }
            );
        }

        // Check if location exists
        const existing = await query<LocationRow>('SELECT id FROM locations WHERE slug = $1', [
            slug,
        ]);

        if (existing.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Location not found' },
                { status: 404 }
            );
        }

        const shouldRegenerateSlug = body.slug !== undefined || body.name !== undefined;
        const resolvedSlug = shouldRegenerateSlug
            ? await resolveUniqueLocationSlug(body.slug?.trim() || body.name?.trim() || slug, slug)
            : null;

        const { rows } = await query<LocationRow>(
            `UPDATE locations SET
                    name = COALESCE($1, name),
                    slug = COALESCE($2, slug),
                    type = COALESCE($3, type),
                    country = COALESCE($4, country),
                    country_code = COALESCE($5, country_code),
                    region = COALESCE($6, region),
                    region_code = COALESCE($7, region_code),
                    postal_code = COALESCE($8, postal_code),
                    latitude = COALESCE($9, latitude),
                    longitude = COALESCE($10, longitude),
                    population = COALESCE($11, population),
                    distance_from_clinic_km = COALESCE($12, distance_from_clinic_km),
                    is_active = COALESCE($13, is_active),
                    is_primary = COALESCE($14, is_primary),
                    order_index = COALESCE($15, order_index),
                    meta_title = COALESCE($16, meta_title),
                    meta_description = COALESCE($17, meta_description),
                    seo_keywords = COALESCE($18, seo_keywords),
                    parking_info = COALESCE($19, parking_info),
                    public_transport_info = COALESCE($20, public_transport_info),
                    accommodation_info = COALESCE($21, accommodation_info),
                    local_insurance_partners = COALESCE($22, local_insurance_partners),
                    nearby_landmarks = COALESCE($23, nearby_landmarks),
                    updated_at = NOW()
                WHERE slug = $24
                RETURNING *`,
            [
                body.name ?? null,
                resolvedSlug,
                body.type ?? null,
                body.country ?? null,
                body.countryCode ?? null,
                body.region ?? null,
                body.regionCode ?? null,
                body.postalCode ?? null,
                body.latitude ?? null,
                body.longitude ?? null,
                populationResult.value,
                distanceResult.value,
                body.isActive !== undefined ? (body.isActive ? 1 : 0) : null,
                body.isPrimary !== undefined ? (body.isPrimary ? 1 : 0) : null,
                orderIndexResult.value,
                body.metaTitle ?? null,
                body.metaDescription ?? null,
                body.seoKeywords ?? null,
                body.parkingInfo ?? null,
                body.publicTransportInfo ?? null,
                body.accommodationInfo ?? null,
                body.localInsurancePartners ? JSON.stringify(body.localInsurancePartners) : null,
                body.nearbyLandmarks ? JSON.stringify(body.nearbyLandmarks) : null,
                slug,
            ]
        );

        const row = rows[0];
        logger.info('Updated location', { locationId: row.id, slug: row.slug });

        return NextResponse.json({
            success: true,
            data: {
                id: row.id,
                name: row.name,
                slug: row.slug,
                type: row.type,
                country: row.country,
                countryCode: row.country_code,
                updatedAt: row.updated_at,
            },
        });
    },
    { route: '/api/locations/[slug]' }
);

// DELETE /api/locations/[slug] - Delete a location
export const DELETE = withErrorHandling(
    async (request: NextRequest, { params }: { params: Promise<{ slug: string }> }) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { slug } = await params;
        // Check if location exists
        const existing = await query<LocationRow>(
            'SELECT id, name FROM locations WHERE slug = $1',
            [slug]
        );

        if (existing.rows.length === 0) {
            return NextResponse.json(
                { success: false, error: 'Location not found' },
                { status: 404 }
            );
        }

        const locationId = existing.rows[0].id;
        const locationName = existing.rows[0].name;

        // Delete the location (cascade will handle related records)
        await query('DELETE FROM locations WHERE id = $1', [locationId]);

        logger.info('Deleted location', { locationId, slug, name: locationName });

        return NextResponse.json({
            success: true,
            data: { deleted: true, id: locationId, name: locationName },
        });
    },
    { route: '/api/locations/[slug]' }
);
