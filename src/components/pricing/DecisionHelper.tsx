'use client';

/**
 * DecisionHelper
 * ---------------------------------------------------------------
 * Low-friction "symptom → procedure" entry point. Renders a short
 * section titled *"Nie wiesz co wybrać?"* with a grid of simple
 * selectable cards — one click applies the procedure filter.
 *
 * Design rationale:
 *   • Cards, not a multi-step wizard. Conversion research shows
 *     deep funnels drop users; the brief codifies this.
 *   • Each card self-describes (label + 1-line hint + icon) so
 *     the user doesn't need to scan the full catalog to decide.
 *   • Active state mirrors the chip in `FilterSummary`, giving
 *     the user a reversible affordance that matches what they'll
 *     see below the helper.
 *
 * The component is fully data-driven via the `problems` prop.
 * The default set (nose-focused) lives in `decisionHelperConfig.ts`.
 */

import { memo, useMemo } from 'react';
import { motion } from 'framer-motion';
import { ChevronRight, HelpCircle, RotateCcw } from 'lucide-react';
import type { DecisionProblem } from './decisionHelperConfig';
import { color, radius, typography } from './tokens';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface DecisionHelperProps {
    problems: readonly DecisionProblem[];
    /** Active problem id, if any. Used to render the selected state. */
    activeProblemId?: string | null;
    onSelect: (problem: DecisionProblem) => void;
    onClear?: () => void;
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    headingKey?: string;
    headingDefault?: string;
    subheadingKey?: string;
    subheadingDefault?: string;
    className?: string;
    /** Compact mode — removes the heading eyebrow for embedded contexts. */
    compact?: boolean;
}

/* ── Card ─────────────────────────────────────────────────────────── */

function ProblemCard({
    problem,
    selected,
    onSelect,
    t,
}: {
    problem: DecisionProblem;
    selected: boolean;
    onSelect: () => void;
    t: DecisionHelperProps['t'];
}) {
    const Icon = problem.icon;

    return (
        <motion.button
            type="button"
            onClick={onSelect}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            aria-pressed={selected}
            data-testid={`decision-helper-card-${problem.id}`}
            className="group/dh relative flex min-h-[88px] w-full min-w-0 items-center gap-3 rounded-2xl px-4 py-3 text-left transition-[box-shadow,background] duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)] sm:gap-4 sm:px-5 sm:py-4"
            style={{
                background: selected
                    ? 'linear-gradient(145deg,rgba(119,82,98,0.18) 0%,rgba(91,59,74,0.22) 100%)'
                    : 'linear-gradient(145deg,rgba(255,253,250,0.94) 0%,rgba(245,237,228,0.78) 100%)',
                border: selected
                    ? '1px solid rgba(119,82,98,0.45)'
                    : '1px solid rgba(174,145,157,0.28)',
                boxShadow: selected
                    ? '0 10px 24px -12px rgba(63,33,46,0.32), inset 0 1px 0 rgba(255,255,255,0.4)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.72), 0 4px 14px -10px rgba(63,33,46,0.14)',
                borderRadius: radius.lg,
            }}
        >
            <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 ease-out group-hover/dh:-translate-y-0.5 sm:h-11 sm:w-11"
                style={{
                    background: selected
                        ? 'linear-gradient(135deg,#3F212E 0%,#5B3B4A 100%)'
                        : 'linear-gradient(135deg,rgba(255,255,255,0.94) 0%,rgba(240,232,223,0.85) 100%)',
                    border: selected
                        ? '1px solid rgba(63,33,46,0.45)'
                        : '1px solid rgba(174,145,157,0.32)',
                    boxShadow: selected
                        ? '0 4px 10px -4px rgba(63,33,46,0.36), inset 0 1px 0 rgba(255,255,255,0.18)'
                        : 'inset 0 1px 0 rgba(255,255,255,0.82), 0 2px 8px rgba(63,33,46,0.06)',
                    borderRadius: radius.md,
                }}
                aria-hidden
            >
                <Icon
                    className="h-5 w-5"
                    style={{
                        color: selected ? '#FFFDFA' : color.plumDeep,
                    }}
                />
            </span>

            <span className="flex min-w-0 flex-1 flex-col">
                <span
                    className="truncate leading-tight"
                    style={{
                        fontFamily: typography.fontFamily.display,
                        fontWeight: 700,
                        fontSize: 'clamp(0.95rem, 1.4vw, 1.05rem)',
                        letterSpacing: '-0.01em',
                        color: selected ? color.plumDarker : color.textHeading,
                    }}
                >
                    {problem.label}
                </span>
                {problem.hint && (
                    <span
                        className="mt-1 line-clamp-2 leading-snug"
                        style={{
                            fontSize: '11.5px',
                            fontWeight: 400,
                            color: selected ? color.plumDark : color.textMuted,
                            fontFamily: typography.fontFamily.display,
                        }}
                    >
                        {problem.hint}
                    </span>
                )}
            </span>

            <motion.span
                className="ml-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                animate={{
                    x: selected ? 2 : 0,
                    color: selected ? color.plumDeep : color.plumSoft,
                }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden
            >
                <ChevronRight className="h-4 w-4" />
            </motion.span>

            {selected && (
                <span className="sr-only">
                    {t('pricing.decisionHelper.selected', 'aktywny wybór')}
                </span>
            )}
        </motion.button>
    );
}

