'use client';

import type { CSSProperties } from 'react';

type AdditionalFields = Record<string, string> | null | undefined;

const PRICE_INCLUDES_KEYS = new Set([
    'price includes',
    'priceincludes',
    'cena obejmuje',
    'im preis enthalten',
    'preis beinhaltet',
]);
const ADDITIONAL_COST_NOTE_KEYS = new Set([
    'additional cost note',
    'additionalcostnote',
    'additional costs',
    'zusatzkosten',
    'zusaetzliche kosten',
    'zusätzliche kosten',
    'do ceny zabiegu nalezy doliczyc',
    'do ceny zabiegu należy doliczyć',
]);

function normalizeFieldKey(rawKey: string): string {
    return rawKey.trim().toLocaleLowerCase('pl-PL').replace(/\s+/g, ' ').replace(/[-_]/g, ' ');
}

function readMappedField(
    additionalFields: AdditionalFields,
    matcher: (normalizedKey: string) => boolean
): string | null {
    if (!additionalFields) return null;

    for (const [key, value] of Object.entries(additionalFields)) {
        const normalizedKey = normalizeFieldKey(key);
        if (!matcher(normalizedKey)) continue;
        const trimmedValue = typeof value === 'string' ? value.trim() : '';
        if (trimmedValue.length > 0) return trimmedValue;
    }

    return null;
}

export function extractProcedureSupplementaryFields(additionalFields: AdditionalFields): {
    priceIncludes: string | null;
    additionalCostNote: string | null;
} {
    const priceIncludes = readMappedField(additionalFields, (normalizedKey) =>
        PRICE_INCLUDES_KEYS.has(normalizedKey)
    );
    const additionalCostNote = readMappedField(additionalFields, (normalizedKey) =>
        ADDITIONAL_COST_NOTE_KEYS.has(normalizedKey)
    );

    return { priceIncludes, additionalCostNote };
}

function PremiumInfoTile({
    label,
    value,
    style,
}: {
    label: string;
    value: string;
    style: CSSProperties;
}) {
    return (
        <article
            className="relative overflow-hidden rounded-[1.35rem] border px-3.5 py-3.5 sm:px-4 sm:py-4 lg:px-5"
            style={style}
        >
            <div
                className="pointer-events-none absolute inset-0 opacity-60"
                style={{
                    background:
                        'linear-gradient(120deg,rgba(255,255,255,0.22) 0%,rgba(255,255,255,0.05) 52%,rgba(119,82,98,0.04) 100%)',
                }}
                aria-hidden
            />
            <div className="relative z-10">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#775262] sm:text-[11px]">
                    {label}
                </p>
                <p className="mt-2 whitespace-pre-line text-[13px] leading-relaxed text-[#3F212E] sm:text-[14px]">
                    {value}
                </p>
            </div>
        </article>
    );
}

export function ProcedureAdditionalFields({
    additionalFields,
    priceIncludesLabel,
    additionalCostNoteLabel,
    sectionAriaLabel,
    transformValue,
}: {
    additionalFields: AdditionalFields;
    priceIncludesLabel: string;
    additionalCostNoteLabel: string;
    sectionAriaLabel: string;
    transformValue?: (value: string) => string;
}) {
    const { priceIncludes, additionalCostNote } =
        extractProcedureSupplementaryFields(additionalFields);
    if (!priceIncludes && !additionalCostNote) return null;
    const resolvedPriceIncludes = priceIncludes ? (transformValue?.(priceIncludes) ?? priceIncludes) : null;
    const resolvedAdditionalCostNote = additionalCostNote
        ? (transformValue?.(additionalCostNote) ?? additionalCostNote)
        : null;

    return (
        <section className="grid gap-2.5 sm:gap-3 lg:grid-cols-2" aria-label={sectionAriaLabel}>
            {resolvedPriceIncludes && (
                <PremiumInfoTile
                    label={priceIncludesLabel}
                    value={resolvedPriceIncludes}
                    style={{
                        background:
                            'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(246,240,236,0.64) 100%)',
                        borderColor: 'rgba(174,145,157,0.24)',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.58), 0 6px 18px -14px rgba(63,33,46,0.22)',
                        backdropFilter: 'blur(16px) saturate(140%)',
                        WebkitBackdropFilter: 'blur(16px) saturate(140%)',
                    }}
                />
            )}
            {resolvedAdditionalCostNote && (
                <PremiumInfoTile
                    label={additionalCostNoteLabel}
                    value={resolvedAdditionalCostNote}
                    style={{
                        background:
                            'linear-gradient(145deg,rgba(250,248,245,0.82) 0%,rgba(245,237,228,0.66) 100%)',
                        borderColor: 'rgba(119,82,98,0.22)',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.55), 0 6px 18px -14px rgba(63,33,46,0.24)',
                        backdropFilter: 'blur(16px) saturate(145%)',
                        WebkitBackdropFilter: 'blur(16px) saturate(145%)',
                    }}
                />
            )}
        </section>
    );
}

export default ProcedureAdditionalFields;
