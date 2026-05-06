import { NextRequest } from 'next/server';
import { db, success, error } from '@/db/drizzle';
import { log } from '@/lib/logger';
import { requireAdmin } from './auth';
import { methodNotAllowed } from '../_lib/methodNotAllowed';
import { contentTranslations, patientContent } from '@/db/schema';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { safePatientContentColumns, toPatientContentApiRow } from './_lib';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    try {
        const { searchParams } = request.nextUrl;
        const contentType = searchParams.get('type');
        const category = searchParams.get('category');
        const publishedOnly = searchParams.get('published') !== 'false';
        const lang = searchParams.get('lang');
        const limit = parseInt(searchParams.get('limit') || '100');
        const page = parseInt(searchParams.get('page') || '1');
        const offset = (page - 1) * limit;

        const whereParts = [];

        if (publishedOnly) {
            whereParts.push(eq(patientContent.isPublished, 1));
        }

        if (contentType) {
            whereParts.push(eq(patientContent.contentType, contentType));
        }

        if (category) {
            whereParts.push(eq(patientContent.category, category));
        }

        const where = whereParts.length > 0 ? and(...whereParts) : undefined;

        const countRows = await db
            .select({ total: sql<number>`count(*)::int` })
            .from(patientContent)
            .where(where);
        const total = Number(countRows[0]?.total ?? 0);

        const rows = await db
            .select(safePatientContentColumns)
            .from(patientContent)
            .where(where)
            .orderBy(asc(patientContent.orderIndex), desc(patientContent.createdAt))
            .limit(limit)
            .offset(offset);

        const apiRows = rows.map(toPatientContentApiRow);

        if (lang && lang !== 'pl' && apiRows.length > 0) {
            const ids = apiRows.map((r) => r.id);
            const translations = await db
                .select({
                    entityId: contentTranslations.entityId,
                    fieldName: contentTranslations.fieldName,
                    value: contentTranslations.value,
                })
                .from(contentTranslations)
                .where(
                    and(
                        eq(contentTranslations.entityType, 'patient_content'),
                        eq(contentTranslations.lang, lang),
                        inArray(contentTranslations.entityId, ids)
                    )
                );
            const tMap = new Map<string, Map<string, string>>();
            for (const t of translations) {
                if (!tMap.has(String(t.entityId))) tMap.set(String(t.entityId), new Map());
                tMap.get(String(t.entityId))!.set(t.fieldName, t.value ?? '');
            }
            for (const row of apiRows) {
                const fields = tMap.get(String(row.id));
                if (fields) {
                    for (const [field, value] of fields) {
                        if (!value) continue;
                        // seo_title / seo_description are stored flat in content_translations
                        // but must be delivered inside seo_metadata so the frontend shape
                        // stays consistent regardless of locale.
                        if (field === 'seo_title') {
                            const existing =
                                (row.seo_metadata as Record<string, unknown> | null) ?? {};
                            (row as Record<string, unknown>).seo_metadata = {
                                ...existing,
                                seoTitle: value,
                            };
                        } else if (field === 'seo_description') {
                            const existing =
                                (row.seo_metadata as Record<string, unknown> | null) ?? {};
                            (row as Record<string, unknown>).seo_metadata = {
                                ...existing,
                                metaDescription: value,
                            };
                        } else {
                            (row as Record<string, unknown>)[field] = value;
                        }
                    }
                }
            }
        }

        return success(apiRows, {
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (e) {
        log.error('Error fetching patient content', {
            error: e instanceof Error ? e.message : String(e),
            route: '/api/patient-content',
        });
        return error('Failed to fetch patient content', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/patient-content' });

function generateSlug(title: string): string {
    return title
        .toLowerCase()
        .replace(/[ąàáâãä]/g, 'a')
        .replace(/[ćçč]/g, 'c')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[łl]/g, 'l')
        .replace(/[ńñ]/g, 'n')
        .replace(/[óòôõö]/g, 'o')
        .replace(/[śšş]/g, 's')
        .replace(/[üùúû]/g, 'u')
        .replace(/[żźž]/g, 'z')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    try {
        const body = (await request.json()) as Record<string, unknown>;

        const contentType = String(body.content_type || '').trim();
        if (!['guide', 'preparation', 'faq', 'resource'].includes(contentType)) {
            return error('Invalid content_type. Must be: guide, preparation, faq, resource');
        }

        const title = String(body.title || '').trim();
        if (!title) return error('Title is required');

        const slug = body.slug ? String(body.slug).trim() : generateSlug(title);
        const summary = body.summary ? String(body.summary).trim() : null;
        const content = body.content ? String(body.content).trim() : null;
        const iconKey = body.icon_key ? String(body.icon_key).trim() : null;
        const category = body.category ? String(body.category).trim() : null;
        const fileUrl = body.file_url ? String(body.file_url).trim() : null;
        const fileName = body.file_name ? String(body.file_name).trim() : null;
        const imageUrl = body.image_url ? String(body.image_url).trim() : null;
        const seoMetadata = body.seo_metadata ?? null;
        const orderIndex = body.order_index !== undefined ? Number(body.order_index) : 0;
        const isPublished = body.is_published ? 1 : 0;
        const publishedAt = isPublished ? new Date() : null;

        const createdRows = await db
            .insert(patientContent)
            .values({
                contentType,
                title,
                slug,
                summary,
                content,
                iconKey,
                category,
                fileUrl,
                fileName,
                imageUrl,
                seoMetadata,
                orderIndex,
                isPublished,
                publishedAt,
            })
            .returning(safePatientContentColumns);
        const created = createdRows[0];

        return success(toPatientContentApiRow(created));
    } catch (e) {
        const maybePg = e as { code?: string };
        if (maybePg?.code === '23505') {
            return error('Content with this slug already exists', 409);
        }
        log.error('Error creating patient content', {
            error: e instanceof Error ? e.message : e,
            route: '/api/patient-content',
        });
        return error('Failed to create patient content', 500);
    }
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/patient-content' });

export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
