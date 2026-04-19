'use client';

/**
 * SortControl
 * ---------------------------------------------------------------
 * Compact sort selector applied consistently to both the Card View
 * and the List View.
 *
 * Exposes three axes:
 *   • Popularity (heuristic, see `priceListViewModel.ts`)
 *   • Price ascending (lowest first — "start cheap" discovery)
 *   • Price descending (highest first — "premium first" discovery)
 *
 * Implementation uses a native `<select>` for mobile + assistive
 * technology parity, wrapped in a styled pill so it matches the
 * surrounding glassmorphic header.
 */

import { memo } from 'react';
import { ArrowDownWideNarrow } from 'lucide-react';
import {
    PRICE_LIST_SORT_MODES,
    SORT_MODE_METADATA,
    type PriceListSortMode,
} from './priceListViewModel';
import { color, radius, typography } from './tokens';

export interface SortControlProps {
    value: PriceListSortMode;
    onChange: (next: PriceListSortMode) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    className?: string;
    /** Render label text next to the control (hidden on small screens by default). */
    hideLabelBelowSm?: boolean;
    ariaLabelKey?: string;
    ariaLabelDefault?: string;
    labelKey?: string;
    labelDefault?: string;
}

function SortControlImpl({
    value,
    onChange,
    t,
    className,
    hideLabelBelowSm = true,
    ariaLabelKey = 'pricing.sortAria',
    ariaLabelDefault = 'Sortuj listę cen',
    labelKey = 'pricing.sortLabel',
    labelDefault = 'Sortuj',
}: SortControlProps) {
    const ariaLabel = t(ariaLabelKey, ariaLabelDefault);
    const label = t(labelKey, labelDefault);

    return (
        <label
            className={`group/sort relative inline-flex min-w-0 items-center gap-2 rounded-full px-3 py-1.5 transition-[box-shadow,background] duration-200 focus-within:ring-2 focus-within:ring-[rgba(119,82,98,0.3)] hover:bg-[rgba(174,145,157,0.08)] ${className ?? ''}`}
            style={{
                background:
                    'linear-gradient(145deg,rgba(255,253,250,0.82) 0%,rgba(245,237,228,0.62) 100%)',
                border: `1px solid ${color.borderPlumStrong}`,
                borderRadius: radius.full,
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.62)',
            }}
            data-testid="price-list-sort-control"
        >
            <ArrowDownWideNarrow
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: color.plumDeep }}
                aria-hidden
            />
            <span
                className={`text-[10px] font-bold uppercase tracking-[0.16em] ${hideLabelBelowSm ? 'hidden sm:inline' : ''}`}
                style={{
                    color: color.textLabel,
                    fontFamily: typography.fontFamily.display,
                }}
            >
                {label}
            </span>
            <select
                aria-label={ariaLabel}
                value={value}
                onChange={(event) => onChange(event.target.value as PriceListSortMode)}
                className="min-w-0 cursor-pointer appearance-none bg-transparent pr-1 text-[11.5px] font-bold uppercase tracking-[0.12em] focus:outline-none"
                style={{
                    color: color.plumDeep,
                    fontFamily: typography.fontFamily.display,
                }}
            >
                {PRICE_LIST_SORT_MODES.map((mode) => {
                    const meta = SORT_MODE_METADATA.find((entry) => entry.mode === mode);
                    if (!meta) return null;
                    return (
                        <option key={mode} value={mode}>
                            {t(meta.labelKey, meta.defaultLabel)}
                        </option>
                    );
                })}
            </select>
        </label>
    );
}

export const SortControl = memo(SortControlImpl);
SortControl.displayName = 'SortControl';

export default SortControl;
