import { eq, desc, and, sql } from 'drizzle-orm';
import { db } from '@/db/drizzle';
import {
    aiGenerationHistory,
    aiContentDiffs,
    aiHallucinationFlags,
    aiApprovals,
    aiPromptTemplates,
    staff,
    adminUsers,
} from '@/db/schema';
import { log } from '@/lib/logger';

type AiGenerationHistoryType = typeof aiGenerationHistory;
type AiPromptTemplatesType = typeof aiPromptTemplates;

type EntityTypeEnum = 'procedure' | 'staff' | 'news' | 'patient_content' | 'service';

interface GenerationRow {
    id: number;
    entityType: EntityTypeEnum;
    entityId: number;
    generationVersion: number;
    promptVersion: string;
    modelVersion: string;
    inputPrompt: string;
    inputContext: Record<string, unknown> | null;
    generatedContent: string;
    generatedFields: Record<string, unknown>;
    trustScore: number | null;
    hallucinationRiskLevel: string | null;
    hallucinationFlags: unknown | null;
    processingTimeMs: number | null;
    tokensUsed: number | null;
    temperature: string | null;
    approvalStatus: string;
    medicalReviewStatus: string | null;
    medicalReviewerId: number | null;
    medicalReviewedAt: Date | null;
    approvedBy: number | null;
    approvedAt: Date | null;
    approvalNotes: string | null;
    isActive: number;
    createdAt: Date;
}

interface PromptTemplateRow {
    id: number;
    templateName: string;
    templateVersion: string;
    entityType: EntityTypeEnum;
    systemPrompt: string;
    userPromptTemplate: string;
    modelName: string;
    temperature: string | null;
    maxTokens: number | null;
    validationRules: unknown | null;
    isActive: number;
    isDefault: number;
    description: string | null;
    createdBy: number | null;
    createdAt: Date;
    updatedAt: Date;
}

export interface FieldDiff {
    field: string;
    fromValue: string;
    toValue: string;
    changeType: 'added' | 'removed' | 'modified' | 'unchanged';
}

export interface HallucinationFlag {
    field: string;
    riskType: 'factual' | 'exaggeration' | 'unsupported' | 'contradiction' | 'missing_citation';
    description: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
}

export interface TrustScoreResult {
    score: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    flags: HallucinationFlag[];
    factors: { factor: string; weight: number; detected: boolean }[];
}

export async function getNextGenerationVersion(
    entityType: string,
    entityId: number
): Promise<number> {
    const result = await db
        .select({ maxVersion: sql`MAX(${aiGenerationHistory.generationVersion})` })
        .from(aiGenerationHistory)
        .where(
            and(
                eq(aiGenerationHistory.entityType, entityType as EntityTypeEnum),
                eq(aiGenerationHistory.entityId, entityId)
            )
        )
        .limit(1);

    return (Number(result[0]?.maxVersion) || 0) + 1;
}

export async function recordGeneration(params: {
    entityType: string;
    entityId: number;
    promptVersion: string;
    modelVersion: string;
    inputPrompt: string;
    inputContext?: Record<string, unknown>;
    generatedContent: string;
    generatedFields: Record<string, unknown>;
    processingTimeMs?: number;
    tokensUsed?: number;
    temperature?: number;
}): Promise<number> {
    const version = await getNextGenerationVersion(params.entityType, params.entityId);
    const trustResult = computeTrustScore(params.generatedFields);

    const [record] = await db
        .insert(aiGenerationHistory)
        .values({
            entityType: params.entityType as EntityTypeEnum,
            entityId: params.entityId,
            generationVersion: version,
            promptVersion: params.promptVersion,
            modelVersion: params.modelVersion,
            inputPrompt: params.inputPrompt,
            inputContext: params.inputContext ?? null,
            generatedContent: params.generatedContent,
            generatedFields: params.generatedFields,
            trustScore: trustResult.score,
            hallucinationRiskLevel: trustResult.riskLevel,
            hallucinationFlags: trustResult.flags,
            processingTimeMs: params.processingTimeMs ?? null,
            tokensUsed: params.tokensUsed ?? null,
            temperature: params.temperature ? String(params.temperature) : null,
            approvalStatus: 'pending',
        })
        .returning({ id: aiGenerationHistory.id });

    if (trustResult.riskLevel !== 'low') {
        await db.insert(aiHallucinationFlags).values({
            generationId: record.id,
            riskLevel: trustResult.riskLevel,
            riskScore: trustResult.score,
            flaggedFields: trustResult.flags,
            riskFactors: trustResult.factors,
        });
    }

    log.info('AI generation recorded', {
        entityType: params.entityType,
        entityId: params.entityId,
        version,
        trustScore: trustResult.score,
        riskLevel: trustResult.riskLevel,
    });

    return record.id;
}

