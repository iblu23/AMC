import {
    countNews,
    createNews,
    deleteNews,
    findNewsBySlug,
    listNews,
    listNewsBySlugOrId,
    listNewsFieldTranslations,
    listNewsTranslations,
    updateNews,
} from '@/server/repositories/news.repository';
import { JwtPayload } from '@/server/services/authService';
import {
    buildSuperadminAuditContext,
    recordSuperadminAuditEntry,
    SUPERADMIN_AUDIT_ACTIONS,
} from '@/server/services/superadminAuditService';

export class NewsDomainError extends Error {
    statusCode: number;
    issues?: Array<{ path: string; message: string }>;

    constructor(
        message: string,
        statusCode: number,
        issues?: Array<{ path: string; message: string }>
    ) {
        super(message);
        this.name = 'NewsDomainError';
        this.statusCode = statusCode;
        this.issues = issues;
    }
}

function parseRouteId(slug: string): number {
    const parsed = Number.parseInt(slug, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
}

function toBool(input: unknown, fallback = false): boolean {
    if (typeof input === 'boolean') return input;
    if (typeof input === 'number') return input !== 0;
    if (typeof input === 'string') {
        const normalized = input.trim().toLowerCase();
        if (normalized === 'true' || normalized === '1' || normalized === 'yes') return true;
        if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
    }
    return fallback;
}

function generateSlug(title: string) {
    const normalized = title
        .toLowerCase()
        .replace(/[ąàáâãäå]/g, 'a')
        .replace(/[ęèéêë]/g, 'e')
        .replace(/[ìíîï]/g, 'i')
        .replace(/[ółòóôõö]/g, 'o')
        .replace(/[ùúûü]/g, 'u')
        .replace(/[ćç]/g, 'c')
        .replace(/[ńñ]/g, 'n')
        .replace(/[śš]/g, 's')
        .replace(/[źżž]/g, 'z')
        .replace(/[łľ]/g, 'l')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .substring(0, 100);

    return normalized || 'article';
}

function normalizeOptionalString(value: unknown): string | null {
    if (typeof value !== 'string') return null;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
}

function normalizeOptionalDate(value: unknown): string | null {
    if (!value) return null;
    if (value instanceof Date) {
        return value.toISOString();
    }
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed.length > 0 ? trimmed : null;
    }
    return null;
}

function isUniqueSlugViolation(error: unknown): boolean {
    if (!(error instanceof Error)) return false;
    const pgError = error as Error & { code?: string; constraint?: string };
    if (pgError.code !== '23505') return false;

    const constraint = String(pgError.constraint || '').toLowerCase();
    const message = String(pgError.message || '').toLowerCase();
    return constraint.includes('news_slug') || message.includes('news_slug_idx');
}

export async function listNewsInService(input: {
    page: number;
    limit: number;
    publishedOnly: boolean;
    lang?: string;
}) {
    const offset = (input.page - 1) * input.limit;
    const [total, rows] = await Promise.all([
        countNews(input.publishedOnly),
        listNews({ publishedOnly: input.publishedOnly, limit: input.limit, offset }),
    ]);

    if (input.lang && input.lang !== 'pl' && rows.length > 0) {
        const ids = rows.map((row) => row.id as number);
        const translations = (await listNewsTranslations(input.lang, ids)) as Array<{
            entity_id: number;
            field_name: string;
            value: string;
        }>;

        const tMap = new Map<string, Map<string, string>>();
        for (const item of translations) {
            if (!tMap.has(String(item.entity_id))) tMap.set(String(item.entity_id), new Map());
            tMap.get(String(item.entity_id))!.set(item.field_name, item.value);
        }

        for (const row of rows) {
            const fields = tMap.get(String(row.id));
            if (!fields) continue;
            for (const [field, value] of fields) {
                if (value) (row as Record<string, unknown>)[field] = value;
            }
        }
    }

    return {
        rows,
        pagination: {
            page: input.page,
            limit: input.limit,
            total,
            totalPages: Math.ceil(total / input.limit),
        },
    };
}

