import { db } from '@/db/drizzle';
import { aiContentQueue } from '@/db/schema';
import { and, eq, sql } from 'drizzle-orm';

export type LocationAiEntityType = 'staff' | 'news';

interface QueueRow {
    id: number;
}

export interface AiGenerationContext {
    entityType: LocationAiEntityType;
    entityId: number;
    locationId: number;
    promptTemplate: string;
    customInstructions?: string;
    taskType: string;
    priority?: number;
}

export async function enqueueLocationAiGeneration(context: AiGenerationContext): Promise<void> {
    const existing: QueueRow[] = await db
        .select({ id: aiContentQueue.id })
        .from(aiContentQueue)
        .where(
            and(
                eq(aiContentQueue.entityType, context.entityType),
                eq(aiContentQueue.entityId, context.entityId),
                eq(aiContentQueue.locationId, context.locationId),
                eq(aiContentQueue.taskType, context.taskType),
                sql`${aiContentQueue.status} IN ('pending', 'processing')`
            )
        )
        .limit(1);

    if (existing.length > 0) {
        return;
    }

    await db.insert(aiContentQueue).values({
        entityType: context.entityType,
        entityId: context.entityId,
        locationId: context.locationId,
        taskType: context.taskType,
        status: 'pending',
        priority: context.priority ?? 5,
        promptTemplate: context.promptTemplate,
        customInstructions: context.customInstructions ?? null,
        reviewStatus: 'pending_review',
    });
}

export function generateStaffLocationFallback(input: {
    staffName: string;
    title?: string | null;
    specialization?: string | null;
    locationName: string;
    country: string;
}): string {
    const role = input.title || input.specialization || 'specjalista';
    return [
        `${input.staffName} przyjmuje pacjentów z ${input.locationName} (${input.country}) w Art Medical Center w Szczecinie.`,
        `Konsultacje prowadzone są przez doświadczonego ${role} z naciskiem na bezpieczeństwo i indywidualny plan leczenia.`,
        'Każdy plan zabiegowy opiera się na aktualnych standardach medycznych oraz transparentnym omówieniu ryzyka i rekonwalescencji.',
    ].join(' ');
}

export function generateNewsLocationFallback(input: {
    articleTitle: string;
    locationName: string;
    country: string;
}): string {
    return [
        `Ten materiał medyczny został przygotowany z myślą o pacjentach z ${input.locationName} (${input.country}).`,
        `Artykuł „${input.articleTitle}” omawia zagadnienia kliniczne w oparciu o praktykę zespołu Art Medical Center.`,
        'W celu kwalifikacji do leczenia niezbędna jest konsultacja lekarska i ocena indywidualnych wskazań.',
    ].join(' ');
}
