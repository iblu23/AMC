import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { seoCombinationEngine } from '@/server/services/seoCombinationEngine';
import { z } from 'zod';

const entitiesQuerySchema = z.object({
    type: z.enum(['location', 'procedure', 'doctor']),
    baseDimension: z.enum(['location', 'procedure', 'doctor']).optional(),
    selectedBaseIds: z
        .string()
        .optional()
        .transform((val) => {
            if (!val) return [];
            return val
                .split(',')
                .map(Number)
                .filter((n) => !isNaN(n));
        }),
});

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function GETHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    const { searchParams } = new URL(request.url);

    const parsedQuery = entitiesQuerySchema.safeParse({
        type: searchParams.get('type'),
        baseDimension: searchParams.get('baseDimension') || undefined,
        selectedBaseIds: searchParams.get('selectedBaseIds') || undefined,
    });

    if (!parsedQuery.success) {
        log.warn('Invalid SEO combination entities query', {
            requestId,
            route: '/api/seo-combinations/entities',
            issues: parsedQuery.error.flatten(),
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Invalid query parameters',
                details: parsedQuery.error.flatten(),
            },
            {
                status: 400,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    }

    try {
        const query = parsedQuery.data;

        let entities;
        try {
            if (query.baseDimension && query.selectedBaseIds.length > 0) {
                log.info('Getting filtered options', {
                    type: query.type,
                    baseDimension: query.baseDimension,
                    selectedBaseIdsCount: query.selectedBaseIds.length,
                });
                entities = await seoCombinationEngine.getFilteredOptions(
                    query.type,
                    query.baseDimension,
                    query.selectedBaseIds
                );
            } else {
                log.info('Getting all entity options', { type: query.type });
                entities = await seoCombinationEngine.getEntityOptions(query.type);
            }
            log.info('Successfully fetched entities', {
                type: query.type,
                count: entities.length,
            });
        } catch (engineError) {
            log.error('SEO combination engine error', {
                requestId,
                type: query.type,
                baseDimension: query.baseDimension,
                error: engineError instanceof Error ? engineError.message : 'Unknown engine error',
                stack: engineError instanceof Error ? engineError.stack : undefined,
            });
            throw engineError;
        }

        log.info('SEO combination entities fetched', {
            requestId,
            route: '/api/seo-combinations/entities',
            adminId: auth.user.id,
            type: query.type,
            baseDimension: query.baseDimension,
            selectedBaseIdsCount: query.selectedBaseIds.length,
            entitiesCount: entities.length,
        });

        return NextResponse.json(
            {
                success: true,
                data: entities,
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        const errorStack = error instanceof Error ? error.stack : undefined;

        log.error('Failed to fetch SEO combination entities', {
            requestId,
            route: '/api/seo-combinations/entities',
            error: errorMessage,
            stack: errorStack,
            query: {
                type: searchParams.get('type'),
                baseDimension: searchParams.get('baseDimension'),
                selectedBaseIds: searchParams.get('selectedBaseIds'),
            },
        });

        return NextResponse.json(
            {
                success: false,
                error: 'Failed to fetch entities',
                details: errorMessage,
            },
            {
                status: 500,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    }
}

export const GET = withErrorHandling(GETHandler, { route: '/api/seo-combinations/entities' });
