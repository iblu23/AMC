'use client';

import { motion } from 'framer-motion';
import { Info } from 'lucide-react';
import { color, glass, radius, shadow, typography, transition } from './tokens';

/* ── Font stacks (aligned with UnifiedPriceList) ─────────────────── */
const procedureDisplayFontFamily = "'Proxima Nova', var(--font-body), sans-serif";
const pricingMonoFontFamily =
    "var(--font-montserrat), 'Montserrat', var(--font-ibm-plex-mono), ui-monospace, SFMono-Regular, Menlo, monospace";

/* ── Types ────────────────────────────────────────────────────────── */

export interface AdditionalCostEntry {
    label: string;
    formattedAmount: string;
}

export interface ProcedureDetailsProps {
    /** Full procedure description */
    description: string;
    /** Key/value additional info fields */
    additionalFieldEntries: [string, string][];
    /** Additional cost items */
    additionalCostEntries: AdditionalCostEntry[];
    /** Whether there is physician content below (controls bottom border) */
    hasPhysicianSection: boolean;
    /** i18n helper */
    t: (key: string, fallback?: string) => string;
}

function formatAdditionalFieldLabel(key: string, t: (key: string, fallback?: string) => string) {
    if (key === 'price_includes') {
        return t('unifiedPricing.priceIncludes', 'Price includes');
    }

    return key.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
}

