import { query } from '@/db/drizzle';
import { log } from '@/lib/logger';

let contentTranslationColumnsCache: Set<string> | null = null;
let hasLoggedOptionalColumnsWarning = false;

const CONFLICT_COLUMNS = new Set(['entity_type', 'entity_id', 'field_name', 'lang']);
const REQUIRED_COLUMNS = ['entity_type', 'entity_id', 'field_name', 'lang', 'value'] as const;
const OPTIONAL_COLUMNS = [
    'locale',
    'auto_translated',
    'human_verified',
    'source_lang',
    'source_locale',
    'source_value',
    'translation_provider',
    'translation_engine',
    'translation_confidence',
    'linguistic_score',
    'cultural_score',
    'validation_status',
    'validation_issues',
    'slug',
    'slug_encoded',
    'is_rtl',
    'verification_notes',
    'verified_at',
    'verified_by',
] as const;

type OptionalTranslationColumns = {
    locale?: string | null;
    auto_translated?: number;
    human_verified?: number;
    source_lang?: string | null;
    source_locale?: string | null;
    source_value?: string | null;
    translation_provider?: string | null;
    translation_engine?: string | null;
    translation_confidence?: number | null;
    linguistic_score?: number | null;
    cultural_score?: number | null;
    validation_status?: string | null;
    validation_issues?: string | null;
    slug?: string | null;
    slug_encoded?: string | null;
    is_rtl?: number;
    verification_notes?: string | null;
    verified_at?: string | Date | null;
    verified_by?: number | null;
};

export interface UpsertContentTranslationInput extends OptionalTranslationColumns {
    entity_type: string;
    entity_id: number;
    field_name: string;
    lang: string;
    value: string;
}

export async function getContentTranslationColumns(forceRefresh = false): Promise<Set<string>> {
    if (contentTranslationColumnsCache && !forceRefresh) {
        return contentTranslationColumnsCache;
    }

    const { rows } = await query<{ column_name: string }>(
        `SELECT column_name
         FROM information_schema.columns
         WHERE table_schema = 'public' AND table_name = 'content_translations'`
    );

    contentTranslationColumnsCache = new Set(rows.map((row) => row.column_name));
    return contentTranslationColumnsCache;
}

function buildUpsertQuery(input: UpsertContentTranslationInput, availableColumns: Set<string>) {
    const missingRequired = REQUIRED_COLUMNS.filter((column) => !availableColumns.has(column));
    if (missingRequired.length > 0) {
        throw new Error(
            `content_translations missing required columns: ${missingRequired.join(', ')}`
        );
    }

    if (!hasLoggedOptionalColumnsWarning) {
        const missingOptional = OPTIONAL_COLUMNS.filter((column) => !availableColumns.has(column));
        if (missingOptional.length > 0) {
            hasLoggedOptionalColumnsWarning = true;
            log.warn('content_translations optional columns missing; using compatibility upsert', {
                route: '/api/translations',
                table: 'content_translations',
                missingColumns: missingOptional,
            });
        }
    }

    const insertColumns: string[] = [];
    const placeholders: string[] = [];
    const params: Array<string | number | null | Date> = [];

    const addColumn = (column: string, value: string | number | null | Date | undefined) => {
        if (!availableColumns.has(column) || typeof value === 'undefined') {
            return;
        }

        insertColumns.push(column);
        params.push(value);
        placeholders.push(`$${params.length}`);
    };

    addColumn('entity_type', input.entity_type);
    addColumn('entity_id', input.entity_id);
    addColumn('field_name', input.field_name);
    addColumn('lang', input.lang);
    addColumn('value', input.value);

    addColumn('locale', input.locale);
    addColumn('auto_translated', input.auto_translated);
    addColumn('human_verified', input.human_verified);
    addColumn('source_lang', input.source_lang);
    addColumn('source_locale', input.source_locale);
    addColumn('source_value', input.source_value);
    addColumn('translation_provider', input.translation_provider);
    addColumn('translation_engine', input.translation_engine);
    addColumn('translation_confidence', input.translation_confidence);
    addColumn('linguistic_score', input.linguistic_score);
    addColumn('cultural_score', input.cultural_score);
    addColumn('validation_status', input.validation_status);
    addColumn('validation_issues', input.validation_issues);
    addColumn('slug', input.slug);
    addColumn('slug_encoded', input.slug_encoded);
    addColumn('is_rtl', input.is_rtl);
    addColumn('verification_notes', input.verification_notes);
    addColumn('verified_at', input.verified_at ?? undefined);
    addColumn('verified_by', input.verified_by);

    const updateAssignments = insertColumns
        .filter((column) => !CONFLICT_COLUMNS.has(column))
        .map((column) => `${column} = EXCLUDED.${column}`);

    if (availableColumns.has('updated_at')) {
        updateAssignments.push('updated_at = CURRENT_TIMESTAMP');
    }

    const updateClause =
        updateAssignments.length > 0
            ? `DO UPDATE SET ${updateAssignments.join(', ')}`
            : 'DO NOTHING';

    const sql = `INSERT INTO content_translations (${insertColumns.join(', ')})
                 VALUES (${placeholders.join(', ')})
                 ON CONFLICT (entity_type, entity_id, field_name, lang)
                 ${updateClause}`;

    return { sql, params };
}

export async function upsertContentTranslation(input: UpsertContentTranslationInput) {
    const availableColumns = await getContentTranslationColumns();
    const { sql, params } = buildUpsertQuery(input, availableColumns);
    await query(sql, params);
}
