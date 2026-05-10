'use client';

import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import {
    TrendingDown,
    RefreshCw,
    AlertTriangle,
    Download,
    ChevronDown,
    ChevronUp,
    Info,
} from 'lucide-react';
import { MOTION_EASING } from '@/motion/tokens';
import { useMedicalTravelWizard } from '@/stores/medicalTravelWizardStore';
import { useFinancialStore } from '@/stores/financialStore';
import {
    formatFinancialAmount,
    exportCostSummary,
} from '@/domains/medical-travel/services/FinancialServices';
import type { CostStack, CostLineItem, FinancialSnapshot } from '@/domains/medical-travel/types';

// ── Constants ──

const CATEGORY_COLORS: Record<CostLineItem['category'], string> = {
    procedure: 'rgba(206, 162, 119, 0.85)',
    travel: 'rgba(139, 92, 246, 0.7)',
    accommodation: 'rgba(99, 102, 241, 0.65)',
    service: 'rgba(168, 85, 247, 0.6)',
    hidden: 'rgba(239, 68, 68, 0.6)',
    contingency: 'rgba(156, 163, 175, 0.5)',
};

const CATEGORY_BG: Record<CostLineItem['category'], string> = {
    procedure: 'bg-[var(--beige-richest-hex,#cea277)]/15',
    travel: 'bg-violet-500/10',
    accommodation: 'bg-indigo-500/10',
    service: 'bg-purple-500/10',
    hidden: 'bg-red-500/10',
    contingency: 'bg-gray-400/10',
};

const CATEGORY_TEXT: Record<CostLineItem['category'], string> = {
    procedure: 'text-[var(--beige-richest-hex,#cea277)]',
    travel: 'text-violet-600 dark:text-violet-400',
    accommodation: 'text-indigo-600 dark:text-indigo-400',
    service: 'text-purple-600 dark:text-purple-400',
    hidden: 'text-red-600 dark:text-red-400',
    contingency: 'text-gray-500 dark:text-gray-400',
};

// ── Home Country List ──

const HOME_COUNTRIES = [
    'United States',
    'United Kingdom',
    'Germany',
    'France',
    'Netherlands',
    'Switzerland',
    'Norway',
    'Sweden',
    'Denmark',
    'Ireland',
    'Australia',
    'Canada',
    'Italy',
    'Spain',
    'Austria',
    'Belgium',
    'Finland',
    'UAE',
    'Saudi Arabia',
    'Israel',
    'Japan',
    'South Korea',
    'Singapore',
];

// ── Component ──

interface CostComparisonWidgetProps {
    forceRender?: boolean;
    defaultProcedureType?: string;
}