export default function ProcedureDetails({
    description,
    additionalFieldEntries,
    additionalCostEntries,
    hasPhysicianSection,
    t,
}: ProcedureDetailsProps) {
    const hasAdditionalContent =
        additionalFieldEntries.length > 0 || additionalCostEntries.length > 0;

    return (
        <>
            {/* ── Procedure overview ──────────────────────────────── */}
            {description && (
                <div
                    className="px-4 py-4 sm:px-6 sm:py-5"
                    style={{
                        borderBottom:
                            hasAdditionalContent || hasPhysicianSection
                                ? '1px solid rgba(174,145,157,0.2)'
                                : undefined,
                    }}
                >
                    <span
                        className="mb-2 block text-[11px] font-bold uppercase tracking-[0.22em]"
                        style={{
                            color: color.textLabel,
                            fontFamily: procedureDisplayFontFamily,
                        }}
                    >
                        {t('unifiedPricing.procedureOverview', 'Procedure overview')}
                    </span>
                    <div
                        className="text-[13px] sm:text-[15px] leading-relaxed tracking-[0.01em] space-y-2"
                        style={{
                            color: color.textBody,
                            fontFamily: procedureDisplayFontFamily,
                        }}
                    >
                        {description.split(/\n{2,}/).map((paragraph, idx) => (
                            <p key={idx}>{paragraph}</p>
                        ))}
                    </div>
                </div>
            )}

            {/* ── Additional info & costs ────────────────────────── */}
            {hasAdditionalContent && (
                <div
                    className="relative px-4 py-4 sm:px-6 sm:py-5 overflow-hidden"
                    style={{
                        borderBottom: hasPhysicianSection
                            ? '1px solid rgba(174,145,157,0.2)'
                            : undefined,
                    }}
                >
                    {/* Left accent */}
                    <div
                        className="absolute left-0 top-5 bottom-5 w-[3px] rounded-full"
                        style={{
                            background:
                                'linear-gradient(180deg,rgba(174,145,157,0) 0%,rgba(119,82,98,0.5) 40%,rgba(119,82,98,0.5) 60%,rgba(174,145,157,0) 100%)',
                        }}
                    />

                    {/* Header */}
                    <div className="flex items-center gap-2.5 mb-4">
                        <div
                            className="flex items-center justify-center w-7 h-7 rounded-xl shrink-0"
                            style={{
                                background: color.pillBg,
                                border: `1px solid ${color.pillBorder}`,
                                boxShadow: shadow.card,
                            }}
                        >
                            <Info className="w-3.5 h-3.5" style={{ color: color.plumDeep }} />
                        </div>
                        <span
                            className="text-[12px] font-bold uppercase tracking-[0.28em]"
                            style={{
                                color: color.textLabel,
                                fontFamily: procedureDisplayFontFamily,
                            }}
                        >
                            {t('unifiedPricing.additionalInfo', 'Additional information')}
                        </span>
                        {additionalFieldEntries.length + additionalCostEntries.length > 0 && (
                            <span
                                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold shrink-0"
                                style={{
                                    color: color.textLabel,
                                    background: color.pillBg,
                                    border: `1px solid ${color.pillBorder}`,
                                }}
                            >
                                {additionalFieldEntries.length + additionalCostEntries.length}
                            </span>
                        )}
                        <div
                            className="flex-1 h-px ml-1"
                            style={{
                                background:
                                    'linear-gradient(90deg,rgba(119,82,98,0.3) 0%,transparent 100%)',
                            }}
                        />
                    </div>

                    {/* Additional info cards */}
                    {additionalFieldEntries.length > 0 && (
                        <div className="grid grid-cols-1 gap-3 mb-1">
                            {additionalFieldEntries.map(([key, value], idx) => (
                                <motion.div
                                    key={key}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        duration: transition.spring.duration,
                                        ease: transition.spring.ease,
                                        delay: idx * 0.04,
                                    }}
                                    className="relative group/fieldcard overflow-hidden rounded-2xl cursor-default"
                                    style={{
                                        background: color.cardSurface,
                                        backdropFilter: glass.blur,
                                        WebkitBackdropFilter: glass.blur,
                                        border: `1px solid ${color.cardBorder}`,
                                        borderRadius: radius.md,
                                        boxShadow: shadow.card,
                                    }}
                                    whileHover={{
                                        y: -2,
                                        boxShadow: shadow.cardHover,
                                    }}
                                >
                                    <div
                                        className="absolute inset-0 rounded-2xl pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.03) 55%, transparent 100%)',
                                        }}
                                    />
                                    <div
                                        className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover/fieldcard:opacity-100 transition-opacity duration-300"
                                        style={{
                                            border: `1px solid ${color.activeCardBorder}`,
                                            background: color.hoverCardBg,
                                        }}
                                    />
                                    <div className="relative px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col items-center text-center gap-2">
                                        <div className="flex items-center justify-center gap-1.5 max-w-full">
                                            <div
                                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                                style={{ background: 'rgba(119,82,98,0.5)' }}
                                            />
                                            <span
                                                className="text-[12px] font-bold uppercase tracking-[0.09em] leading-none"
                                                style={{
                                                    color: color.textLabel,
                                                    fontFamily: typography.fontFamily.body,
                                                }}
                                            >
                                                {formatAdditionalFieldLabel(key, t)}
                                            </span>
                                        </div>
                                        <p
                                            className="text-[15px] sm:text-[16px] leading-relaxed"
                                            style={{
                                                color: color.textBody,
                                                fontFamily: procedureDisplayFontFamily,
                                            }}
                                        >
                                            {String(value).trim()}
                                        </p>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}

                    {additionalFieldEntries.length > 0 && additionalCostEntries.length > 0 && (
                        <div className="amc-sep my-3 mx-1" />
                    )}

                    {/* Additional cost panels */}
                    {additionalCostEntries.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                            {additionalCostEntries.map((cost, index) => (
                                <motion.div
                                    key={`cost-${index}`}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{
                                        duration: transition.spring.duration,
                                        ease: transition.spring.ease,
                                        delay: index * 0.05,
                                    }}
                                    className="relative group/costpanel overflow-hidden rounded-2xl cursor-default"
                                    style={{
                                        background: color.cardSurface,
                                        backdropFilter: glass.blur,
                                        WebkitBackdropFilter: glass.blur,
                                        border: `1px solid ${color.cardBorder}`,
                                        borderRadius: radius.md,
                                        boxShadow: shadow.card,
                                    }}
                                    whileHover={{
                                        y: -2,
                                        boxShadow: shadow.cardHover,
                                    }}
                                >
                                    {/* Top-left glass highlight */}
                                    <div
                                        className="absolute inset-0 rounded-2xl pointer-events-none"
                                        style={{
                                            background:
                                                'linear-gradient(135deg, rgba(255,255,255,0.20) 0%, rgba(255,255,255,0.03) 55%, transparent 100%)',
                                        }}
                                    />
                                    {/* Hover border intensifier */}
                                    <div
                                        className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover/costpanel:opacity-100 transition-opacity duration-300"
                                        style={{
                                            border: `1px solid ${color.activeCardBorder}`,
                                            background: color.hoverCardBg,
                                        }}
                                    />
                                    <div className="relative px-4 py-3.5 flex flex-col items-center text-center">
                                        <div className="flex items-center justify-center gap-1.5 mb-2">
                                            <div
                                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                                style={{ background: 'rgba(119,82,98,0.50)' }}
                                            />
                                            <span
                                                className="text-[12px] font-bold uppercase tracking-[0.09em] leading-none truncate"
                                                style={{
                                                    color: color.textHeading,
                                                    fontFamily: typography.fontFamily.body,
                                                }}
                                            >
                                                {cost.label.trim()}
                                            </span>
                                        </div>
                                        <span
                                            className="block text-[16px] font-bold leading-none"
                                            style={{
                                                color: color.textHeading,
                                                fontFamily: pricingMonoFontFamily,
                                                fontVariantNumeric: 'tabular-nums',
                                            }}
                                        >
                                            {cost.formattedAmount}
                                        </span>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