export async function getGenerationHistory(
    entityType: string,
    entityId: number,
    options?: { limit?: number; includeInactive?: boolean }
): Promise<unknown[]> {
    const conditions = [
        eq(aiGenerationHistory.entityType, entityType as EntityTypeEnum),
        eq(aiGenerationHistory.entityId, entityId),
    ];

    if (!options?.includeInactive) {
        conditions.push(eq(aiGenerationHistory.isActive, 1));
    }

    return db
        .select()
        .from(aiGenerationHistory)
        .where(and(...conditions))
        .orderBy(desc(aiGenerationHistory.generationVersion))
        .limit(options?.limit ?? 50);
}

export async function getActiveGeneration(
    entityType: string,
    entityId: number
): Promise<unknown | null> {
    const result = await db
        .select()
        .from(aiGenerationHistory)
        .where(
            and(
                eq(aiGenerationHistory.entityType, entityType as EntityTypeEnum),
                eq(aiGenerationHistory.entityId, entityId),
                eq(aiGenerationHistory.isActive, 1)
            )
        )
        .orderBy(desc(aiGenerationHistory.generationVersion))
        .limit(1);

    return result[0] ?? null;
}

export async function rollbackToGeneration(
    targetGenerationId: number,
    userId: number
): Promise<boolean> {
    const target = await db
        .select()
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.id, targetGenerationId))
        .limit(1);

    if (!target[0]) return false;

    await db
        .update(aiGenerationHistory)
        .set({ isActive: 0 })
        .where(
            and(
                eq(aiGenerationHistory.entityType, target[0].entityType),
                eq(aiGenerationHistory.entityId, target[0].entityId),
                eq(aiGenerationHistory.isActive, 1)
            )
        );

    await db
        .update(aiGenerationHistory)
        .set({ isActive: 1 })
        .where(eq(aiGenerationHistory.id, targetGenerationId));

    await db.insert(aiContentDiffs).values({
        fromGenerationId: targetGenerationId,
        toGenerationId: targetGenerationId,
        fieldDiffs: [{ field: '_rollback', fromValue: '', toValue: 'rolled_back', changeType: 'added' }],
        overallChangeType: 'regeneration',
        changeSummary: `Rolled back to version ${target[0].generationVersion}`,
        fieldsChanged: 0,
        diffTrigger: 'rollback',
        triggeredBy: userId,
        triggerReason: 'Manual rollback by admin',
    });

    log.info('Generation rolled back', {
        generationId: targetGenerationId,
        entityType: target[0].entityType,
        entityId: target[0].entityId,
        userId,
    });

    return true;
}

export async function approveGeneration(
    generationId: number,
    userId: number,
    notes?: string
): Promise<boolean> {
    const [updated] = await db
        .update(aiGenerationHistory)
        .set({
            approvalStatus: 'approved',
            approvedBy: userId,
            approvedAt: new Date(),
            approvalNotes: notes ?? null,
        })
        .where(eq(aiGenerationHistory.id, generationId))
        .returning();

    if (!updated) return false;

    await db.insert(aiApprovals).values({
        generationId,
        stage: 'final',
        status: 'approved',
        approverId: userId,
        approverRole: 'admin',
        decision: 'approved',
        comments: notes ?? null,
        respondedAt: new Date(),
    });

    log.info('Generation approved', { generationId, userId });
    return true;
}

