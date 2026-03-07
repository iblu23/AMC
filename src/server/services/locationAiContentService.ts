import { query } from '@/db/drizzle';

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
    const existing = await query<QueueRow>(
        `SELECT id
         FROM ai_content_queue
         WHERE entity_type = $1
           AND entity_id = $2
           AND location_id = $3
           AND task_type = $4
           AND status IN ('pending', 'processing')
         LIMIT 1`,
        [context.entityType, context.entityId, context.locationId, context.taskType]
    );

    if (existing.rows.length > 0) {
        return;
    }

    await query(
        `INSERT INTO ai_content_queue (
            entity_type,
            entity_id,
            location_id,
            task_type,
            status,
            priority,
            prompt_template,
            custom_instructions,
            review_status
         ) VALUES ($1, $2, $3, $4, 'pending', $5, $6, $7, 'pending_review')`,
        [
            context.entityType,
            context.entityId,
            context.locationId,
            context.taskType,
            context.priority ?? 5,
            context.promptTemplate,
            context.customInstructions ?? null,
        ]
    );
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
