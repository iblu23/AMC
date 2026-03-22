import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/db/drizzle';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RevisionRow {
    id: number;
    content_location_id: number;
    revision_number: number;
    title_variant: string | null;
    description_variant: string | null;
    content_variant: string | null;
    ai_generated_content: string | null;
    canonical_url: string | null;
    schema_markup: unknown;
    hreflang_overrides: unknown;
    is_canonical: number;
    is_published: number;
    changed_by: number | null;
    changed_by_email: string | null;
    change_summary: string | null;
    created_at: string;
}

async function GETHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (!Number.isFinite(numericId)) {
        return NextResponse.json(
            { success: false, error: 'Invalid ID' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    const { rows } = await query<RevisionRow>(
        `SELECT * FROM content_location_revisions
         WHERE content_location_id = $1
         ORDER BY revision_number DESC
         LIMIT 50`,
        [numericId]
    );

    const revisions = rows.map((r) => ({
        id: r.id,
        contentLocationId: r.content_location_id,
        revisionNumber: r.revision_number,
        titleVariant: r.title_variant,
        descriptionVariant: r.description_variant,
        contentVariant: r.content_variant,
        aiGeneratedContent: r.ai_generated_content,
        canonicalUrl: r.canonical_url,
        schemaMarkup: r.schema_markup,
        hreflangOverrides: r.hreflang_overrides,
        isCanonical: Boolean(r.is_canonical),
        isPublished: Boolean(r.is_published),
        changedBy: r.changed_by,
        changedByEmail: r.changed_by_email,
        changeSummary: r.change_summary,
        createdAt: r.created_at,
    }));

    return NextResponse.json(
        { success: true, data: revisions },
        { headers: { 'x-request-id': requestId } }
    );
}

export const GET = withErrorHandling(GETHandler, { route: '/api/content-locations/[id]/revisions' });

// POST - Rollback to a specific revision
async function POSTHandler(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);
    if (!auth.allowed) return auth.response;

    const { id } = await params;
    const numericId = parseInt(id, 10);
    if (!Number.isFinite(numericId)) {
        return NextResponse.json(
            { success: false, error: 'Invalid ID' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    const body: { revisionNumber: number } = await request.json();
    if (!body.revisionNumber) {
        return NextResponse.json(
            { success: false, error: 'revisionNumber is required' },
            { status: 400, headers: { 'x-request-id': requestId } }
        );
    }

    // Get the target revision
    const { rows } = await query<RevisionRow>(
        `SELECT * FROM content_location_revisions
         WHERE content_location_id = $1 AND revision_number = $2`,
        [numericId, body.revisionNumber]
    );
    const revision = rows[0];
    if (!revision) {
        return NextResponse.json(
            { success: false, error: 'Revision not found' },
            { status: 404, headers: { 'x-request-id': requestId } }
        );
    }

    // Save current state as new revision before rollback
    const { rows: revRows } = await query<{ max_rev: number }>(
        'SELECT COALESCE(MAX(revision_number), 0) AS max_rev FROM content_location_revisions WHERE content_location_id = $1',
        [numericId]
    );
    const nextRevision = (revRows[0]?.max_rev ?? 0) + 1;

    const { rows: currentRows } = await query<RevisionRow>(
        `SELECT title_variant, description_variant, content_variant, ai_generated_content,
                canonical_url, schema_markup, hreflang_overrides, is_canonical, is_published
         FROM content_locations WHERE id = $1`,
        [numericId]
    );
    const current = currentRows[0];

    await query(
        `INSERT INTO content_location_revisions
            (content_location_id, revision_number, title_variant, description_variant,
             content_variant, ai_generated_content, canonical_url, schema_markup,
             hreflang_overrides, is_canonical, is_published, changed_by, changed_by_email, change_summary)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
            numericId,
            nextRevision,
            current?.title_variant ?? null,
            current?.description_variant ?? null,
            current?.content_variant ?? null,
            current?.ai_generated_content ?? null,
            current?.canonical_url ?? null,
            current?.schema_markup ? JSON.stringify(current.schema_markup) : null,
            current?.hreflang_overrides ? JSON.stringify(current.hreflang_overrides) : null,
            current?.is_canonical ?? 0,
            current?.is_published ?? 1,
            auth.user.id,
            auth.user.email,
            `Rollback to revision #${body.revisionNumber}`,
        ]
    );

    // Apply rollback
    await query(
        `UPDATE content_locations SET
            title_variant = $1,
            description_variant = $2,
            content_variant = $3,
            ai_generated_content = $4,
            canonical_url = $5,
            schema_markup = $6,
            hreflang_overrides = $7,
            is_canonical = $8,
            is_published = $9,
            last_edited_by = $10,
            updated_at = NOW()
         WHERE id = $11`,
        [
            revision.title_variant,
            revision.description_variant,
            revision.content_variant,
            revision.ai_generated_content,
            revision.canonical_url,
            revision.schema_markup ? JSON.stringify(revision.schema_markup) : null,
            revision.hreflang_overrides ? JSON.stringify(revision.hreflang_overrides) : null,
            revision.is_canonical,
            revision.is_published,
            auth.user.id,
            numericId,
        ]
    );

    log.info('Content location rolled back', {
        requestId,
        adminId: auth.user.id,
        contentLocationId: numericId,
        rolledBackTo: body.revisionNumber,
        newRevision: nextRevision,
    });

    return NextResponse.json(
        {
            success: true,
            data: { id: numericId, rolledBackTo: body.revisionNumber, newRevision: nextRevision },
        },
        { headers: { 'x-request-id': requestId } }
    );
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/content-locations/[id]/revisions' });