export async function rejectGeneration(
    generationId: number,
    userId: number,
    notes: string
): Promise<boolean> {
    const [updated] = await db
        .update(aiGenerationHistory)
        .set({
            approvalStatus: 'rejected',
            approvedBy: userId,
            approvedAt: new Date(),
            approvalNotes: notes,
        })
        .where(eq(aiGenerationHistory.id, generationId))
        .returning();

    if (!updated) return false;

    await db.insert(aiApprovals).values({
        generationId,
        stage: 'final',
        status: 'rejected',
        approverId: userId,
        approverRole: 'admin',
        decision: 'rejected',
        comments: notes,
        respondedAt: new Date(),
    });

    log.info('Generation rejected', { generationId, userId, notes });
    return true;
}

export async function requestMedicalReview(
    generationId: number,
    medicalReviewerId: number,
    credentials: string
): Promise<boolean> {
    const [updated] = await db
        .update(aiGenerationHistory)
        .set({
            medicalReviewerId,
            medicalReviewedAt: null,
        })
        .where(eq(aiGenerationHistory.id, generationId))
        .returning();

    if (!updated) return false;

    await db.insert(aiApprovals).values({
        generationId,
        stage: 'medical',
        status: 'pending',
        medicalReviewerId,
        medicalCredentials: credentials,
        requestedAt: new Date(),
    });

    log.info('Medical review requested', { generationId, medicalReviewerId });
    return true;
}

export async function completeMedicalReview(
    generationId: number,
    reviewerId: number,
    approved: boolean,
    notes?: string
): Promise<boolean> {
    const status = approved ? 'approved' : 'rejected';

    await db
        .update(aiGenerationHistory)
        .set({
            medicalReviewStatus: status,
            medicalReviewedAt: new Date(),
        })
        .where(eq(aiGenerationHistory.id, generationId));

    await db.insert(aiApprovals).values({
        generationId,
        stage: 'medical',
        status: approved ? 'approved' : 'rejected',
        approverId: reviewerId,
        approverRole: 'medical',
        decision: status,
        comments: notes ?? null,
        respondedAt: new Date(),
    });

    log.info('Medical review completed', { generationId, reviewerId, approved });
    return true;
}

export async function getPendingApprovals(options?: {
    status?: string;
    stage?: string;
    limit?: number;
}): Promise<unknown[]> {
    const conditions = [eq(aiGenerationHistory.isActive, 1)];

    if (options?.status) {
        conditions.push(eq(aiGenerationHistory.approvalStatus, options.status));
    }

    return db
        .select()
        .from(aiGenerationHistory)
        .where(and(...conditions))
        .orderBy(desc(aiGenerationHistory.createdAt))
        .limit(options?.limit ?? 20);
}

export async function getGovernanceStats(): Promise<{
    totalGenerations: number;
    pendingApproval: number;
    approved: number;
    rejected: number;
    highRiskCount: number;
    avgTrustScore: number;
    byEntityType: Record<string, number>;
}> {
    const [total] = await db
        .select({ count: sql`COUNT(*)` })
        .from(aiGenerationHistory);

    const [pending] = await db
        .select({ count: sql`COUNT(*)` })
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.approvalStatus, 'pending'));

    const [approved] = await db
        .select({ count: sql`COUNT(*)` })
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.approvalStatus, 'approved'));

    const [rejected] = await db
        .select({ count: sql`COUNT(*)` })
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.approvalStatus, 'rejected'));

    const [highRisk] = await db
        .select({ count: sql`COUNT(*)` })
        .from(aiGenerationHistory)
        .where(
            and(
                eq(aiGenerationHistory.isActive, 1),
                sql`${aiGenerationHistory.hallucinationRiskLevel} IN ('high', 'critical')`
            )
        );

    const [avgScore] = await db
        .select({ avg: sql`AVG(${aiGenerationHistory.trustScore})` })
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.isActive, 1));

    const byType = await db
        .select({
            entityType: aiGenerationHistory.entityType,
            count: sql`COUNT(*)`,
        })
        .from(aiGenerationHistory)
        .groupBy(aiGenerationHistory.entityType);

    return {
        totalGenerations: Number(total?.count ?? 0),
        pendingApproval: Number(pending?.count ?? 0),
        approved: Number(approved?.count ?? 0),
        rejected: Number(rejected?.count ?? 0),
        highRiskCount: Number(highRisk?.count ?? 0),
        avgTrustScore: Math.round(Number(avgScore?.avg ?? 0)),
        byEntityType: Object.fromEntries(
            byType.map((r) => [r.entityType, Number(r.count)])
        ),
    };
}

