import { groupDuplicateProcedures, type UnifiedProcedureRow } from '../lib/pricing/unifiedProcedureGrouping';

// ── Serialisable message protocol ──────────────────────────────────────────────
// Types mirror PriceCategory / PricingDoctor from @/services/api but are
// defined inline so the worker does not pull in any DOM/React imports.

export interface WorkerPriceItem {
    id: number;
    name: string;
    slug: string | null;
    subcategory: string | null;
    subcategoryCanonical?: string | null;
    shortDescription: string | null;
    description: string | null;
    additionalFields: Record<string, string> | null;
    additionalCosts: unknown;
    durationMinutes: number | null;
    exactPrice: number | null;
    priceRangeMin: number | null;
    priceRangeMax: number | null;
    displayPrice: string;
    currency: string;
    availablePrices?: unknown[];
    displayOrder?: number | null;
}

export interface WorkerPricingDoctor {
    id: number;
    name: string;
    title?: string | null;
    specialization?: string | null;
}

export interface WorkerPriceCategory {
    category: string;
    categoryCanonical?: string | null;
    items: WorkerPriceItem[];
}

export interface WorkerCategory {
    category: string;
    categoryCanonical: string | null | undefined;
    procedures: UnifiedProcedureRow[];
}

/** One entry sent to the worker for INDEX_BUILD: the procedure id plus all raw text candidates. */
export interface IndexBuildEntry {
    id: number;
    textCandidates: (string | null | undefined)[];
}

export type PriceWorkerRequest =
    | {
          type: 'BUILD_UNIFIED';
          id: string;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          prices: any[];
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          doctors: any[];
      }
    | {
          type: 'SEARCH';
          id: string;
          indexEntries: Array<[number, string]>;
          tokens: string[];
      }
    | {
          /** Off-thread normalization of all procedure search text; returns Array<[id, normalizedText]>. */
          type: 'INDEX_BUILD';
          id: string;
          entries: IndexBuildEntry[];
      };

export type PriceWorkerResponse =
    | { type: 'UNIFIED_READY'; id: string; categories: WorkerCategory[] }
    | { type: 'UNIFIED_CHUNK'; id: string; chunk: WorkerCategory[]; processed: number; total: number }
    | { type: 'SEARCH_RESULT'; id: string; matchingIds: number[] }
    | { type: 'INDEX_READY'; id: string; index: Array<[number, string]> }
    | { type: 'INDEX_CHUNK'; id: string; chunk: Array<[number, string]>; processed: number; total: number };

// ── Search utilities (inlined — no @/ alias needed in worker context) ──────────

function normalizeSearchText(value: string | null | undefined): string {
    if (!value) return '';
    return value
        .toLocaleLowerCase('pl-PL')
        .normalize('NFKD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function buildSearchTokens(query: string): string[] {
    const n = normalizeSearchText(query);
    return n.length > 0 ? n.split(' ') : [];
}

function matchesNormalizedSearchText(tokens: string[], haystack: string): boolean {
    if (tokens.length === 0) return true;
    if (haystack.length === 0) return false;
    return tokens.every((t) => haystack.includes(t));
}

// ── Message handler ────────────────────────────────────────────────────────────

self.onmessage = (e: MessageEvent<PriceWorkerRequest>) => {
    const msg = e.data;

    if (msg.type === 'BUILD_UNIFIED') {
        const { id, prices, doctors } = msg;
        const sourceCategories = prices ?? [];
        const categories: WorkerCategory[] = [];
        const chunkSize = 2;

        for (let i = 0; i < sourceCategories.length; i += chunkSize) {
            const chunk = sourceCategories
                .slice(i, i + chunkSize)
                .map(
                    (cat: { category: string; categoryCanonical?: string | null; items: unknown[] }) => ({
                category: cat.category,
                categoryCanonical: cat.categoryCanonical ?? null,
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                procedures: groupDuplicateProcedures(cat.items as any[], doctors as any[]),
                    })
                );
            categories.push(...chunk);
            self.postMessage({
                type: 'UNIFIED_CHUNK',
                id,
                chunk,
                processed: Math.min(i + chunkSize, sourceCategories.length),
                total: sourceCategories.length,
            } satisfies PriceWorkerResponse);
        }

        self.postMessage({ type: 'UNIFIED_READY', id, categories } satisfies PriceWorkerResponse);
        return;
    }

    if (msg.type === 'SEARCH') {
        const { id, indexEntries, tokens } = msg;

        const matchingIds = indexEntries
            .filter(([, text]) => matchesNormalizedSearchText(tokens, text))
            .map(([procedureId]) => procedureId);

        self.postMessage({ type: 'SEARCH_RESULT', id, matchingIds } satisfies PriceWorkerResponse);
        return;
    }

    if (msg.type === 'INDEX_BUILD') {
        const { id, entries } = msg;
        const index: Array<[number, string]> = [];
        const chunk: Array<[number, string]> = [];
        const chunkSize = 120;

        for (let i = 0; i < entries.length; i += 1) {
            const { id: procId, textCandidates } = entries[i];
            const normalized = textCandidates
                .map((c) => normalizeSearchText(c))
                .filter((t) => t.length > 0)
                .join(' ');
            const tuple: [number, string] = [procId, normalized];
            index.push(tuple);
            chunk.push(tuple);
            if (chunk.length >= chunkSize) {
                self.postMessage({
                    type: 'INDEX_CHUNK',
                    id,
                    chunk: [...chunk],
                    processed: i + 1,
                    total: entries.length,
                } satisfies PriceWorkerResponse);
                chunk.length = 0;
            }
        }

        if (chunk.length > 0) {
            self.postMessage({
                type: 'INDEX_CHUNK',
                id,
                chunk: [...chunk],
                processed: entries.length,
                total: entries.length,
            } satisfies PriceWorkerResponse);
        }

        self.postMessage({ type: 'INDEX_READY', id, index } satisfies PriceWorkerResponse);
        return;
    }
};

export { buildSearchTokens };
