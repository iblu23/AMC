import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdmin } from '@/app/api/patient-content/auth';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { seoCombinationEngine } from '@/server/services/seoCombinationEngine';
import { db } from '@/db/drizzle';
import { contentLocations, contentTranslations } from '@/db/schema';
import { z } from 'zod';
import { buildSeoTranslationResult, SUPPORTED_LANGS } from '@/server/services/seoTranslationService';
import { sql } from 'drizzle-orm';

const generateConfigSchema = z.object({
    baseDimension: z.enum(['location', 'procedure', 'doctor']),
    selectedEntities: z.array(z.number()).min(1),
    addProcedures: z.boolean(),
    addLocations: z.boolean(),
    addDoctors: z.boolean(),
    batchSize: z.number().min(1).max(100).default(20),
});

interface GenerationReport {
    generatedAt: string;
    config: z.infer<typeof generateConfigSchema>;
    totalCombinations: number;
    combinationsGenerated: number;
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

async function POSTHandler(request: NextRequest) {
    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
    const auth = await requireAdmin(request);

    if (!auth.allowed) {
        return auth.response;
    }

    const startTime = Date.now();

    try {
        const body = await request.json();
        const config = generateConfigSchema.parse(body);

        log.info('Starting SEO combination generation', {
            requestId,
            route: '/api/seo-combinations/generate',
            adminId: auth.user.id,
            config,
        });

        // Generate combinations
        const combinations = await seoCombinationEngine.generateCombinations(config);
        
        if (combinations.length === 0) {
            return NextResponse.json({
                success: false,
                error: 'No valid combinations found with the selected criteria',
            }, {
                status: 400,
                headers: {
                    'x-request-id': requestId,
                    'Cache-Control': 'no-store',
                },
            });
        }

        const report: GenerationReport = {
            generatedAt: new Date().toISOString(),
            config,
            totalCombinations: combinations.length,
            combinationsGenerated: 0,
            combinationsSkipped: 0,
            errors: [],
            performance: {
                durationMs: 0,
                combinationsPerSecond: 0,
            },
        };

        // Process combinations in batches
        const BATCH_SIZE = config.batchSize;
        for (let i = 0; i < combinations.length; i += BATCH_SIZE) {
            const batch = combinations.slice(i, i + BATCH_SIZE);
            
            for (const combination of batch) {
                try {
                    await generateSeoPage(combination, auth.user.id);
                    report.combinationsGenerated++;
                } catch (error) {
                    report.combinationsSkipped++;
                    report.errors.push({
                        combination: `${combination.procedure?.name || ''} ${combination.location?.name || ''} ${combination.doctor?.name || ''}`.trim(),
                        error: error instanceof Error ? error.message : 'Unknown error',
                    });
                    
                    log.warn('Failed to generate SEO page for combination', {
                        requestId,
                        combination,
                        error: error instanceof Error ? error.message : 'Unknown error',
                    });
                }
            }
        }

        const endTime = Date.now();
        report.performance.durationMs = endTime - startTime;
        report.performance.combinationsPerSecond = Math.round(
            (report.combinationsGenerated / report.performance.durationMs) * 1000
        );

        // Revalidate sitemap and other caches
        revalidatePath('/sitemap.xml');

        log.info('SEO combination generation completed', {
            requestId,
            route: '/api/seo-combinations/generate',
            adminId: auth.user.id,
            totalCombinations: report.totalCombinations,
            combinationsGenerated: report.combinationsGenerated,
            combinationsSkipped: report.combinationsSkipped,
            errorsCount: report.errors.length,
            durationMs: report.performance.durationMs,
        });

        return NextResponse.json({
            success: true,
            data: report,
            message: `Generated ${report.combinationsGenerated} SEO pages${report.errors.length > 0 ? ` with ${report.errors.length} errors` : ''}`,
        }, {
            headers: {
                'x-request-id': requestId,
                'Cache-Control': 'no-store',
            },
        });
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

        return NextResponse.json({
            success: false,
            error: errorMessage,
        }, {
            status: statusCode,
            headers: {
                'x-request-id': requestId,
                'Cache-Control': 'no-store',
            },
        });
    }
}

async function generateSeoPage(combination: any, adminId: number): Promise<void> {
    const { location, procedure, doctor, titleTemplate, descriptionTemplate, canonicalUrl } = combination;
    
    // Determine entity type and ID (must match contentTypeEnum in schema)
    let entityType: 'procedure' | 'staff';
    let entityId: number;
    
    if (procedure) {
        entityType = 'procedure';
        entityId = procedure.id;
    } else if (doctor) {
        entityType = 'staff';
        entityId = doctor.id;
    } else {
        throw new Error('Invalid combination: must have either procedure or doctor');
    }

    // Insert content location
    const [insertedLocation] = await db
        .insert(contentLocations)
        .values({
            entityType,
            entityId,
            locationId: location?.id || 1, // Default to location 1 if no location provided
            titleVariant: titleTemplate,
            descriptionVariant: descriptionTemplate,
            contentVariant: generateContentVariant(entityType, combination),
            aiContentStatus: 'approved' as const,
        })
        .onConflictDoNothing()
        .returning({ id: contentLocations.id });

    if (!insertedLocation) {
        // Page already exists, skip
        return;
    }

    // Generate translations for all supported languages
    const sourceBundle = {
        title: titleTemplate,
        description: descriptionTemplate,
        content: generateContentVariant(entityType, combination),
    };

    const entityContext = `SEO Page: ${titleTemplate}; Entity: ${entityType} ${entityId}; Clinic: Art Medical Center, Szczecin, Poland`;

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
                        sourceValue: descriptionTemplate,
                        translationProvider: 'huggingface',
                        translationEngine: process.env.HF_SEO_MODEL ?? 'Qwen/Qwen2.5-72B-Instruct',
                        validationStatus: 'pending' as const,
                    },
                    {
                        entityType: 'content_locations',
                        entityId: insertedLocation.id,
                        lang,
                        locale: lang,
                        fieldName: 'contentVariant',
                        value: translation.content,
                        autoTranslated: 1,
                        humanVerified: 0,
                        sourceLang: 'pl',
                        sourceLocale: 'pl',
                        sourceValue: generateContentVariant(entityType, combination),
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
            // Continue with other languages even if one fails
        }
    }
}

function generateContentVariant(entityType: string, combination: any): string {
    const parts: string[] = [];
    
    if (combination.procedure) {
        parts.push(`Procedure: ${combination.procedure.name}`);
    }
    
    if (combination.doctor) {
        parts.push(`Doctor: ${combination.doctor.name}`);
    }
    
    if (combination.location) {
        parts.push(`Location: ${combination.location.name}`);
    }
    
    parts.push(`Generated SEO page for ${entityType}`);
    
    return parts.join('. ');
}

export const POST = withErrorHandling(POSTHandler, { route: '/api/seo-combinations/generate' });