export async function getPromptTemplates(
    entityType?: string,
    activeOnly = true
): Promise<Record<string, unknown>[]> {
    const conditions: (ReturnType<typeof eq> | undefined)[] = [];

    if (activeOnly) {
        conditions.push(eq(aiPromptTemplates.isActive, 1));
    }

    if (entityType) {
        conditions.push(eq(aiPromptTemplates.entityType, entityType as EntityTypeEnum));
    }

    return db
        .select()
        .from(aiPromptTemplates)
        .where(and(...conditions))
        .orderBy(desc(aiPromptTemplates.isDefault), aiPromptTemplates.templateName);
}

export async function createPromptTemplate(data: {
    templateName: string;
    templateVersion: string;
    entityType: string;
    systemPrompt: string;
    userPromptTemplate: string;
    modelName: string;
    temperature?: number;
    maxTokens?: number;
    description?: string;
    createdBy: number;
}): Promise<number> {
    const [record] = await db.insert(aiPromptTemplates).values({
        templateName: data.templateName,
        templateVersion: data.templateVersion,
        entityType: data.entityType as EntityTypeEnum,
        systemPrompt: data.systemPrompt,
        userPromptTemplate: data.userPromptTemplate,
        modelName: data.modelName,
        temperature: data.temperature ? String(data.temperature) : null,
        maxTokens: data.maxTokens ?? 2048,
        description: data.description ?? null,
        createdBy: data.createdBy,
    }).returning({ id: aiPromptTemplates.id });

    return record.id;
}

function computeTrustScore(generatedFields: Record<string, unknown>): TrustScoreResult {
    const factors: { factor: string; weight: number; detected: boolean }[] = [
        { factor: 'has_medical_claims', weight: 20, detected: false },
        { factor: 'has_price_info', weight: 10, detected: false },
        { factor: 'has_citations', weight: 15, detected: false },
        { factor: 'content_length_ok', weight: 10, detected: false },
        { factor: 'no_absolute_outcomes', weight: 25, detected: false },
        { factor: 'has_contraindications', weight: 20, detected: false },
    ];

    const flags: HallucinationFlag[] = [];
    let score = 100;

    const contentStr = JSON.stringify(generatedFields).toLowerCase();

    if (/guarantee|100%|always|never fail|definitely|certain/.test(contentStr)) {
        flags.push({
            field: 'general',
            riskType: 'exaggeration',
            description: 'Contains absolute outcome claims',
            severity: 'high',
        });
        factors[4].detected = true;
        score -= 25;
    }

    if (/before and after|results?|success rate|patient satisfaction/i.test(contentStr)) {
        const hasDisclaimer = /may vary|varies|individual results|not guaranteed/i.test(contentStr);
        if (!hasDisclaimer) {
            flags.push({
                field: 'results',
                riskType: 'exaggeration',
                description: 'Results claims without disclaimer',
                severity: 'medium',
            });
            score -= 15;
        }
    }

    const priceFields = ['price', 'price_text', 'cost'];
    for (const field of priceFields) {
        if (generatedFields[field] && typeof generatedFields[field] === 'string') {
            const val = String(generatedFields[field]);
            if (/^\d+$/.test(val.replace(/[^\d]/g, ''))) {
                factors[1].detected = true;
            }
        }
    }

    const contraindicationFields = ['contraindications', 'adverse_events', 'requirements'];
    let hasContraindications = false;
    for (const field of contraindicationFields) {
        if (generatedFields[field] && typeof generatedFields[field] === 'string') {
            const val = String(generatedFields[field]);
            if (val.length > 10) {
                hasContraindications = true;
            }
        }
    }
    if (hasContraindications) {
        factors[5].detected = true;
    } else if (generatedFields.category === 'procedure') {
        flags.push({
            field: 'contraindications',
            riskType: 'missing_citation',
            description: 'No contraindications provided for medical procedure',
            severity: 'medium',
        });
        score -= 10;
    }

    const textFields = ['description', 'bio', 'content', 'detailed_description'];
    let totalLength = 0;
    for (const field of textFields) {
        if (generatedFields[field] && typeof generatedFields[field] === 'string') {
            totalLength += String(generatedFields[field]).length;
        }
    }
    if (totalLength > 50) {
        factors[3].detected = true;
    }

    if (generatedFields.citations || generatedFields.sources) {
        factors[2].detected = true;
    }

    const riskLevel: TrustScoreResult['riskLevel'] =
        score >= 80 ? 'low' : score >= 60 ? 'medium' : score >= 40 ? 'high' : 'critical';

    return { score: Math.max(0, score), riskLevel, flags, factors };
}

