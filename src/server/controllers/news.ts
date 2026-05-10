import { NextRequest, NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { requireNewsManage } from '@/app/api/news/auth';
import {
    createNewsInService,
    deleteNewsInService,
    getNewsBySlugInService,
    listNewsInService,
    NewsDomainError,
    updateNewsInService,
} from '@/server/services/newsService';
import {
    newsCreateDraftSchema,
    newsCreateSchema,
    newsListQuerySchema,
    newsUpdateDraftSchema,
    newsUpdateSchema,
    wantsStrictNewsCreateValidation,
    wantsStrictNewsUpdateValidation,
} from '@/server/validators/news';
import { invalidateNewsContent } from '@/lib/cache/invalidation';
import { verifyTokenFromRequest } from '@/server/services/authService';
import { getClientIp } from '@/server/utils/rateLimit';

function buildRequestAuditContext(request: Request) {
    return {
        requestId: request.headers.get('x-request-id') ?? 'unknown',
        ipAddress: getClientIp(request),
        userAgent: request.headers.get('user-agent') ?? 'unknown',
    };
}
import { buildCacheKey, cacheFetch, CACHE_PREFIX, CACHE_TTL } from '@/lib/cache/distributed';

function readSlug(value: unknown): string | undefined {
    if (typeof value === 'object' && value !== null && 'slug' in value) {
        const slug = (value as { slug?: unknown }).slug;
        if (typeof slug === 'string' && slug.trim().length > 0) {
            return slug.trim();
        }
    }

    return undefined;
}

function unsupportedUploadResponse() {
    return NextResponse.json(
        {
            success: false,
            error: 'Direct news image upload is not migrated yet. Upload image first and pass image_url.',
        },
        { status: 501 }
    );
}

function parseFormValue(value: FormDataEntryValue | null): string | undefined {
    if (value === null) return undefined;
    const normalized = String(value).trim();
    return normalized.length > 0 ? normalized : undefined;
}

function parseOptionalDateValue(value: FormDataEntryValue | null): string | null | undefined {
    if (value === null) return undefined;
    const normalized = String(value).trim();
    return normalized.length > 0 ? normalized : null;
}

function parseJsonField<T>(value: string | undefined): T | undefined {
    if (!value) return undefined;
    try {
        return JSON.parse(value) as T;
    } catch {
        return undefined;
    }
}

function toBool(value: unknown): boolean {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
        const normalized = value.trim().toLowerCase();
        return normalized === 'true' || normalized === '1' || normalized === 'yes';
    }
    return false;
}

function handleError(error: unknown, fallbackMessage: string): NextResponse {
    if (error instanceof ZodError) {
        return NextResponse.json(
            {
                success: false,
                error: 'Invalid payload',
                issues: error.issues.map((issue) => ({
                    path: issue.path.map(String).join('.') || '(root)',
                    message: issue.message,
                })),
            },
            { status: 400 }
        );
    }

    const maybePg = error as { code?: string; message?: string };
    if (maybePg?.code === '23503') {
        return NextResponse.json(
            { success: false, error: 'Invalid relation reference (e.g. author_id)' },
            { status: 400 }
        );
    }

    if (maybePg?.code === '23505') {
        return NextResponse.json(
            { success: false, error: 'Article with this slug already exists' },
            { status: 409 }
        );
    }

    if (maybePg?.code === '22P02') {
        return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 });
    }

    if (error instanceof NewsDomainError) {
        return NextResponse.json(
            {
                success: false,
                error: error.message,
                ...(error.issues ? { issues: error.issues } : {}),
            },
            { status: error.statusCode }
        );
    }

    // Log unexpected errors for debugging
    console.error('[News Controller] Unexpected error:', error);
    if (error instanceof Error) {
        console.error('[News Controller] Error stack:', error.stack);
    }

    return NextResponse.json({ success: false, error: fallbackMessage }, { status: 500 });
}

async function parseCreatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            throw unsupportedUploadResponse();
        }

        const formPayload = {
            title: parseFormValue(form.get('title')),
            excerpt: parseFormValue(form.get('excerpt')) ?? null,
            content: parseFormValue(form.get('content')),
            author_id: parseFormValue(form.get('author_id')) ?? null,
            is_published: parseFormValue(form.get('is_published')),
            is_featured: parseFormValue(form.get('is_featured')),
            image_url: parseFormValue(form.get('image_url')) ?? null,
            image_alt: parseFormValue(form.get('image_alt')) ?? null,
            display_published_at: parseOptionalDateValue(form.get('display_published_at')),
            seo: parseJsonField(form.get('seo') ? String(form.get('seo')) : undefined),
            headings: parseJsonField(
                form.get('headings') ? String(form.get('headings')) : undefined
            ),
        };
        const raw = formPayload as Record<string, unknown>;
        if (wantsStrictNewsCreateValidation(raw)) {
            return newsCreateSchema.parse(formPayload);
        }
        return newsCreateDraftSchema.parse(formPayload);
    }

    const body = (await request.json()) as Record<string, unknown>;
    if (wantsStrictNewsCreateValidation(body)) {
        return newsCreateSchema.parse(body);
    }
    return newsCreateDraftSchema.parse(body);
}

