'use client';

/**
 * ScopeBadge
 * ---------------------------------------------------------------
 * Canonical "pricing tier" label rendered alongside the price
 * lockup. Three product-sanctioned variants:
 *
 *   • "Najczęściej wybierany" (popular)        → champagne / gold
 *   • "Pełny zakres"            (full-scope)   → deep plum
 *   • "Minimalny zakres"        (minimum-scope)→ soft neutral
 *
 * A fourth `custom` variant is exposed for future one-offs — it
 * inherits neutral styling and expects the caller to supply the
 * label + optional icon.
 *
 * The component is intentionally **purely presentational**: the
 * decision of *which* badge to show is made upstream by
 * `priceScopeHeuristics.ts` or by explicit product/editorial data.
 */

import { memo, type ReactNode } from 'react';
import { Sparkles, Layers, Gem, Minimize2 } from 'lucide-react';
import { color, typography } from './tokens';

/* ── Types ─────────────────────────────────────────────────────────── */

export type ScopeBadgeVariant = 'popular' | 'full-scope' | 'minimum-scope' | 'custom';
export type ScopeBadgeSize = 'sm' | 'md';

export interface ScopeBadgeProps {
    variant: ScopeBadgeVariant;
    /** Override the localised label (otherwise resolved via `t`). */
    label?: string;
    /** Override the icon. Pass `null` to hide the icon entirely. */
    icon?: ReactNode | null;
    size?: ScopeBadgeSize;
    className?: string;
    /** Translation helper — required unless `label` is provided. */
    t?: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    /** Optional aria description for screen readers. */
    ariaLabel?: string;
}

/* ── Variant registry ──────────────────────────────────────────────── */

interface ScopeBadgeTheme {
    labelKey: string;
    defaultLabel: string;
    background: string;
    border: string;
    text: string;
    dot: string;
    icon: ReactNode;
}

const THEMES: Record<Exclude<ScopeBadgeVariant, 'custom'>, ScopeBadgeTheme> = {
    popular: {
        labelKey: 'pricing.scopeBadge.popular',
        defaultLabel: 'Najczęściej wybierany',
        background:
            'linear-gradient(135deg,rgba(206,163,120,0.22) 0%,rgba(184,132,90,0.22) 100%)',
        border: '1px solid rgba(184,132,90,0.45)',
        text: '#7a4f2a',
        dot: 'linear-gradient(135deg,#CEA378 0%,#B8845A 100%)',
        icon: <Sparkles className="h-3 w-3" aria-hidden />,
    },
    'full-scope': {
        labelKey: 'pricing.scopeBadge.fullScope',
        defaultLabel: 'Pełny zakres',
        background:
            'linear-gradient(135deg,rgba(119,82,98,0.18) 0%,rgba(91,59,74,0.22) 100%)',
        border: '1px solid rgba(119,82,98,0.42)',
        text: '#3F212E',
        dot: 'linear-gradient(135deg,#775262 0%,#5B3B4A 100%)',
        icon: <Gem className="h-3 w-3" aria-hidden />,
    },
    'minimum-scope': {
        labelKey: 'pricing.scopeBadge.minimumScope',
        defaultLabel: 'Minimalny zakres',
        background:
            'linear-gradient(135deg,rgba(240,232,223,0.92) 0%,rgba(232,222,210,0.92) 100%)',
        border: '1px solid rgba(174,145,157,0.35)',
        text: '#5B3B4A',
        dot: 'rgba(174,145,157,0.7)',
        icon: <Minimize2 className="h-3 w-3" aria-hidden />,
    },
};

const CUSTOM_THEME_FALLBACK: ScopeBadgeTheme = {
    labelKey: '',
    defaultLabel: '',
    background: color.pillBg,
    border: `1px solid ${color.pillBorder}`,
    text: color.plumDeep,
    dot: color.plumSoft,
    icon: <Layers className="h-3 w-3" aria-hidden />,
};

/* ── Sizing ───────────────────────────────────────────────────────── */

const SIZE_STYLES: Record<ScopeBadgeSize, { padding: string; font: string; gap: string }> = {
    sm: {
        padding: 'px-2 py-0.5',
        font: 'text-[10px]',
        gap: 'gap-1',
    },
    md: {
        padding: 'px-2.5 py-1',
        font: 'text-[11px]',
        gap: 'gap-1.5',
    },
};

/* ── Component ────────────────────────────────────────────────────── */

function ScopeBadgeImpl({
    variant,
    label,
    icon,
    size = 'sm',
    className,
    t,
    ariaLabel,
}: ScopeBadgeProps) {
    const theme =
        variant === 'custom' ? CUSTOM_THEME_FALLBACK : THEMES[variant] ?? CUSTOM_THEME_FALLBACK;

    const resolvedLabel =
        label ??
        (theme.labelKey && t ? t(theme.labelKey, theme.defaultLabel) : theme.defaultLabel);

    const sizeStyle = SIZE_STYLES[size];
    const resolvedIcon = icon === undefined ? theme.icon : icon;

    return (
        <span
            className={`inline-flex items-center ${sizeStyle.gap} ${sizeStyle.padding} ${sizeStyle.font} rounded-full font-bold uppercase leading-tight tracking-[0.14em] ${className ?? ''}`}
            style={{
                background: theme.background,
                border: theme.border,
                color: theme.text,
                fontFamily: typography.fontFamily.display,
            }}
            role="note"
            aria-label={ariaLabel ?? resolvedLabel}
            data-variant={variant}
            data-testid={`scope-badge-${variant}`}
        >
            {resolvedIcon !== null && resolvedIcon !== undefined ? (
                resolvedIcon
            ) : (
                <span
                    className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: theme.dot }}
                    aria-hidden
                />
            )}
            <span className="whitespace-nowrap">{resolvedLabel}</span>
        </span>
    );
}

export const ScopeBadge = memo(ScopeBadgeImpl);
ScopeBadge.displayName = 'ScopeBadge';

export default ScopeBadge;
