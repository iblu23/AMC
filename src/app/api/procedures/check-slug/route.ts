import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db/drizzle';
import { procedures } from '@/db/schema';
import { and, eq, ne } from 'drizzle-orm';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const url = new URL(request.url);
    const slug = url.searchParams.get('slug');
    const excludeId = url.searchParams.get('exclude_id');

    if (!slug) {
        return NextResponse.json(
            { success: false, error: 'Missing slug parameter' },
            { status: 400 }
        );
    }

    const rows = await db
        .select({ id: procedures.id, name: procedures.name })
        .from(procedures)
        .where(
            excludeId
                ? and(eq(procedures.slug, slug), ne(procedures.id, Number(excludeId)))
                : eq(procedures.slug, slug)
        );

    return NextResponse.json({
        success: true,
        data: {
            available: rows.length === 0,
            existing: rows.length > 0 ? { id: rows[0].id, name: rows[0].name } : null,
        },
    });
}

export const GET = withErrorHandling(GETHandler, { route: '/api/procedures/check-slug' });
