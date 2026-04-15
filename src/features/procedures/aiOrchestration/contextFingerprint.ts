import type { ProcedureOrchestrationLocale } from './types';

export interface FingerprintInput {
    locale: ProcedureOrchestrationLocale;
    pageTopic: string;
    promptsFingerprint: string;
    metadata: {
        h1: string;
        slug: string;
        metaTitle: string;
        metaDescription: string;
    };
    /** Section ids and keys only — no body text (minimization). */
    sectionShape: Array<{ id: string; key: string }>;
}

/**
 * Deterministic fingerprint for correlating orchestration runs and audit entries.
 * Same logical inputs → same hash (stable ordering).
 */
export function computeProcedureContextFingerprint(input: FingerprintInput): string {
    const normalized = {
        locale: input.locale,
        pageTopic: input.pageTopic.trim().toLowerCase(),
        promptsFingerprint: input.promptsFingerprint.trim(),
        metadata: {
            h1: input.metadata.h1.trim().toLowerCase(),
            slug: input.metadata.slug.trim().toLowerCase(),
            metaTitle: input.metadata.metaTitle.trim().toLowerCase(),
            metaDescription: input.metadata.metaDescription.trim().toLowerCase(),
        },
        sectionShape: [...input.sectionShape].sort((a, b) => a.id.localeCompare(b.id)),
    };

    const json = JSON.stringify(normalized);
    return fnv1aHex(json);
}

export function fingerprintPrefix(hash: string, length = 16): string {
    return hash.slice(0, length);
}

/** FNV-1a 32-bit — deterministic, fast, good enough for editor correlation. */
function fnv1aHex(str: string): string {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
}

export function hashPromptsBundle(prompts: Record<string, string>): string {
    const keys = Object.keys(prompts).sort();
    const payload = keys.map((k) => `${k}:${prompts[k]?.trim() ?? ''}`).join('|');
    return fnv1aHex(payload);
}

/**
 * Topic-level fingerprint (ignores section bodies) — for staleness when the procedure title/SEO/prompts drift.
 */
export function computeProcedureTopicFingerprint(input: {
    locale: ProcedureOrchestrationLocale;
    pageTopic: string;
    promptsFingerprint: string;
    metadata: {
        h1: string;
        slug: string;
        metaTitle: string;
        metaDescription: string;
    };
}): string {
    const normalized = {
        locale: input.locale,
        pageTopic: input.pageTopic.trim().toLowerCase(),
        promptsFingerprint: input.promptsFingerprint.trim(),
        metadata: {
            h1: input.metadata.h1.trim().toLowerCase(),
            slug: input.metadata.slug.trim().toLowerCase(),
            metaTitle: input.metadata.metaTitle.trim().toLowerCase(),
            metaDescription: input.metadata.metaDescription.trim().toLowerCase(),
        },
    };
    return fnv1aHex(JSON.stringify(normalized));
}
