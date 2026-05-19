/**
 * Locations API Routes
 *
 * CRUD operations for geographic locations used in location-based SEO.
 *
 * @path /api/locations
 * @methods GET, POST, PUT, DELETE
 */

import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { generateSeoSlug } from '@/lib/procedureSeo';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { log as logger } from '@/lib/logger';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Types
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

interface CreateLocationBody {
    name: string;
    slug?: string;
    type?: string;
    country: string;
    countryCode: string;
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

async function resolveUniqueLocationSlug(baseInput: string): Promise<string> {
    const baseSlug = generateSeoSlug(baseInput) || `location-${Date.now()}`;
    let candidate = baseSlug;
    let suffix = 1;

    while (true) {
        const existing = await query<{ id: number }>('SELECT id FROM locations WHERE slug = $1', [
            candidate,
        ]);
        if (existing.rows.length === 0) {
            return candidate;
        }

        suffix += 1;
        candidate = `${baseSlug}-${suffix}`;
    }
}

// GET /api/locations - List all locations
export const GET = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const { searchParams } = new URL(request.url);
        const country = searchParams.get('country');
        const type = searchParams.get('type');
        const isPrimary = searchParams.get('isPrimary');
        // Do not default to active-only. If caller omits `isActive`, return all locations.
        const isActive = searchParams.get('isActive');
        const limit = Math.min(parseInt(searchParams.get('limit') ?? '100'), 500);
        const offset = parseInt(searchParams.get('offset') ?? '0');

        let sql = 'SELECT * FROM locations WHERE 1=1';
        const params: (string | number)[] = [];
        let paramIndex = 1;

        if (country) {
            sql += ` AND country_code = $${paramIndex++}`;
            params.push(country);
        }

        if (type) {
            sql += ` AND type = $${paramIndex++}`;
            params.push(type);
        }

        if (isPrimary !== null) {
            sql += ` AND is_primary = $${paramIndex++}`;
            params.push(isPrimary === '1' ? 1 : 0);
        }

        if (isActive !== null) {
            sql += ` AND is_active = $${paramIndex++}`;
            params.push(isActive === '1' ? 1 : 0);
        }

        sql += ' ORDER BY is_primary DESC, order_index ASC, name ASC';
        sql += ` LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
        params.push(limit, offset);

        const { rows } = await query<LocationRow>(sql, params);

        const locations = rows.map((row) => ({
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
        }));

        return NextResponse.json({
            success: true,
            data: locations,
            meta: { limit, offset, count: locations.length },
        });
    },
    { route: '/api/locations' }
);

// POST /api/locations - Create new location
export const POST = withErrorHandling(
    async (request: NextRequest) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) {
            return auth.response;
        }

        const body: CreateLocationBody = await request.json();

        // Validate required fields
        if (!body.name || !body.country || !body.countryCode) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'Missing required fields: name, country, countryCode',
                },
                { status: 400 }
            );
        }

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

        const requestedSlug = body.slug?.trim();
        const finalSlug = await resolveUniqueLocationSlug(requestedSlug || body.name);

        const { rows } = await query<LocationRow>(
            `INSERT INTO locations (
                    name, slug, type, country, country_code, region, region_code,
                    postal_code, latitude, longitude, population, distance_from_clinic_km,
                    is_active, is_primary, order_index, meta_title, meta_description,
                    seo_keywords, parking_info, public_transport_info, accommodation_info,
                    local_insurance_partners, nearby_landmarks
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23)
                RETURNING *`,
            [
                body.name,
                finalSlug,
                body.type ?? 'city',
                body.country,
                body.countryCode,
                body.region ?? null,
                body.regionCode ?? null,
                body.postalCode ?? null,
                body.latitude ?? null,
                body.longitude ?? null,
                populationResult.value,
                distanceResult.value,
                (body.isActive ?? true) ? 1 : 0,
                (body.isPrimary ?? false) ? 1 : 0,
                orderIndexResult.value ?? 0,
                body.metaTitle ?? null,
                body.metaDescription ?? null,
                body.seoKeywords ?? null,
                body.parkingInfo ?? null,
                body.publicTransportInfo ?? null,
                body.accommodationInfo ?? null,
                body.localInsurancePartners ? JSON.stringify(body.localInsurancePartners) : null,
                body.nearbyLandmarks ? JSON.stringify(body.nearbyLandmarks) : null,
            ]
        );

        const row = rows[0];
        logger.info('Created new location', { locationId: row.id, slug: row.slug });

        return NextResponse.json(
            {
                success: true,
                data: {
                    id: row.id,
                    name: row.name,
                    slug: row.slug,
                    type: row.type,
                    country: row.country,
                    countryCode: row.country_code,
                    createdAt: row.created_at,
                },
            },
            { status: 201 }
        );
    },
    { route: '/api/locations' }
);