export async function getNewsBySlugInService(slug: string, lang?: string) {
    const row = (await listNewsBySlugOrId(slug, parseRouteId(slug))) as
        | (Record<string, unknown> & {
              id: number;
              is_published: number | boolean;
              published_at: string | null;
          })
        | null;

    if (!row) {
        throw new NewsDomainError('Article not found', 404);
    }

    if (lang && lang !== 'pl') {
        const translations = await listNewsFieldTranslations(lang, row.id);
        if (translations.length > 0) {
            const translated: Record<string, string> = {};
            for (const item of translations) {
                if (item.value) translated[item.field_name] = item.value;
            }
            return { ...row, ...translated };
        }
    }

    return row;
}

export async function createNewsInService(input: {
    title: string;
    slug?: string;
    excerpt?: string | null;
    content: string;
    author_id?: number | null;
    is_published?: unknown;
    image_url?: string | null;
    image_alt?: string | null;
    display_published_at?: string | null;
    seo?: Record<string, unknown> | null;
    headings?: Array<{ id: string; level: number; text: string }> | null;
}) {
    const preferredSlug = typeof input.slug === 'string' ? input.slug.trim() : '';
    const baseSlug = generateSlug(preferredSlug || input.title);
    let slug = baseSlug;
    const existingSlug = await findNewsBySlug(slug);
    if (existingSlug) {
        slug = `${baseSlug}-${Date.now()}`;
    }

    const isPublished = toBool(input.is_published);
    const publishedAt = isPublished ? new Date().toISOString() : null;

    const createPayload = {
        title: input.title,
        excerpt: input.excerpt ?? null,
        content: input.content,
        imageUrl: input.image_url ?? null,
        imageAlt: input.image_alt ?? null,
        authorId: input.author_id ?? null,
        isPublished,
        publishedAt,
        displayPublishedAt: input.display_published_at ?? null,
        seoMetadata: (input.seo as Record<string, unknown>) ?? null,
        headings: input.headings ?? null,
    };

    try {
        return await createNews({
            ...createPayload,
            slug,
        });
    } catch (error) {
        if (!isUniqueSlugViolation(error)) {
            throw error;
        }

        const fallbackSlug = `${baseSlug}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
        return createNews({
            ...createPayload,
            slug: fallbackSlug,
        });
    }
}

export async function updateNewsInService(
    slug: string,
    input: {
        title?: string;
        slug?: string;
        excerpt?: string | null;
        content?: string;
        author_id?: number | null;
        is_published?: unknown;
        image_url?: string | null;
        image_alt?: string | null;
        display_published_at?: string | null;
        seo?: Record<string, unknown> | null;
        headings?: Array<{ id: string; level: number; text: string }> | null;
    },
    user?: JwtPayload | null,
    auditContext?: {
        requestId?: string | null;
        ipAddress?: string | null;
        userAgent?: string | null;
    }
) {
    const existing = (await listNewsBySlugOrId(slug, parseRouteId(slug))) as
        | (Record<string, unknown> & {
              id: number;
              is_published: number | boolean;
              published_at: string | null;
          })
        | null;

    if (!existing) {
        throw new NewsDomainError('Article not found', 404);
    }

    const preferredSlug = typeof input.slug === 'string' ? input.slug.trim() : '';
    const nextSlug = preferredSlug ? generateSlug(preferredSlug) : String(existing.slug);

    if (nextSlug !== String(existing.slug)) {
        const conflicting = await findNewsBySlug(nextSlug);
        if (conflicting && Number(conflicting.id) !== existing.id) {
            throw new NewsDomainError('Article slug already exists', 409);
        }
    }

    const isPublished =
        input.is_published !== undefined
            ? toBool(input.is_published)
            : toBool(existing.is_published);

    const publishedAt =
        isPublished && !toBool(existing.is_published)
            ? new Date().toISOString()
            : normalizeOptionalDate(existing.published_at);

    const mergedContent =
        input.content !== undefined
            ? normalizeOptionalString(input.content)
            : normalizeOptionalString(existing.content);
    const mergedImageUrl =
        input.image_url !== undefined
            ? normalizeOptionalString(input.image_url)
            : normalizeOptionalString(existing.image_url);
    const mergedImageAlt =
        input.image_alt !== undefined
            ? normalizeOptionalString(input.image_alt)
            : normalizeOptionalString(existing.image_alt);

    if (isPublished) {
        const issues: Array<{ path: string; message: string }> = [];

        if (!mergedContent) {
            issues.push({
                path: 'content',
                message: 'Content is required for publication',
            });
        }

        if (!mergedImageUrl) {
            issues.push({
                path: 'image_url',
                message: 'Featured image is required for publication',
            });
        }

        if (!mergedImageAlt) {
            issues.push({
                path: 'image_alt',
                message: 'Featured image alt text is required for publication',
            });
        }

        if (issues.length > 0) {
            throw new NewsDomainError('Invalid payload', 400, issues);
        }
    }

    await updateNews({
        id: existing.id,
        slug: nextSlug,
        title: input.title ?? String(existing.title),
        excerpt:
            input.excerpt !== undefined
                ? input.excerpt
                : ((existing.excerpt as string | null | undefined) ?? null),
        content: mergedContent ?? '',
        imageUrl: mergedImageUrl,
        imageAlt: mergedImageAlt,
        displayPublishedAt:
            input.display_published_at !== undefined
                ? input.display_published_at?.trim() || null
                : normalizeOptionalDate(existing.display_published_at),
        authorId:
            input.author_id !== undefined
                ? input.author_id
                : ((existing.author_id as number | null | undefined) ?? null),
        isPublished,
        publishedAt,
        seoMetadata:
            input.seo !== undefined
                ? (input.seo as Record<string, unknown>)
                : ((existing.seo_metadata as Record<string, unknown> | null) ?? null),
        headings:
            input.headings !== undefined
                ? input.headings
                : ((existing.headings as Array<{
                      id: string;
                      level: number;
                      text: string;
                  }> | null) ?? null),
    });

    const updated = await listNewsBySlugOrId(String(existing.id), existing.id);

    if (user?.role === 'superadmin' && updated) {
        await recordSuperadminAuditEntry({
            userId: user.id,
            action: SUPERADMIN_AUDIT_ACTIONS.UPDATE_NEWS,
            resourceType: 'news',
            resourceId: existing.id,
            beforeState: {
                id: existing.id,
                title: existing.title,
                excerpt: existing.excerpt,
                isPublished: existing.is_published,
                imageUrl: existing.image_url,
                imageAlt: existing.image_alt,
                displayPublishedAt: existing.display_published_at,
            },
            afterState: {
                id: updated.id,
                title: updated.title,
                excerpt: updated.excerpt,
                isPublished: updated.is_published,
                imageUrl: updated.image_url,
                imageAlt: updated.image_alt,
                displayPublishedAt: updated.display_published_at,
            },
            metadata: {
                slug,
            },
            ...buildSuperadminAuditContext(auditContext ?? {}),
        });
    }

    return updated;
}

export async function deleteNewsInService(
    slug: string,
    user?: JwtPayload | null,
    auditContext?: {
        requestId?: string | null;
        ipAddress?: string | null;
        userAgent?: string | null;
    }
) {
    const existing = (await listNewsBySlugOrId(slug, parseRouteId(slug))) as
        | (Record<string, unknown> & { id: number })
        | null;

    if (!existing) {
        throw new NewsDomainError('Article not found', 404);
    }

    const beforeState = {
        id: existing.id,
        title: existing.title,
        excerpt: existing.excerpt,
        isPublished: existing.is_published,
        imageUrl: existing.image_url,
        imageAlt: existing.image_alt,
    };

    await deleteNews(existing.id);

    if (user?.role === 'superadmin') {
        await recordSuperadminAuditEntry({
            userId: user.id,
            action: SUPERADMIN_AUDIT_ACTIONS.DELETE_NEWS,
            resourceType: 'news',
            resourceId: existing.id,
            beforeState,
            afterState: null,
            metadata: {
                slug,
            },
            ...buildSuperadminAuditContext(auditContext ?? {}),
        });
    }
}
