import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { withErrorHandling } from '../../../../../../lib/withErrorHandling';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { entityRequestSchema, mapEntityRow } from '@/domains/medieval-travel';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const GET = withErrorHandling(
    async (request: NextRequest, { params }: { params: { entity: string } }) => {
        const auth = await requireAdmin(request);
        if (!auth.allowed) return auth.response;

        const parsed = entityRequestSchema.parse({
            entity: params.entity,
            query: request.nextUrl.searchParams.get('q') ?? undefined,
            limit: Number(request.nextUrl.searchParams.get('limit') ?? 100),
            offset: Number(request.nextUrl.searchParams.get('offset') ?? 0),
        });

        const rows = await query<Record<string, unknown>>(
            'SELECT * FROM medical_travel_entities WHERE entity_type = $1 LIMIT $2 OFFSET $3',
            [parsed.entity, parsed.limit, parsed.offset]
        );

        return NextResponse.json({
            success: true,
            data: rows.rows.map((row) => mapEntityRow(row)),
        });
    },
    { route: '/api/medical-travel/entities/[entity]' }
);
