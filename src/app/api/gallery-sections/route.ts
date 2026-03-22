import { log } from '@/lib/logger';
import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { gallerySectionPhotos, gallerySections } from '@/db/schema';
import { asc, eq, sql } from 'drizzle-orm';
import { requireImagesManage } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { toGallerySectionApiRow } from './_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const runtime = 'nodejs';

export const dynamic = 'force-dynamic';

async function GETHandler(_request: NextRequest) {
    try {
        const sections = await db
            .select()
            .from(gallerySections)
            .orderBy(asc(gallerySections.orderIndex));

        const photoCounts = await db
            .select({
                sectionKey: gallerySectionPhotos.sectionKey,
                total: sql<number>`count(*)::int`,
            })
            .from(gallerySectionPhotos)
            .groupBy(gallerySectionPhotos.sectionKey);

        const photoCountMap = new Map(photoCounts.map((row) => [row.sectionKey, row.total]));

        return success(
            sections.map((section) => ({
                ...toGallerySectionApiRow(section),
                photo_count: photoCountMap.get(section.sectionKey) ?? 0,
            }))
        );
    } catch (err) {
        log.error('Error fetching gallery sections', {
            error: err,
            route: '/api/gallery-sections',
        });
        return error('Failed to fetch gallery sections', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/gallery-sections' });

async function POSTHandler(request: NextRequest) {
    const auth = await requireImagesManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as {
            section_key?: string;
            title?: string;
            description?: string;
            order_index?: number;
        };

        const sectionKey = String(body.section_key ?? '').trim();
        const title = String(body.title ?? '').trim();

        if (!sectionKey || !title) {
            return error('section_key and title are required', 400);
        }

        const existing = await db
            .select({ id: gallerySections.id })
            .from(gallerySections)
            .where(eq(gallerySections.sectionKey, sectionKey))
            .limit(1);

        if (existing[0]) {
            return Response.json(
                { success: false, error: 'Section already exists' },
                { status: 409 }
            );
        }

        const createdRows = await db
            .insert(gallerySections)
            .values({
                sectionKey,
                title,
                description: body.description || null,
                orderIndex: body.order_index ?? 0,
                isActive: 1,
            })
            .returning();
        const created = createdRows[0];

        return Response.json(
            { success: true, data: toGallerySectionApiRow(created) },
            { status: 201 }
        );
    } catch (e) {
        log.error('Error creating gallery section', { error: e, route: '/api/gallery-sections' });
        return error('Failed to create section', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/gallery-sections' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