/* ── Component ────────────────────────────────────────────────────── */

function DecisionHelperImpl({
    problems,
    activeProblemId = null,
    onSelect,
    onClear,
    t,
    headingKey = 'pricing.decisionHelper.heading',
    headingDefault = 'Nie wiesz co wybrać?',
    subheadingKey = 'pricing.decisionHelper.subheading',
    subheadingDefault = 'Zacznij od tego, co Ci doskwiera — dopasujemy odpowiedni zabieg.',
    className,
    compact = false,
}: DecisionHelperProps) {
    const heading = t(headingKey, headingDefault);
    const subheading = t(subheadingKey, subheadingDefault);

    const columnsClass = useMemo(() => {
        if (problems.length <= 2) return 'grid-cols-1 sm:grid-cols-2';
        if (problems.length === 3) return 'grid-cols-1 sm:grid-cols-3';
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    }, [problems.length]);

    return (
        <section
            className={`relative overflow-hidden rounded-[1.75rem] px-4 py-5 amc-glass sm:px-6 sm:py-6 ${className ?? ''}`}
            style={{
                background:
                    'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.94) 60%,rgba(243,237,231,0.92) 100%)',
                border: '1px solid rgba(174,145,157,0.28)',
                boxShadow:
                    '0 4px 20px -8px rgba(63,33,46,0.14), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.72)',
                fontFamily: typography.fontFamily.display,
            }}
            aria-label={heading}
            data-testid="decision-helper"
            data-active-problem={activeProblemId ?? ''}
        >
            {/* Top shimmer */}
            <div
                className="absolute top-0 inset-x-0 h-[1px] pointer-events-none"
                style={{
                    background:
                        'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.5) 30%,rgba(119,82,98,0.4) 50%,rgba(174,145,157,0.5) 70%,transparent 100%)',
                }}
                aria-hidden
            />

            <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-2.5">
                    {!compact && (
                        <span
                            className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full"
                            style={{
                                background:
                                    'linear-gradient(135deg,#CEA378 0%,#B8845A 100%)',
                                boxShadow: '0 0 0 5px rgba(206,163,120,0.16)',
                                color: '#FFFDFA',
                            }}
                            aria-hidden
                        >
                            <HelpCircle className="h-3.5 w-3.5" />
                        </span>
                    )}
                    <div className="flex min-w-0 flex-col">
                        <h3
                            className="leading-tight"
                            style={{
                                fontFamily: typography.fontFamily.display,
                                fontWeight: 700,
                                fontSize: 'clamp(1.05rem, 2vw, 1.3rem)',
                                letterSpacing: '-0.015em',
                                color: color.textHeading,
                            }}
                        >
                            {heading}
                        </h3>
                        <p
                            className="mt-1 max-w-xl leading-relaxed"
                            style={{
                                fontSize: 'clamp(0.78rem, 1.2vw, 0.875rem)',
                                color: color.textBody,
                                fontFamily: typography.fontFamily.display,
                            }}
                        >
                            {subheading}
                        </p>
                    </div>
                </div>

                {activeProblemId && onClear && (
                    <button
                        type="button"
                        onClick={onClear}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
                        style={{
                            background:
                                'linear-gradient(145deg,rgba(255,253,250,0.88) 0%,rgba(245,237,228,0.72) 100%)',
                            border: '1px solid rgba(119,82,98,0.22)',
                            color: color.plumDeep,
                        }}
                        data-testid="decision-helper-clear"
                    >
                        <RotateCcw className="h-3 w-3" aria-hidden />
                        {t('pricing.decisionHelper.resetCta', 'Pokaż wszystkie')}
                    </button>
                )}
            </header>

            <div className={`mt-4 grid gap-2.5 sm:mt-5 sm:gap-3 ${columnsClass}`}>
                {problems.map((problem) => (
                    <ProblemCard
                        key={problem.id}
                        problem={problem}
                        selected={problem.id === activeProblemId}
                        onSelect={() => onSelect(problem)}
                        t={t}
                    />
                ))}
            </div>

            {/* Bottom shimmer */}
            <div
                className="absolute bottom-0 inset-x-0 h-[1px] pointer-events-none"
                style={{
                    background:
                        'linear-gradient(90deg,transparent 0%,rgba(174,145,157,0.4) 40%,rgba(119,82,98,0.3) 60%,transparent 100%)',
                }}
                aria-hidden
            />
        </section>
    );
}

export const DecisionHelper = memo(DecisionHelperImpl);
DecisionHelper.displayName = 'DecisionHelper';

export default DecisionHelper;
