'use client';

/**
 * ResultsCounter
 * ---------------------------------------------------------------
 * Inline, `aria-live` pill that reports the number of procedures
 * currently visible after filtering. Renders two styled variants:
 *
 *   • Populated state — "12 zabiegów" with the numeral rendered
 *     in a high-contrast, mono, tabular-nums treatment so the
 *     digits scan against other numeric UI (prices, counts).
 *
 *   • Empty state — "Brak wyników" subdued pill with an inline
 *     micro-hint when `showEmptyHint` is enabled.
 *
 * The component is intentionally display-only: filter-clearing
 * lives in `FilterSummary`. This keeps the counter portable so it
 * can be used outside the filter bar (e.g. next to a sort control).
 */

import { memo } from 'react';
import { motion } from 'framer-motion';
import { SearchX } from 'lucide-react';
import { color, typography } from './tokens';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface ResultsCounterProps {
    count: number;
    /**
     * Whether the filtered view is currently in an "empty" state —
     * typically `count === 0 && hasActiveFilters`. When true, a
     * distinct empty-state pill is rendered.
     */
    empty?: boolean;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    /** Show the "Try adjusting filters" micro-hint in empty state. */
    showEmptyHint?: boolean;
    /** Override the populated-state label key. */
    labelKey?: string;
    /** Override the populated-state label default. */
    labelDefault?: string;
    /** Override the empty-state copy. */
    emptyLabelKey?: string;
    emptyLabelDefault?: string;
    className?: string;
}

/* ── Component ────────────────────────────────────────────────────── */

function ResultsCounterImpl({
    count,
    empty = false,
    t,
    showEmptyHint = true,
    labelKey = 'pricing.resultsCounter.label',
    labelDefault = '{count} zabiegów',
    emptyLabelKey = 'pricing.resultsCounter.empty',
    emptyLabelDefault = 'Brak wyników',
    className,
}: ResultsCounterProps) {
    const isEmpty = empty || count <= 0;

    return (
        <motion.span
            layout
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 ${className ?? ''}`}
            style={
                isEmpty
                    ? {
                          background:
                              'linear-gradient(145deg,rgba(250,248,245,0.92) 0%,rgba(240,232,223,0.82) 100%)',
                          borderColor: 'rgba(174,145,157,0.30)',
                          color: color.textBody,
                      }
                    : {
                          background:
                              'linear-gradient(135deg,rgba(119,82,98,0.14) 0%,rgba(174,145,157,0.18) 100%)',
                          borderColor: 'rgba(119,82,98,0.26)',
                          color: color.plumDarker,
                      }
            }
            data-testid="results-counter"
            data-empty={isEmpty}
        >
            {isEmpty ? (
                <>
                    <SearchX
                        className="h-3.5 w-3.5 shrink-0"
                        style={{ color: color.plumSoft }}
                        aria-hidden
                    />
                    <span
                        className="truncate text-[11px] font-bold uppercase tracking-[0.14em]"
                        style={{
                            color: color.plumDarker,
                            fontFamily: typography.fontFamily.display,
                        }}
                    >
                        {t(emptyLabelKey, emptyLabelDefault)}
                    </span>
                    {showEmptyHint && (
                        <span
                            className="hidden truncate text-[10.5px] sm:inline"
                            style={{
                                color: color.textMuted,
                                fontFamily: typography.fontFamily.display,
                            }}
                        >
                            {t('pricing.resultsCounter.emptyHint', '— dostosuj filtry')}
                        </span>
                    )}
                </>
            ) : (
                <>
                    <motion.span
                        key={count}
                        initial={{ opacity: 0, y: -3 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className="inline-flex items-baseline gap-1"
                    >
                        <span
                            className="leading-none"
                            style={{
                                fontSize: '13px',
                                fontWeight: 900,
                                color: color.plumDarker,
                                fontFamily: typography.fontFamily.mono,
                                fontVariantNumeric: 'tabular-nums',
                                letterSpacing: '-0.01em',
                            }}
                        >
                            {count}
                        </span>
                        <span
                            className="text-[10.5px] font-bold uppercase tracking-[0.16em]"
                            style={{
                                color: color.textLabel,
                                fontFamily: typography.fontFamily.display,
                            }}
                        >
                            {t(labelKey, {
                                defaultValue: labelDefault,
                                count,
                            })}
                        </span>
                    </motion.span>
                </>
            )}
        </motion.span>
    );
}

export const ResultsCounter = memo(ResultsCounterImpl);
ResultsCounter.displayName = 'ResultsCounter';

export default ResultsCounter;

/* ── Full empty-state (for the results region) ───────────────────── */

export interface ResultsEmptyStateProps {
    t: ResultsCounterProps['t'];
    onClearFilters?: () => void;
    titleKey?: string;
    titleDefault?: string;
    bodyKey?: string;
    bodyDefault?: string;
    ctaKey?: string;
    ctaDefault?: string;
    className?: string;
}

export function ResultsEmptyState({
    t,
    onClearFilters,
    titleKey = 'pricing.resultsEmpty.title',
    titleDefault = 'Brak wyników dla wybranych filtrów',
    bodyKey = 'pricing.resultsEmpty.body',
    bodyDefault = 'Spróbuj zmienić wybranego lekarza lub uprościć zapytanie wyszukiwarki.',
    ctaKey = 'pricing.filterSummary.clearAll',
    ctaDefault = 'Wyczyść wszystkie',
    className,
}: ResultsEmptyStateProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className={`rounded-2xl px-6 py-10 text-center amc-glass ${className ?? ''}`}
            style={{
                background:
                    'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                border: '1px solid rgba(174,145,157,0.25)',
                boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                fontFamily: typography.fontFamily.display,
            }}
            data-testid="results-empty-state"
        >
            <SearchX
                className="mx-auto mb-3 h-8 w-8"
                style={{ color: color.plumSoft }}
                aria-hidden
            />
            <p
                className="text-[1.02rem] font-semibold"
                style={{ color: color.textHeading, letterSpacing: '-0.01em' }}
            >
                {t(titleKey, titleDefault)}
            </p>
            <p
                className="mx-auto mt-2 max-w-md text-[13px] leading-relaxed"
                style={{ color: color.textBody }}
            >
                {t(bodyKey, bodyDefault)}
            </p>
            {onClearFilters && (
                <button
                    type="button"
                    onClick={onClearFilters}
                    className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
                    style={{
                        background: 'linear-gradient(145deg,#3F212E 0%,#5B3B4A 100%)',
                        color: '#FFFDFA',
                        border: '1px solid rgba(63,33,46,0.35)',
                        boxShadow:
                            '0 4px 12px -4px rgba(63,33,46,0.30), inset 0 1px 0 rgba(255,255,255,0.12)',
                    }}
                >
                    {t(ctaKey, ctaDefault)}
                </button>
            )}
        </motion.div>
    );
}