export function computeFieldDiffs(
    fromFields: Record<string, unknown>,
    toFields: Record<string, unknown>
): FieldDiff[] {
    const allKeys = new Set([...Object.keys(fromFields), ...Object.keys(toFields)]);
    const diffs: FieldDiff[] = [];

    for (const key of allKeys) {
        const fromVal = fromFields[key];
        const toVal = toFields[key];
        const fromStr = String(fromVal ?? '');
        const toStr = String(toVal ?? '');

        if (fromStr === toStr) {
            diffs.push({ field: key, fromValue: fromStr, toValue: toStr, changeType: 'unchanged' });
        } else if (!fromVal && toVal) {
            diffs.push({ field: key, fromValue: '', toValue: toStr, changeType: 'added' });
        } else if (fromVal && !toVal) {
            diffs.push({ field: key, fromValue: fromStr, toValue: '', changeType: 'removed' });
        } else {
            diffs.push({ field: key, fromValue: fromStr, toValue: toStr, changeType: 'modified' });
        }
    }

    return diffs;
}

export async function recordDiff(params: {
    fromGenerationId: number;
    toGenerationId: number;
    trigger: 'human_edit' | 'regeneration' | 'model_update' | 'rollback';
    triggeredBy: number;
    reason?: string;
}): Promise<number> {
    const fromGen = await db
        .select()
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.id, params.fromGenerationId))
        .limit(1);

    const toGen = await db
        .select()
        .from(aiGenerationHistory)
        .where(eq(aiGenerationHistory.id, params.toGenerationId))
        .limit(1);

    if (!fromGen[0] || !toGen[0]) {
        throw new Error('Generation not found');
    }

    const diffs = computeFieldDiffs(
        fromGen[0].generatedFields as Record<string, unknown>,
        toGen[0].generatedFields as Record<string, unknown>
    );

    const changedCount = diffs.filter((d) => d.changeType !== 'unchanged').length;
    const totalFields = diffs.length;
    const similarity = totalFields > 0 ? Math.round(((totalFields - changedCount) / totalFields) * 100) : 100;

    const overallType: 'minor' | 'moderate' | 'major' | 'regeneration' =
        changedCount <= 2 ? 'minor' : changedCount <= 5 ? 'moderate' : changedCount <= 10 ? 'major' : 'regeneration';

    const [record] = await db.insert(aiContentDiffs).values({
        fromGenerationId: params.fromGenerationId,
        toGenerationId: params.toGenerationId,
        fieldDiffs: diffs,
        overallChangeType: overallType,
        changeSummary: `${changedCount} fields changed (${overallType})`,
        similarityScore: String(similarity),
        fieldsChanged: changedCount,
        diffTrigger: params.trigger,
        triggeredBy: params.triggeredBy,
        triggerReason: params.reason ?? null,
    }).returning({ id: aiContentDiffs.id });

    return record.id;
}