export function CostComparisonWidget({
    forceRender = false,
    defaultProcedureType = '',
}: CostComparisonWidgetProps = {}) {
    const { t } = useTranslation();
    const { medicalAssessment, completedPhases } = useMedicalTravelWizard();
    const { snapshot, loadingState, error, calculate } = useFinancialStore();

    const [manualCountry, setManualCountry] = useState('');
    const [expanded, setExpanded] = useState(false);

    const procedureType = medicalAssessment.primaryProcedure?.name ?? defaultProcedureType;
    const isMedicalComplete = forceRender || completedPhases.includes('medical-assessment');

    const homeCountry = manualCountry || '';

    // Auto-calculate when both inputs are available
    useEffect(() => {
        if (homeCountry && procedureType) {
            calculate(homeCountry, procedureType);
        }
        return () => {
            /* AbortController handles cancellation in store */
        };
    }, [homeCountry, procedureType, calculate]);

    const handleRetry = useCallback(() => {
        if (homeCountry && procedureType) {
            calculate(homeCountry, procedureType);
        }
    }, [homeCountry, procedureType, calculate]);

    const handleExport = useCallback(() => {
        if (!snapshot) return;
        const summary = exportCostSummary(snapshot);
        const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `amc-cost-comparison-${snapshot.procedureType}.json`;
        a.click();
        URL.revokeObjectURL(url);
    }, [snapshot]);

    // Don't render until medical assessment is complete
    if (!isMedicalComplete) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: MOTION_EASING.entrance }}
            className="w-full"
        >
            <div className="relative rounded-2xl overflow-hidden">
                {/* Ambient glow */}
                <div
                    className="absolute -inset-4 rounded-[2rem] blur-2xl pointer-events-none"
                    style={{
                        background:
                            'radial-gradient(ellipse at 30% 50%, rgba(206, 162, 119, 0.06) 0%, transparent 70%)',
                    }}
                />

                {/* Glass panel */}
                <div className="relative rounded-2xl bg-white/20 dark:bg-white/5 backdrop-blur-sm border border-foreground/8 p-5 sm:p-6">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-[var(--beige-richest-hex,#cea277)]/10 flex items-center justify-center">
                                <TrendingDown className="w-4.5 h-4.5 text-[var(--beige-richest-hex,#cea277)]" />
                            </div>
                            <div>
                                <h3 className="text-sm font-semibold tracking-wider uppercase text-foreground/80">
                                    {t('medicalTravel.costComparison.title', 'Cost Comparison')}
                                </h3>
                                <p className="text-[10px] text-foreground/40 tracking-wide">
                                    {t(
                                        'medicalTravel.costComparison.subtitle',
                                        'Transparent pricing • Real-time data'
                                    )}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {snapshot && (
                                <button
                                    onClick={handleExport}
                                    className="p-2 rounded-lg border border-foreground/8 hover:border-foreground/15 text-foreground/40 hover:text-foreground/60 transition-colors"
                                    aria-label={t(
                                        'medicalTravel.costComparison.export',
                                        'Export cost summary'
                                    )}
                                >
                                    <Download className="w-3.5 h-3.5" />
                                </button>
                            )}
                            {loadingState === 'error' && (
                                <button
                                    onClick={handleRetry}
                                    className="p-2 rounded-lg border border-foreground/8 hover:border-foreground/15 text-foreground/40 hover:text-foreground/60 transition-colors"
                                    aria-label={t('medicalTravel.costComparison.retry', 'Retry')}
                                >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Country Selector */}
                    {!homeCountry && (
                        <div className="mb-5">
                            <label className="block text-xs text-foreground/50 tracking-wider uppercase mb-2">
                                {t(
                                    'medicalTravel.costComparison.selectCountry',
                                    'Select your home country'
                                )}
                            </label>
                            <select
                                value={manualCountry}
                                onChange={(e) => setManualCountry(e.target.value)}
                                className="w-full rounded-xl bg-white/30 dark:bg-white/5 border border-foreground/10 px-4 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[var(--beige-richest-hex,#cea277)]/30 focus:border-[var(--beige-richest-hex,#cea277)]/40 transition-all"
                            >
                                <option value="">
                                    {t(
                                        'medicalTravel.costComparison.choosePlaceholder',
                                        '— Choose country —'
                                    )}
                                </option>
                                {HOME_COUNTRIES.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* States */}
                    <AnimatePresence mode="wait">
                        {loadingState === 'loading' && <LoadingState key="loading" />}
                        {loadingState === 'error' && (
                            <ErrorState key="error" error={error} onRetry={handleRetry} />
                        )}
                        {loadingState === 'success' && snapshot && (
                            <SnapshotView
                                key="snapshot"
                                snapshot={snapshot}
                                expanded={expanded}
                                onToggleExpand={() => setExpanded((p) => !p)}
                            />
                        )}
                        {loadingState === 'idle' && homeCountry && <IdlePrompt key="idle" />}
                    </AnimatePresence>

                    {/* Data provenance */}
                    {snapshot && (
                        <div className="mt-4 flex items-start gap-1.5 text-[9px] text-foreground/30 leading-relaxed">
                            <Info className="w-3 h-3 mt-0.5 shrink-0" />
                            <span>
                                {t(
                                    'medicalTravel.costComparison.disclaimer',
                                    'Estimates based on market benchmarks (World Bank PPP, Numbeo) and AMC pricing. Final costs confirmed during consultation. Exchange rates approximate.'
                                )}
                                {snapshot.dataSource === 'cached' &&
                                    ` ${t('medicalTravel.costComparison.cachedData', 'Using cached exchange rates.')}`}
                            </span>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}

// ── Sub-Components ──

function LoadingState() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-12 gap-4"
        >
            <motion.div
                className="w-8 h-8 rounded-full border-2 border-transparent"
                style={{
                    borderTopColor: 'var(--beige-richest-hex, #cea277)',
                    borderRightColor: 'var(--beige-richest-hex, #cea277)',
                }}
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            />
            <p className="text-xs tracking-widest uppercase text-foreground/40">
                Calculating costs…
            </p>
        </motion.div>
    );
}

function ErrorState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center py-10 gap-3"
        >
            <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-500" />
            </div>
            <p className="text-xs text-foreground/50 text-center max-w-xs">
                {error ?? 'Unable to fetch benchmark data. Using cached averages.'}
            </p>
            <button
                onClick={onRetry}
                className="px-4 py-1.5 rounded-full text-[10px] font-medium tracking-wider uppercase border border-foreground/10 hover:border-foreground/20 text-foreground/50 hover:text-foreground/70 transition-colors"
            >
                Retry
            </button>
        </motion.div>
    );
}

function IdlePrompt() {
    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center justify-center py-10"
        >
            <p className="text-xs text-foreground/40 tracking-wide">Awaiting procedure data…</p>
        </motion.div>
    );
}

function SnapshotView({
    snapshot,
    expanded,
    onToggleExpand,
}: {
    snapshot: FinancialSnapshot;
    expanded: boolean;
    onToggleExpand: () => void;
}) {
    const fmt = useCallback(
        (amount: number) => formatFinancialAmount(amount, snapshot.currency),
        [snapshot.currency]
    );

    const maxTotal = Math.max(snapshot.homeStack.total, snapshot.destinationStack.total);

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: MOTION_EASING.entrance }}
        >
            {/* Savings Banner */}
            {snapshot.savings.absolute > 0 && (
                <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.4 }}
                    className="mb-5 p-3.5 rounded-xl bg-gradient-to-r from-green-50/80 to-emerald-50/60 dark:from-green-900/10 dark:to-emerald-900/5 border border-green-200/30 dark:border-green-800/20"
                >
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[10px] tracking-wider uppercase text-green-600 dark:text-green-400 font-medium mb-0.5">
                                Estimated Savings
                            </p>
                            <p className="text-lg font-bold text-green-700 dark:text-green-300">
                                {fmt(snapshot.savings.absolute)}
                            </p>
                        </div>
                        <div className="text-right">
                            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-100/60 dark:bg-green-800/20 text-green-700 dark:text-green-300 text-sm font-bold">
                                <TrendingDown className="w-3.5 h-3.5" />
                                {snapshot.savings.percentage}%
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}

            {/* Stacked Bar Chart */}
            <div className="space-y-4 mb-4">
                <StackedBar
                    stack={snapshot.homeStack}
                    maxTotal={maxTotal}
                    currency={snapshot.currency}
                    delay={0.1}
                />
                <StackedBar
                    stack={snapshot.destinationStack}
                    maxTotal={maxTotal}
                    currency={snapshot.currency}
                    delay={0.25}
                />
            </div>

            {/* Legend */}
            <div className="flex flex-wrap gap-2 mb-3">
                {Object.entries(CATEGORY_COLORS).map(([cat, color]) => (
                    <div key={cat} className="flex items-center gap-1.5">
                        <div
                            className="w-2.5 h-2.5 rounded-sm"
                            style={{ backgroundColor: color }}
                        />
                        <span className="text-[9px] text-foreground/40 capitalize tracking-wide">
                            {cat}
                        </span>
                    </div>
                ))}
            </div>

            {/* Expand/Collapse Breakdown */}
            <button
                onClick={onToggleExpand}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-[10px] tracking-wider uppercase text-foreground/40 hover:text-foreground/60 transition-colors"
                aria-expanded={expanded}
            >
                {expanded ? (
                    <>
                        Hide Breakdown <ChevronUp className="w-3 h-3" />
                    </>
                ) : (
                    <>
                        Show Breakdown <ChevronDown className="w-3 h-3" />
                    </>
                )}
            </button>

            <AnimatePresence>
                {expanded && (
                    <motion.div
                        key="breakdown"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: MOTION_EASING.standard }}
                        className="overflow-hidden"
                    >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
                            <BreakdownColumn
                                stack={snapshot.homeStack}
                                currency={snapshot.currency}
                            />
                            <BreakdownColumn
                                stack={snapshot.destinationStack}
                                currency={snapshot.currency}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

