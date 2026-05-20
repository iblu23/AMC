import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { seoCombinationEngine } from '@/server/services/seoCombinationEngine';
import {
    combinationConfigSchema,
    type ParsedCombinationConfig,
} from '@/server/services/seoCombinationConfigSchema';
import { buildCanonicalUrl } from '@/server/services/localSeoGenerationService';
import { db } from '@/db/drizzle';
import { contentLocations, contentTranslations, locations, procedures } from '@/db/schema';
import { z } from 'zod';
import { buildSeoTranslationResult, SUPPORTED_LANGS } from '@/server/services/seoTranslationService';
import { and, eq, sql } from 'drizzle-orm';
import { formatDatabaseErrorForAdmin } from '@/lib/dbSchemaCompatibility';
import type { SeoCombination } from '@/types/seoCombinations';

interface GenerationReport {
    generatedAt: string;
    config: ParsedCombinationConfig;
    totalCombinations: number;
    combinationsGenerated: number;
    combinationsAlreadyExisted: number;
    combinationsSkipped: number;
    errors: Array<{
        combination: string;
        error: string;
    }>;
    performance: {
        durationMs: number;
        combinationsPerSecond: number;
    };
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type GenerateOutcome = 'created' | 'already_exists';

function combinationLabel(combination: SeoCombination): string {
    return `${combination.procedure?.name || ''} ${combination.location?.name || ''} ${combination.doctor?.name || ''}`.trim();
}

function revalidateLocalSeoCaches(procedureSlug: string, locationSlug: string): void {
    revalidateTag('local-seo-sitemap', { expire: 0 });
    revalidateTag('sitemap', { expire: 0 });
    revalidateTag('local-seo', { expire: 0 });
    revalidateTag('procedures', { expire: 0 });
    revalidateTag('locations', { expire: 0 });
    revalidateTag(`procedure-${procedureSlug}`, { expire: 0 });
    revalidateTag(`location-${locationSlug}`, { expire: 0 });
    revalidateTag(`procedure-location-${procedureSlug}-${locationSlug}`, { expire: 0 });
}

async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    const startTime = Date.now();
    const cachesToRevalidate = new Set<string>();

