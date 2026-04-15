import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { methodNotAllowed } from '@/app/api/_lib/methodNotAllowed';
import { requireProceduresManage } from '@/app/api/procedures/auth';
import { getProcedureInService } from '@/server/services/proceduresService';
import {
    normalizeProcedureInternalLinkingPlan,
    type ProcedureAiInternalLinkingPlan,
} from '@/features/procedures/internalLinkingPhase';
import { db } from '@/db/drizzle';
import { procedureTreatments } from '@/db/schema';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const requestSchema = z.object({
    plan: z.record(z.string(), z.unknown()),
    locale: z.enum(['pl', 'en', 'de']).optional(),
    destination: z.enum(['content-planning', 'sitemap-tooling', 'both']).default('both'),
    saveToProcedure: z.boolean().default(true),
});

function toText(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function normalizeRelativePath(value: string): string {
    const trimmed = value.trim();
    if (!trimmed) {
        return '/';
    }

    if (/^https?:\/\//i.test(trimmed)) {
        try {
            const parsed = new URL(trimmed);
            return parsed.pathname || '/';
        } catch {
            return '/';
        }
    }

    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

function slugify(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 80);
}

function deriveRelatedProcedureUrl(item: {
    title: string;
    internalLinkingPlan: Array<{ from: string; to: string }>;
}): string {
    const contextualTarget = item.internalLinkingPlan.find((entry) => {
        const to = normalizeRelativePath(entry.to);
        return to.startsWith('/procedures/') || to.startsWith('/zabiegi/');
    });

    if (contextualTarget) {
        return normalizeRelativePath(contextualTarget.to);
    }

    return `/procedures/${slugify(item.title) || 'related-procedure'}`;
}

function deriveClusterArticleUrl(item: {
    workingTitle: string;
    inboundInternalLinks: Array<{ from: string; to: string }>;
    outboundInternalLinks: Array<{ from: string; to: string }>;
}): string {
    const inboundTarget = item.inboundInternalLinks.find((entry) => {
        const to = normalizeRelativePath(entry.to);
        return to.startsWith('/blog/') || to.startsWith('/aktualnosci/');
    });

    if (inboundTarget) {
        return normalizeRelativePath(inboundTarget.to);
    }

    const outboundFrom = item.outboundInternalLinks.find((entry) => {
        const from = normalizeRelativePath(entry.from);
        return from.startsWith('/blog/') || from.startsWith('/aktualnosci/');
    });

    if (outboundFrom) {
        return normalizeRelativePath(outboundFrom.from);
    }

    return `/blog/${slugify(item.workingTitle) || 'supporting-article'}`;
}

function buildContentPlanningPayload(plan: ProcedureAiInternalLinkingPlan) {
    const procedureCalendarItems = plan.RelatedProcedures.map((item) => ({
        type: 'related-procedure',
        title: item.title,
        purpose: item.purpose,
        targetUrl: deriveRelatedProcedureUrl(item),
        outline: item.outline,
        links: item.internalLinkingPlan,
    }));

    const articleCalendarItems = plan.ClusterArticles.map((item) => ({
        type: 'cluster-article',
        title: item.workingTitle,
        targetUrl: deriveClusterArticleUrl(item),
        primaryKeyword: item.primaryKeyword,
        estimatedWordCount: item.estimatedWordCount,
        outline: item.outline,
        metaDescription: item.metaDescription,
        inboundInternalLinks: item.inboundInternalLinks,
        outboundInternalLinks: item.outboundInternalLinks,
    }));

    return {
        version: '1.0',
        phase: 'PHASE 7 — INTERNAL LINKING SYSTEM',
        coreTopic: plan.CoreTopic,
        hubPages: plan.HubPages.map((hub) => ({
            title: hub.title,
            url: normalizeRelativePath(hub.url),
            role: hub.role,
            primaryKeyword: hub.primaryKeyword,
        })),
        calendarItems: [...procedureCalendarItems, ...articleCalendarItems],
        linkingSchema: plan.LinkingSchema,
        validationRules: plan.ValidationRules,
        rationale: plan.Rationale,
    };
}

function buildSitemapToolingPayload(plan: ProcedureAiInternalLinkingPlan) {
    const relatedProcedureUrls = plan.RelatedProcedures.map((item) => ({
        title: item.title,
        url: deriveRelatedProcedureUrl(item),
        links: item.internalLinkingPlan,
    }));

    const articleUrls = plan.ClusterArticles.map((item) => ({
        title: item.workingTitle,
        url: deriveClusterArticleUrl(item),
        inboundInternalLinks: item.inboundInternalLinks,
        outboundInternalLinks: item.outboundInternalLinks,
    }));

    const allLinkRelationships = [
        ...plan.RelatedProcedures.flatMap((item) => item.internalLinkingPlan),
        ...plan.ClusterArticles.flatMap((item) => item.inboundInternalLinks),
        ...plan.ClusterArticles.flatMap((item) => item.outboundInternalLinks),
    ].map((entry) => ({
        from: normalizeRelativePath(entry.from),
        to: normalizeRelativePath(entry.to),
        anchorText: toText(entry.anchorText),
        anchorType: toText(entry.anchorType),
        linkType: toText(entry.linkType),
        follow: toText(entry.follow),
    }));

    return {
        version: '1.0',
        hubs: plan.HubPages.map((hub) => ({
            title: hub.title,
            url: normalizeRelativePath(hub.url),
            role: hub.role,
            primaryKeyword: hub.primaryKeyword,
            priority: hub.role === 'primary' ? 0.9 : 0.8,
        })),
        relatedProcedurePages: relatedProcedureUrls,
        clusterArticlePages: articleUrls,
        linkRelationships: allLinkRelationships,
    };
}

async function POSTHandler(
    request: NextRequest,
    { params }: { params: Promise<{ slugOrId: string }> }
) {
    const auth = await requireProceduresManage(request);
    if (!auth.allowed) {
        return auth.response;
    }

    const { slugOrId } = await params;
    const parsedPayload = requestSchema.safeParse(await request.json());
    if (!parsedPayload.success) {
        return NextResponse.json(
            {
                success: false,
                error: 'Invalid internal-linking export payload.',
                details: parsedPayload.error.flatten(),
            },
            { status: 400 }
        );
    }
    const payload = parsedPayload.data;
    const requestedLocale = payload.locale ?? 'pl';

    const procedure = (await getProcedureInService(slugOrId, requestedLocale)) as
        | (Record<string, unknown> & {
              id?: unknown;
              treatment?: {
                  locale?: 'pl' | 'en' | 'de';
                  runtime_field_values?: Record<string, unknown> | null;
              } | null;
          })
        | null;

    if (!procedure?.id || !Number.isFinite(Number(procedure.id))) {
        return NextResponse.json(
            { success: false, error: 'Procedure not found for internal-linking export.' },
            { status: 404 }
        );
    }

    const procedureId = Number(procedure.id);
    const coreTopic =
        toText((payload.plan as Record<string, unknown>).CoreTopic) ||
        toText((payload.plan as Record<string, unknown>).coreTopic) ||
        'procedure';

    const normalizedPlan = normalizeProcedureInternalLinkingPlan(payload.plan, {
        coreTopic,
        primaryHubPageUrl: toText((payload.plan as Record<string, unknown>).primaryHubPageUrl),
    });
    const exportLocale = payload.locale ?? procedure.treatment?.locale ?? requestedLocale;

    const contentPlanningPayload = buildContentPlanningPayload(normalizedPlan);
    const sitemapToolingPayload = buildSitemapToolingPayload(normalizedPlan);

    const payloads: {
        contentPlanning?: Record<string, unknown>;
        sitemapTooling?: Record<string, unknown>;
    } = {
        ...(payload.destination === 'content-planning' || payload.destination === 'both'
            ? { contentPlanning: contentPlanningPayload }
            : {}),
        ...(payload.destination === 'sitemap-tooling' || payload.destination === 'both'
            ? { sitemapTooling: sitemapToolingPayload }
            : {}),
    };

    if (payload.saveToProcedure) {
        const existingRuntimeValues =
            procedure.treatment?.runtime_field_values &&
            typeof procedure.treatment.runtime_field_values === 'object' &&
            !Array.isArray(procedure.treatment.runtime_field_values)
                ? procedure.treatment.runtime_field_values
                : {};

        const nextRuntimeValues: Record<string, unknown> = {
            ...existingRuntimeValues,
            internal_linking_phase7: normalizedPlan,
            internal_linking_phase7_exports: {
                ...payloads,
                destination: payload.destination,
                savedAt: new Date().toISOString(),
            },
        };

        await db
            .insert(procedureTreatments)
            .values({
                procedureId,
                locale: exportLocale,
                runtimeFieldValues: nextRuntimeValues,
                updatedAt: new Date(),
            })
            .onConflictDoUpdate({
                target: [procedureTreatments.procedureId, procedureTreatments.locale],
                set: {
                    runtimeFieldValues: nextRuntimeValues,
                    updatedAt: new Date(),
                },
            });
    }

    return NextResponse.json({
        success: true,
        data: {
            procedureId,
            destination: payload.destination,
            saved: payload.saveToProcedure,
            savedAt: new Date().toISOString(),
            locale: exportLocale,
            plan: normalizedPlan,
            payloads,
        },
    });
}

export const POST = withErrorHandling(POSTHandler, {
    route: '/api/procedures/[slugOrId]/internal-linking/export',
});

export const GET = methodNotAllowed('GET');
export const PUT = methodNotAllowed('PUT');
export const DELETE = methodNotAllowed('DELETE');
