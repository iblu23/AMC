import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { query } from '@/db/drizzle';

const INITIAL_LOCATIONS = [
    { name: 'Berlin', slug: 'berlin', type: 'city', country: 'Germany', countryCode: 'DE', region: 'Berlin', distanceFromClinicKm: 150, isPrimary: 1, orderIndex: 1 },
    { name: 'Hamburg', slug: 'hamburg', type: 'city', country: 'Germany', countryCode: 'DE', region: 'Hamburg', distanceFromClinicKm: 310, isPrimary: 1, orderIndex: 2 },
    { name: 'Munich', slug: 'munich', type: 'city', country: 'Germany', countryCode: 'DE', region: 'Bavaria', distanceFromClinicKm: 870, isPrimary: 1, orderIndex: 3 },
    { name: 'London', slug: 'london', type: 'city', country: 'United Kingdom', countryCode: 'GB', region: 'England', distanceFromClinicKm: 1450, isPrimary: 1, orderIndex: 10 },
    { name: 'Manchester', slug: 'manchester', type: 'city', country: 'United Kingdom', countryCode: 'GB', region: 'England', distanceFromClinicKm: 1560, isPrimary: 0, orderIndex: 11 },
    { name: 'New York', slug: 'new-york', type: 'city', country: 'United States', countryCode: 'US', region: 'New York', distanceFromClinicKm: 6800, isPrimary: 1, orderIndex: 20 },
    { name: 'Los Angeles', slug: 'los-angeles', type: 'city', country: 'United States', countryCode: 'US', region: 'California', distanceFromClinicKm: 9600, isPrimary: 0, orderIndex: 21 },
    { name: 'Warszawa', slug: 'warszawa', type: 'city', country: 'Poland', countryCode: 'PL', region: 'Mazowieckie', distanceFromClinicKm: 520, isPrimary: 1, orderIndex: 30 },
    { name: 'Kraków', slug: 'krakow', type: 'city', country: 'Poland', countryCode: 'PL', region: 'Małopolskie', distanceFromClinicKm: 670, isPrimary: 1, orderIndex: 31 },
    { name: 'Poznań', slug: 'poznan', type: 'city', country: 'Poland', countryCode: 'PL', region: 'Wielkopolskie', distanceFromClinicKm: 200, isPrimary: 1, orderIndex: 32 },
] as const;

export const POST = withErrorHandling(async (_req: NextRequest) => {
    let inserted = 0;
    let skipped = 0;

    for (const loc of INITIAL_LOCATIONS) {
        const { rows } = await query<{ id: number }>(
            'SELECT id FROM locations WHERE slug = $1',
            [loc.slug]
        );
        if (rows.length > 0) {
            skipped++;
            continue;
        }
        await query(
            `INSERT INTO locations
                (name, slug, type, country, country_code, region, distance_from_clinic_km, is_primary, order_index, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 1)`,
            [loc.name, loc.slug, loc.type, loc.country, loc.countryCode, loc.region, loc.distanceFromClinicKm, loc.isPrimary, loc.orderIndex]
        );
        inserted++;
    }

    return NextResponse.json({ success: true, data: { inserted, skipped } });
}, { route: '/api/locations/seed' });