    try {
        const body = await request.json();
        const config = combinationConfigSchema.parse(body);
        const batchSize = config.batchSize ?? 20;

        log.info('Starting SEO combination generation', {
            requestId,
            route: '/api/seo-combinations/generate',
            adminId: auth.user.id,
            config,
        });

        const combinations = await seoCombinationEngine.generateCombinations(config);

        if (combinations.length === 0) {
            return NextResponse.json(
                {
                    success: false,
                    error: 'No valid combinations found with the selected criteria',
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

        const report: GenerationReport = {
            generatedAt: new Date().toISOString(),
            config,
            totalCombinations: combinations.length,
            combinationsGenerated: 0,
            combinationsAlreadyExisted: 0,
            combinationsSkipped: 0,
            errors: [],
            performance: {
                durationMs: 0,
                combinationsPerSecond: 0,
            },
        };

        const BATCH_SIZE = batchSize;
        for (let i = 0; i < combinations.length; i += BATCH_SIZE) {
            const batch = combinations.slice(i, i + BATCH_SIZE);

            for (const combination of batch) {
                try {
                    const outcome = await generateSeoPage(combination, auth.user.id);
                    if (outcome === 'created') {
                        report.combinationsGenerated++;
                        if (combination.procedure && combination.location) {
                            cachesToRevalidate.add(
                                `${combination.procedure.slug}::${combination.location.slug}`
                            );
                        }
                    } else {
                        report.combinationsAlreadyExisted++;
                    }
                } catch (error) {
                    report.combinationsSkipped++;
                    report.errors.push({
                        combination: combinationLabel(combination),
                        error: formatDatabaseErrorForAdmin(error),
                    });

                    log.warn('Failed to generate SEO page for combination', {
                        requestId,
                        combination,
                        error: error instanceof Error ? error.message : 'Unknown error',
                    });
                }
            }
        }

        for (const key of cachesToRevalidate) {
            const [procedureSlug, locationSlug] = key.split('::');
            if (procedureSlug && locationSlug) {
                revalidateLocalSeoCaches(procedureSlug, locationSlug);
            }
        }
        revalidatePath('/sitemap.xml');
        revalidatePath('/local-seo-sitemap.xml');

        const endTime = Date.now();
        report.performance.durationMs = endTime - startTime;
        report.performance.combinationsPerSecond = Math.round(
            (report.combinationsGenerated / Math.max(report.performance.durationMs, 1)) * 1000
        );

        log.info('SEO combination generation completed', {
            requestId,
            route: '/api/seo-combinations/generate',
            adminId: auth.user.id,
            totalCombinations: report.totalCombinations,
            combinationsGenerated: report.combinationsGenerated,
            combinationsAlreadyExisted: report.combinationsAlreadyExisted,
            combinationsSkipped: report.combinationsSkipped,
            errorsCount: report.errors.length,
            durationMs: report.performance.durationMs,
        });

        return NextResponse.json(
            {
                success: true,
                data: report,
                message: `Generated ${report.combinationsGenerated} SEO pages${
                    report.combinationsAlreadyExisted > 0
                        ? ` (${report.combinationsAlreadyExisted} already existed)`
                        : ''
                }${report.errors.length > 0 ? ` with ${report.errors.length} errors` : ''}`,
            },
            {
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    } catch (error) {
        log.error('SEO combination generation failed', {
            requestId,
            route: '/api/seo-combinations/generate',
            error: error instanceof Error ? error.message : 'Unknown error',
            stack: error instanceof Error ? error.stack : undefined,
        });

        let errorMessage = 'Failed to generate SEO pages';
        let statusCode = 500;

        if (error instanceof z.ZodError) {
            errorMessage = 'Invalid request configuration';
            statusCode = 400;
        }

        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
            },
            {
                status: statusCode,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            }
        );
    }
}

async function generateSeoPage(combination: SeoCombination, adminId: number): Promise<GenerateOutcome> {
    const { location, procedure, doctor, titleTemplate, descriptionTemplate } = combination;

    if (!procedure) {
        throw new Error(
            'Local SEO intersection pages require a procedure. Enable "Add procedures" or choose procedure as the base dimension.'
        );
    }

    if (!location) {
        throw new Error('Local SEO intersection pages require a location.');
    }

    const canonicalUrl = buildCanonicalUrl('procedure', procedure.slug, location.slug);
    const descriptionVariant = doctor
        ? `${descriptionTemplate} Konsultacja z ${doctor.name} w Art Medical Center Szczecin.`
        : descriptionTemplate;

    const [procedureRow] = await db
        .select({ id: procedures.id })
        .from(procedures)
        .where(eq(procedures.id, procedure.id))
        .limit(1);
    const [locationRow] = await db
        .select({ id: locations.id })
        .from(locations)
        .where(eq(locations.id, location.id))
        .limit(1);

    if (!procedureRow) {
        throw new Error(`Procedure ${procedure.id} (${procedure.slug}) was not found`);
    }
    if (!locationRow) {
        throw new Error(`Location ${location.id} (${location.slug}) was not found`);
    }

    const [existingRow] = await db
        .select({ id: contentLocations.id, isDeleted: contentLocations.isDeleted })
        .from(contentLocations)
        .where(
            and(
                eq(contentLocations.entityType, 'procedure'),
                eq(contentLocations.entityId, procedure.id),
                eq(contentLocations.locationId, location.id)
            )
        )
        .limit(1);

    const wasActiveExisting = existingRow != null && existingRow.isDeleted === 0;

    const [upsertedLocation] = await db
        .insert(contentLocations)
        .values({
            entityType: 'procedure',
            entityId: procedure.id,
            locationId: location.id,
            titleVariant: titleTemplate,
            descriptionVariant,
            aiContentStatus: 'approved' as const,
            canonicalUrl,
            isCanonical: 0,
            isPublished: 1,
            publishedAt: new Date(),
            publishedBy: adminId,
            isDeleted: 0,
        })
        .onConflictDoUpdate({
            target: [
                contentLocations.entityType,
                contentLocations.entityId,
                contentLocations.locationId,
            ],
            set: {
                titleVariant: titleTemplate,
                descriptionVariant,
                aiContentStatus: 'approved',
                canonicalUrl,
                isCanonical: 0,
                isPublished: 1,
                publishedAt: new Date(),
                publishedBy: adminId,
                isDeleted: 0,
                deletedAt: null,
                deletedBy: null,
                updatedAt: new Date(),
            },
        })
        .returning({ id: contentLocations.id });

    if (!upsertedLocation) {
        throw new Error('Failed to create or update content location row');
    }

    if (wasActiveExisting) {
        return 'already_exists';
    }

    const insertedLocation = upsertedLocation;

    const sourceBundle = {
        title: titleTemplate,
        description: descriptionVariant,
        content: descriptionVariant,
    };

    const entityContext = `SEO Page: ${titleTemplate}; Procedure ${procedure.id}; Location ${location.name}; Clinic: Art Medical Center, Szczecin, Poland`;

    for (const lang of SUPPORTED_LANGS) {
        try {
            const translationResult = await buildSeoTranslationResult(sourceBundle, entityContext, null);

            const translation = translationResult.translations[lang];
            if (!translation) {
                throw new Error(`No translation found for language: ${lang}`);
            }

            await db
                .insert(contentTranslations)
                .values([
                    {
                        entityType: 'content_locations',
                        entityId: insertedLocation.id,
                        lang,
                        locale: lang,
                        fieldName: 'titleVariant',
                        value: translation.title,
                        autoTranslated: 1,
                        humanVerified: 0,
                        sourceLang: 'pl',
                        sourceLocale: 'pl',
                        sourceValue: titleTemplate,
                        translationProvider: 'huggingface',
                        translationEngine: process.env.HF_SEO_MODEL ?? 'Qwen/Qwen2.5-72B-Instruct',
                        validationStatus: 'pending' as const,
                    },
                    {
                        entityType: 'content_locations',
                        entityId: insertedLocation.id,
                        lang,
                        locale: lang,
                        fieldName: 'descriptionVariant',
                        value: translation.description,
                        autoTranslated: 1,
                        humanVerified: 0,
                        sourceLang: 'pl',
                        sourceLocale: 'pl',
                        sourceValue: descriptionVariant,
                        translationProvider: 'huggingface',
                        translationEngine: process.env.HF_SEO_MODEL ?? 'Qwen/Qwen2.5-72B-Instruct',
                        validationStatus: 'pending' as const,
                    },
                ])
                .onConflictDoUpdate({
                    target: [
                        contentTranslations.entityType,
                        contentTranslations.entityId,
                        contentTranslations.lang,
                        contentTranslations.fieldName,
                    ],
                    set: {
                        value: sql`excluded.value`,
                        sourceLang: sql`excluded.source_lang`,
                        sourceValue: sql`excluded.source_value`,
                        autoTranslated: 1,
                        translationEngine: sql`excluded.translation_engine`,
                        validationStatus: 'pending' as const,
                        updatedAt: sql`NOW()`,
                    },
                });
        } catch (translationError) {
            log.warn('Failed to generate translation for SEO page', {
                combination,
                lang,
                error: translationError instanceof Error ? translationError.message : 'Unknown error',
            });
        }
    }

    return 'created';
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/seo-combinations/generate' });
