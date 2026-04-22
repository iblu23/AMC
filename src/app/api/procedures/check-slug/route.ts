import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { news, procedures, services, staff } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { buildSlugAlternatives } from '@/features/procedures/validation/seoValidation';
import { requireProceduresManage } from '../auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) return auth.response;

    const url = new URL(request.url);
    const slug = url.searchParams.get('slug');
    const excludeId = url.searchParams.get('exclude_id');

    if (!slug) {
        return NextResponse.json(
            { success: false, error: 'Missing slug parameter' },
            { status: 400 }
        );
    }

    const normalizedSlug = slug.trim().toLowerCase();
    const exclusionId = excludeId ? Number(excludeId) : null;

    const [procedureRows, serviceRows, staffRows, newsRows] = await Promise.all([
        db
            .select({ id: procedures.id, name: procedures.name })
            .from(procedures)
            .where(
                exclusionId != null
                    ? and(eq(procedures.slug, normalizedSlug), ne(procedures.id, exclusionId))
                    : eq(procedures.slug, normalizedSlug)
            ),
        db
            .select({ id: services.id, name: services.name })
            .from(services)
            .where(eq(services.slug, normalizedSlug)),
        db
            .select({ id: staff.id, name: staff.name })
            .from(staff)
            .where(eq(staff.slug, normalizedSlug)),
        db
            .select({ id: news.id, name: news.title })
            .from(news)
            .where(eq(news.slug, normalizedSlug)),
    ]);

    const collisions = [
        ...procedureRows.map((row) => ({ source: 'procedures', id: row.id, name: row.name })),
        ...serviceRows.map((row) => ({ source: 'services', id: row.id, name: row.name })),
        ...staffRows.map((row) => ({ source: 'staff', id: row.id, name: row.name })),
        ...newsRows.map((row) => ({ source: 'news', id: row.id, name: row.name })),
    ];

    const slugIndex = {
        exact: normalizedSlug,
        suggestions: buildSlugAlternatives(normalizedSlug),
        collisionCount: collisions.length,
    };

    return NextResponse.json({
        success: true,
        data: {
            available: collisions.length === 0,
            existing: collisions.length > 0 ? collisions[0] : null,
            collisions,
            slugIndex,
        },
    });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/check-slug' });
