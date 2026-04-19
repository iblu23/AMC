'use client';

/**
 * FilterSummary
 * ---------------------------------------------------------------
 * Visually distinct bar that sits **above the results list** and
 * exposes every active filter as a removable chip plus a bulk
 * "Clear all" action.
 *
 * Contract:
 *   • Each chip shows "Category: Value" (e.g. "Lekarz: dr Śliwiński")
 *     with an inline `✕` remove button.
 *   • "Clear all" appears when at least one chip is present; a
 *     single-chip state still shows it because the brief calls
 *     for a "single action reset" affordance.
 *   • When no chips are active, the component collapses to `null`
 *     so the UI doesn't reserve dead space.
 *
 * Presentation is framework-agnostic: the chips are motion-animated
 * via `AnimatePresence` so add/remove feels responsive without
 * jarring layout shifts.
 */

import { memo, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Image from 'next/image';
import { User, X } from 'lucide-react';
import { color, radius, shadow, typography } from './tokens';
import type { PriceListFilterChip } from './priceListFilters';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface FilterSummaryProps {
    chips: PriceListFilterChip[];
    onClearAll: () => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    /** Optional trailing-slot renderer (e.g. the results counter). */
    trailing?: ReactNode;
    /** Optional leading-slot renderer. */
    leading?: ReactNode;
    /** Tight mode removes outer padding — used when embedding inside another pill row. */
    compact?: boolean;
    className?: string;
    /** When true, omits the bulk clear button (e.g. clear is shown elsewhere). */
    hideClearAll?: boolean;
}

/* ── Chip sub-component ───────────────────────────────────────────── */

function FilterChipPill({ chip }: { chip: PriceListFilterChip }) {
    const doctor = chip.doctor;
    const doctorChip = chip.id.startsWith('doctor-');

    return (
        <motion.span
            layout
            initial={{ opacity: 0, y: -4, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={`inline-flex max-w-full gap-2 pl-1 pr-1 py-1 ${
                doctorChip ? 'items-start rounded-2xl' : 'items-center rounded-full'
            }`}
            style={{
                background:
                    'linear-gradient(135deg,rgba(119,82,98,0.18) 0%,rgba(174,145,157,0.22) 100%)',
                border: '1px solid rgba(119,82,98,0.32)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55)',
            }}
            data-testid="filter-summary-chip"
            data-chip-id={chip.id}
        >
            {doctor && (
                <span
                    className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full ${
                        doctorChip ? 'mt-0.5 h-8 w-8' : 'h-6 w-6'
                    }`}
                    style={{
                        background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                        boxShadow: shadow.avatar,
                    }}
                    aria-hidden
                >
                    {doctor.image_url ? (
                        <Image
                            src={doctor.image_url}
                            alt=""
                            width={doctorChip ? 32 : 24}
                            height={doctorChip ? 32 : 24}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <User
                            className={doctorChip ? 'h-4 w-4' : 'h-3 w-3'}
                            style={{ color: color.plumDeep }}
                        />
                    )}
                </span>
            )}

            {doctorChip ? (
                <span className="flex min-w-0 flex-col gap-0.5 leading-tight">
                    <span
                        style={{
                            fontSize: '0.625rem',
                            fontWeight: 700,
                            letterSpacing: '0.18em',
                            textTransform: 'uppercase',
                            color: color.textLabel,
                            fontFamily: typography.fontFamily.display,
                        }}
                    >
                        {chip.category}
                    </span>
                    <span
                        className="truncate"
                        style={{
                            ...typography.doctorName,
                            fontFamily: typography.fontFamily.display,
                            color: color.plumDarker,
                        }}
                        title={chip.value}
                    >
                        {chip.value}
                    </span>
                    {chip.detail ? (
                        <span
                            className="truncate"
                            style={{
                                ...typography.doctorSpec,
                                fontFamily: typography.fontFamily.display,
                                color: color.plumLight,
                            }}
                            title={chip.detail}
                        >
                            {chip.detail}
                        </span>
                    ) : null}
                </span>
            ) : (
                <span className="flex min-w-0 items-baseline gap-1.5">
                    <span
                        className="shrink-0 whitespace-nowrap"
                        style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            letterSpacing: '0.16em',
                            textTransform: 'uppercase',
                            color: color.textLabel,
                            fontFamily: typography.fontFamily.display,
                        }}
                    >
                        {chip.category}:
                    </span>
                    <span
                        className="truncate"
                        style={{
                            fontSize: '12px',
                            fontWeight: 600,
                            color: color.plumDarker,
                            fontFamily: typography.fontFamily.display,
                        }}
                        title={chip.value}
                    >
                        {chip.value}
                    </span>
                </span>
            )}

            <button
                type="button"
                onClick={chip.onRemove}
                aria-label={chip.removeAriaLabel}
                className={`ml-1 inline-flex shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)] hover:bg-[rgba(119,82,98,0.18)] ${
                    doctorChip ? 'mt-1 h-7 w-7' : 'h-6 w-6'
                }`}
                style={{
                    color: color.plumDeep,
                    borderRadius: radius.full,
                }}
                data-testid="filter-summary-chip-remove"
            >
                <X className="h-3.5 w-3.5" aria-hidden />
            </button>
        </motion.span>
    );
}

/* ── Clear-all button ─────────────────────────────────────────────── */

function ClearAllButton({
    onClearAll,
    t,
}: {
    onClearAll: () => void;
    t: FilterSummaryProps['t'];
}) {
    return (
        <button
            type="button"
            onClick={onClearAll}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
            style={{
                background: 'linear-gradient(145deg,#3F212E 0%,#5B3B4A 100%)',
                color: '#FFFDFA',
                border: '1px solid rgba(63,33,46,0.35)',
                boxShadow:
                    '0 4px 12px -4px rgba(63,33,46,0.30), inset 0 1px 0 rgba(255,255,255,0.12)',
                fontFamily: typography.fontFamily.display,
            }}
            data-testid="filter-summary-clear-all"
        >
            <X className="h-3 w-3" aria-hidden />
            <span>{t('pricing.filterSummary.clearAll', 'Wyczyść wszystkie')}</span>
        </button>
    );
}

/* ── Main component ───────────────────────────────────────────────── */

function FilterSummaryImpl({
    chips,
    onClearAll,
    t,
    trailing,
    leading,
    compact = false,
    className,
    hideClearAll = false,
}: FilterSummaryProps) {
    const hasChips = chips.length > 0;
    const showTrailingSlot = trailing != null || !hideClearAll;

    return (
        <AnimatePresence initial={false}>
            {hasChips && (
                <motion.section
                    key="filter-summary"
                    initial={{ opacity: 0, y: -8, height: 0 }}
                    animate={{ opacity: 1, y: 0, height: 'auto' }}
                    exit={{ opacity: 0, y: -8, height: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative overflow-hidden ${className ?? ''}`}
                    aria-label={t('pricing.filterSummary.aria', 'Aktywne filtry')}
                    data-testid="filter-summary"
                >
                    <div
                        className={`relative flex flex-wrap items-center gap-2 ${compact ? 'w-full p-0' : 'rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3'}`}
                        style={
                            compact
                                ? undefined
                                : {
                                      background:
                                          'linear-gradient(145deg,rgba(255,253,250,0.96) 0%,rgba(245,237,228,0.82) 100%)',
                                      border: '1px solid rgba(174,145,157,0.28)',
                                      boxShadow:
                                          'inset 0 1px 0 rgba(255,255,255,0.72), 0 4px 16px -10px rgba(63,33,46,0.14)',
                                  }
                        }
                    >
                        {leading}

                        <span
                            className="mr-1 shrink-0 text-[10px] font-bold uppercase tracking-[0.18em]"
                            style={{
                                color: color.textLabel,
                                fontFamily: typography.fontFamily.display,
                            }}
                        >
                            {t('pricing.filterSummary.label', 'Aktywne filtry')}
                        </span>

                        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <AnimatePresence initial={false}>
                                {chips.map((chip) => (
                                    <FilterChipPill key={chip.id} chip={chip} />
                                ))}
                            </AnimatePresence>
                        </div>

                        {showTrailingSlot && (
                            <div className="ml-auto flex shrink-0 items-center gap-2">
                                {trailing}
                                {!hideClearAll && <ClearAllButton onClearAll={onClearAll} t={t} />}
                            </div>
                        )}
                    </div>
                </motion.section>
            )}
        </AnimatePresence>
    );
}

export const FilterSummary = memo(FilterSummaryImpl);
FilterSummary.displayName = 'FilterSummary';

export default FilterSummary;