// ── Stacked Bar ──

function StackedBar({
    stack,
    maxTotal,
    currency,
    delay,
}: {
    stack: CostStack;
    maxTotal: number;
    currency: string;
    delay: number;
}) {
    const widthPct = maxTotal > 0 ? (stack.total / maxTotal) * 100 : 0;
    const fmt = (n: number) => formatFinancialAmount(n, currency);

    return (
        <div>
            <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-[10px] font-medium tracking-wider uppercase text-foreground/60">
                    {stack.label}
                </span>
                <span className="text-sm font-bold text-foreground">{fmt(stack.total)}</span>
            </div>
            <div className="relative h-8 rounded-lg bg-foreground/5 overflow-hidden">
                <motion.div
                    className="absolute inset-y-0 left-0 flex rounded-lg overflow-hidden"
                    initial={{ width: '0%' }}
                    animate={{ width: `${widthPct}%` }}
                    transition={{ duration: 0.7, delay, ease: MOTION_EASING.entrance }}
                >
                    {stack.items.map((item, i) => {
                        const segPct = stack.total > 0 ? (item.amount / stack.total) * 100 : 0;
                        return (
                            <motion.div
                                key={`${item.label}-${i}`}
                                className="h-full relative group"
                                style={{
                                    width: `${segPct}%`,
                                    backgroundColor: CATEGORY_COLORS[item.category],
                                    minWidth: segPct > 0 ? '2px' : '0px',
                                }}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: delay + i * 0.05 }}
                            >
                                {/* Tooltip */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                                    <div className="px-2 py-1 rounded-md bg-foreground/90 text-background text-[9px] whitespace-nowrap">
                                        {item.label}: {fmt(item.amount)}
                                    </div>
                                </div>
                            </motion.div>
                        );
                    })}
                </motion.div>
            </div>
        </div>
    );
}

