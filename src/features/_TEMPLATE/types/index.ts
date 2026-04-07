/**
 * @file src/features/_TEMPLATE/types/index.ts
 * @description Shared TypeScript types for this feature.
 *
 * Rules:
 *  - Only pure types / interfaces here — no runtime logic.
 *  - Domain types go here; API response shapes go in `types/api.ts`.
 *  - Zod schema inferences live in `validation/index.ts`.
 */

// ─── Domain model ─────────────────────────────────────────────────────────────

/** Replace with the feature's primary entity. */
export interface _TEMPLATEItem {
    id: string;
    /** @i18n — do NOT store raw user-facing strings in domain types; resolve
     *  locale-specific labels in the component layer via `useTranslations()`. */
    slug: string;
    createdAt: Date;
    updatedAt: Date;
}

// ─── API shapes (separate file if they grow large) ───────────────────────────

/** Shape returned by the feature's API route(s). */
export interface _TEMPLATEApiResponse {
    data: _TEMPLATEItem[];
    total: number;
    page: number;
    pageSize: number;
}
