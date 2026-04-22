type JsonObject = Record<string, unknown>;

import {
    validateSchemaMarkupForEntity,
    coerceSchemaMarkupForEntity,
    detectEntityType,
    type SchemaValidationResult,
} from '@/features/seo/validation/schemaMarkupVocabulary';
import type { MedicalSchemaEntityType } from '@/features/seo/types/schemaVocabulary';

export type { MedicalSchemaEntityType, SchemaValidationResult };

function isObject(value: unknown): value is JsonObject {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJsonLdSchemaMarkup(input: unknown): JsonObject | JsonObject[] | null {
    if (!input) return null;

    const parsed = (() => {
        if (typeof input !== 'string') return input;
        const trimmed = input.trim();
        if (!trimmed) return null;
        try {
            return JSON.parse(trimmed);
        } catch {
            return null;
        }
    })();

    if (!parsed) return null;

    if (Array.isArray(parsed)) {
        const validObjects = parsed.filter(isObject);
        return validObjects.length > 0 ? validObjects : null;
    }

    return isObject(parsed) ? parsed : null;
}

// ─── Typed parse + validate ───────────────────────────────────────────────────

/**
 * Parse a raw `schema_markup` value (string or object) and validate it against
 * the Zod schema for the given AMC entity type.
 *
 * Call this at service-layer boundaries before persisting or rendering
 * `schema_markup` fields.
 *
 * @param input      - Raw DB value (string JSON or object)
 * @param entityType - Which entity the markup belongs to
 *
 * @example
 * const result = parseAndValidateSchemaMarkup(row.schemaMarkup, 'procedure');
 * if (!result.success) throw new Error('Invalid procedure schema markup');
 */
export function parseAndValidateSchemaMarkup<E extends MedicalSchemaEntityType>(
    input: unknown,
    entityType: E
): SchemaValidationResult<ReturnType<typeof coerceSchemaMarkupForEntity<E>>> {
    const parsed = parseJsonLdSchemaMarkup(input);
    if (!parsed) {
        return {
            success: false,
            errors: [{ path: '', message: 'schema_markup is null, empty, or invalid JSON' }],
            rawIssues: [],
        };
    }
    // Handle @graph arrays: validate the first matching node
    const target = Array.isArray(parsed) ? parsed[0] : parsed;
    return validateSchemaMarkupForEntity(entityType, target) as SchemaValidationResult<
        ReturnType<typeof coerceSchemaMarkupForEntity<E>>
    >;
}

/**
 * Auto-detect the entity type from `@type` and validate in one call.
 * Useful when you don't know at compile time which entity you're dealing with.
 * Returns null when the @type is unknown.
 */
export function autoValidateSchemaMarkup(input: unknown): SchemaValidationResult<unknown> | null {
    const parsed = parseJsonLdSchemaMarkup(input);
    if (!parsed) return null;
    const target = Array.isArray(parsed) ? parsed[0] : parsed;
    const entityType = detectEntityType(target);
    if (!entityType) return null;
    return validateSchemaMarkupForEntity(entityType, target);
}

// Re-export vocabulary helpers for callers that import from this module
export { validateSchemaMarkupForEntity, coerceSchemaMarkupForEntity, detectEntityType };
