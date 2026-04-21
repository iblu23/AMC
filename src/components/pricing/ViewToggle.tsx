'use client';

/**
 * ViewToggle
 * ---------------------------------------------------------------
 * Segmented control switching the price list between the existing
 * Card View (visual discovery) and the new List View (analytical,
 * price-comparison density).
 *
 * Accessibility: rendered as a `radiogroup` so screen readers announce
 * the mutually-exclusive choice. Each segment is a `role="radio"`
 * button with `aria-checked` + proper focus handling.
 */

import { memo } from 'react';
import { motion } from 'framer-motion';
import { GridViewIcon, RowsViewIcon } from './PriceListIcons';
import { color, glass, radius, typography } from './tokens';
import type { PriceListView } from './priceListViewModel';

export interface ViewToggleOption {
    value: PriceListView;
    labelKey: string;
    defaultLabel: string;
    icon: 'card' | 'list';
}

export interface ViewToggleProps {
    value: PriceListView;
    onChange: (next: PriceListView) => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    className?: string;
    options?: readonly ViewToggleOption[];
    ariaLabelKey?: string;
    ariaLabelDefault?: string;
}

const DEFAULT_OPTIONS: readonly ViewToggleOption[] = [
    {
        value: 'card',
        labelKey: 'pricing.viewToggleCard',
        defaultLabel: 'Karty',
        icon: 'card',
    },
    {
        value: 'list',
        labelKey: 'pricing.viewToggleList',
        defaultLabel: 'Lista',
        icon: 'list',
    },
] as const;

function Icon({ kind }: { kind: ViewToggleOption['icon'] }) {
    return kind === 'card' ? (
        <GridViewIcon className="h-3.5 w-3.5" aria-hidden />
    ) : (
        <RowsViewIcon className="h-3.5 w-3.5" aria-hidden />
    );
}

function ViewToggleImpl({
    value,
    onChange,
    t,
    className,
    options = DEFAULT_OPTIONS,
    ariaLabelKey = 'pricing.viewToggleAria',
    ariaLabelDefault = 'Przełącz widok listy cen',
}: ViewToggleProps) {
    return (
        <div
            role="radiogroup"
            aria-label={t(ariaLabelKey, ariaLabelDefault)}
            className={`inline-flex items-center gap-0.5 rounded-full p-0.5 ${className ?? ''}`}
            style={{
                background:
                    'linear-gradient(145deg,rgba(255,253,250,0.65) 0%,rgba(245,237,228,0.50) 100%)',
                backdropFilter: glass.blur,
                WebkitBackdropFilter: glass.blur,
                border: '1px solid rgba(174,145,157,0.20)',
                borderRadius: radius.full,
                boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.55), 0 2px 8px -4px rgba(63,33,46,0.06)',
            }}
            data-testid="price-list-view-toggle"
        >
            {options.map((option) => {
                const selected = option.value === value;
                const label = t(option.labelKey, option.defaultLabel);
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        data-testid={`price-list-view-toggle-${option.value}`}
                        onClick={() => onChange(option.value)}
                        className="group/vt relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.14em] transition-all duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
                        style={{
                            color: selected ? '#FFFDFA' : color.plumDeep,
                            fontFamily: typography.fontFamily.display,
                        }}
                    >
                        {selected && (
                            <motion.span
                                layoutId="amc-view-toggle-indicator"
                                className="absolute inset-0 rounded-full"
                                style={{
                                    background: 'linear-gradient(135deg,#775262 0%,#5B3B4A 100%)',
                                    boxShadow:
                                        '0 6px 16px -6px rgba(63,33,46,0.30), inset 0 1px 0 rgba(255,255,255,0.15), 0 1px 2px rgba(63,33,46,0.12)',
                                }}
                                transition={{
                                    type: 'spring',
                                    stiffness: 360,
                                    damping: 32,
                                }}
                                aria-hidden
                            />
                        )}
                        <span className="relative flex items-center gap-1.5">
                            <Icon kind={option.icon} />
                            <span>{label}</span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

export const ViewToggle = memo(ViewToggleImpl);
ViewToggle.displayName = 'ViewToggle';

export default ViewToggle;