async function parseUpdatePayload(request: NextRequest) {
    const contentType = request.headers.get('content-type') ?? '';

    if (contentType.includes('multipart/form-data')) {
        const form = await request.formData();
        const uploadedImage = form.get('image');
        if (uploadedImage instanceof File && uploadedImage.size > 0) {
            throw unsupportedUploadResponse();
        }

        const formPayload = {
            title: parseFormValue(form.get('title')),
            slug: parseFormValue(form.get('slug')),
            excerpt: parseFormValue(form.get('excerpt')),
            content: parseFormValue(form.get('content')),
            author_id: parseFormValue(form.get('author_id')),
            is_published: parseFormValue(form.get('is_published')),
            is_featured: parseFormValue(form.get('is_featured')),
            image_url: parseFormValue(form.get('image_url')),
            image_alt: parseFormValue(form.get('image_alt')),
            display_published_at: parseOptionalDateValue(form.get('display_published_at')),
            seo: parseJsonField(form.get('seo') ? String(form.get('seo')) : undefined),
            headings: parseJsonField(
                form.get('headings') ? String(form.get('headings')) : undefined
            ),
        };
        const raw = formPayload as Record<string, unknown>;
        if (wantsStrictNewsUpdateValidation(raw)) {
            return newsUpdateSchema.parse(formPayload);
        }
        return newsUpdateDraftSchema.parse(formPayload);
    }

    const body = (await request.json()) as Record<string, unknown>;
    if (wantsStrictNewsUpdateValidation(body)) {
        return newsUpdateSchema.parse(body);
    }
    return newsUpdateDraftSchema.parse(body);
}

export async function listNews(request: NextRequest) {
    try {
        const url = new URL(request.url);
        const query = newsListQuerySchema.parse({
            page: url.searchParams.get('page') ?? '1',
            limit: url.searchParams.get('limit') ?? '10',
            published_only: url.searchParams.get('published_only') ?? undefined,
            featured: url.searchParams.get('featured') ?? undefined,
            lang: url.searchParams.get('lang') ?? undefined,
        });

        const cacheKey = buildCacheKey(CACHE_PREFIX.NEWS, {
            page: String(query.page),
            limit: String(query.limit),
            published_only: query.published_only,
            featured: query.featured,
            lang: query.lang,
        });

        const body = await cacheFetch(
            cacheKey,
            async () => {
                const result = await listNewsInService({
                    page: query.page,
                    limit: query.limit,
                    publishedOnly: query.published_only !== 'false',
                    featured: query.featured === 'true',
                    lang: query.lang,
                });
                return {
                    success: true as const,
                    data: result.rows,
                    pagination: result.pagination,
                };
            },
            { ttlSeconds: CACHE_TTL.NEWS_LIST }
        );

        return NextResponse.json(body, {
            headers: { 'x-pagination-total': String(body.pagination.total) },
        });
    } catch (error) {
        return handleError(error, 'Failed to fetch news');
    }
}

export async function createNews(request: NextRequest) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = await parseCreatePayload(request);
        const result = await createNewsInService(payload);
        invalidateNewsContent(readSlug(result));
        return NextResponse.json({ success: true, data: result }, { status: 201 });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to create article');
    }
}

export async function getNewsBySlug(request: NextRequest, slug: string) {
    try {
        const url = new URL(request.url);
        const result = await getNewsBySlugInService(
            slug,
            url.searchParams.get('lang') ?? undefined
        );
        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return handleError(error, 'Failed to fetch article');
    }
}

export async function updateNews(request: NextRequest, slug: string) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const payload = await parseUpdatePayload(request);
        const user = verifyTokenFromRequest(request);
        const result = await updateNewsInService(
            slug,
            payload,
            user,
            buildRequestAuditContext(request)
        );
        invalidateNewsContent(readSlug(result) ?? slug);

        const warnings: string[] = [];
        if (toBool(payload.is_published) && !payload.seo) {
            warnings.push(
                'SEO metadata not provided; publish succeeded with informational warning.'
            );
        }

        return NextResponse.json({
            success: true,
            data: result,
            ...(warnings.length > 0 ? { warnings } : {}),
        });
    } catch (error) {
        if (error instanceof NextResponse) return error;
        return handleError(error, 'Failed to update article');
    }
}

export async function removeNews(request: NextRequest, slug: string) {
    const auth = await requireNewsManage(request);
    if (!auth.allowed) return auth.response;

    try {
        const user = verifyTokenFromRequest(request);
        await deleteNewsInService(slug, user, buildRequestAuditContext(request));
        invalidateNewsContent(slug);
        return NextResponse.json({
            success: true,
            data: { message: 'Article deleted successfully' },
        });
    } catch (error) {
        return handleError(error, 'Failed to delete article');
    }
}