// ── Breakdown Column ──

function BreakdownColumn({ stack, currency }: { stack: CostStack; currency: string }) {
    const fmt = (n: number) => formatFinancialAmount(n, currency);

    // Separate procedure costs from travel/service costs
    const procedureCosts = stack.items.filter(
        (i) => i.category === 'procedure' || i.category === 'hidden'
    );
    const travelCosts = stack.items.filter(
        (i) => i.category === 'travel' || i.category === 'accommodation' || i.category === 'service'
    );
    const contingency = stack.items.filter((i) => i.category === 'contingency');

    return (
        <div className="rounded-xl bg-white/10 dark:bg-white/3 border border-foreground/5 p-4">
            <h4 className="text-[10px] font-semibold tracking-wider uppercase text-foreground/60 mb-3">
                {stack.label}
            </h4>

            {/* Procedure costs */}
            {procedureCosts.length > 0 && (
                <div className="mb-3">
                    <p className="text-[9px] tracking-wider uppercase text-foreground/35 mb-1.5">
                        Procedure Costs
                    </p>
                    {procedureCosts.map((item, i) => (
                        <BreakdownRow key={i} item={item} currency={currency} />
                    ))}
                </div>
            )}

            {/* Travel / Accommodation */}
            {travelCosts.length > 0 && (
                <div className="mb-3">
                    <p className="text-[9px] tracking-wider uppercase text-foreground/35 mb-1.5">
                        Travel & Accommodation
                    </p>
                    {travelCosts.map((item, i) => (
                        <BreakdownRow key={i} item={item} currency={currency} />
                    ))}
                </div>
            )}

            {/* Contingency */}
            {contingency.length > 0 && (
                <div className="pt-2 border-t border-foreground/5">
                    {contingency.map((item, i) => (
                        <BreakdownRow key={i} item={item} currency={currency} />
                    ))}
                </div>
            )}

            {/* Total */}
            <div className="mt-3 pt-2 border-t border-foreground/8 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-foreground/70 uppercase tracking-wider">
                    Total
                </span>
                <span className="text-sm font-bold text-foreground">{fmt(stack.total)}</span>
            </div>
        </div>
    );
}

function BreakdownRow({ item, currency }: { item: CostLineItem; currency: string }) {
    const fmt = (n: number) => formatFinancialAmount(n, currency);

    return (
        <div className="flex items-center justify-between py-0.5">
            <div className="flex items-center gap-1.5">
                <div
                    className={`w-1.5 h-1.5 rounded-full ${CATEGORY_BG[item.category]}`}
                    style={{ backgroundColor: CATEGORY_COLORS[item.category] }}
                />
                <span className={`text-[10px] ${CATEGORY_TEXT[item.category]}`}>{item.label}</span>
            </div>
            <span className="text-[10px] font-medium text-foreground/70">{fmt(item.amount)}</span>
        </div>
    );
}
