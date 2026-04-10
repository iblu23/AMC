'use client';

import { motion } from 'framer-motion';
import { Info } from 'lucide-react';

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
                        className="mb-2 block text-[11px] font-bold uppercase tracking-[0.22em] text-[#866877]"
                        style={{ fontFamily: procedureDisplayFontFamily }}
                    >
                        {t('unifiedPricing.procedureOverview', 'Procedure overview')}
                    </span>
                    <div
                        className="text-[13px] sm:text-[15px] leading-relaxed text-[#5B3B4A] tracking-[0.01em] space-y-2"
                        style={{ fontFamily: procedureDisplayFontFamily }}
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
                                background: 'linear-gradient(135deg,#f0e8df 0%,#ebe0d5 100%)',
                                border: '1px solid rgba(119,82,98,0.18)',
                                boxShadow: '0 1px 4px rgba(63,33,46,0.08)',
                            }}
                        >
                            <Info className="w-3.5 h-3.5 text-[#775262]" />
                        </div>
                        <span
                            className="text-[12px] font-bold uppercase tracking-[0.28em] text-[#866877]"
                            style={{ fontFamily: procedureDisplayFontFamily }}
                        >
                            {t('unifiedPricing.additionalInfo', 'Additional information')}
                        </span>
                        {additionalFieldEntries.length + additionalCostEntries.length > 0 && (
                            <span
                                className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold shrink-0 text-[#866877]"
                                style={{
                                    background: 'rgba(174,145,157,0.2)',
                                    border: '1px solid rgba(119,82,98,0.2)',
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

                    {/* Info field rows (bullet points / key-value) */}
                    {additionalFieldEntries.length > 0 && (
                        <div className="space-y-0.5 mb-1">
                            {additionalFieldEntries.map(([key, value], idx) => (
                                <div
                                    key={key}
                                    className="flex items-center justify-between gap-4 px-3 py-3 rounded-xl transition-all duration-200 group/row"
                                    style={
                                        idx % 2 === 0
                                            ? { background: 'rgba(174,145,157,0.08)' }
                                            : {}
                                    }
                                >
                                    <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[45%] sm:max-w-[55%]">
                                        <div
                                            className="w-1.5 h-1.5 rounded-full shrink-0"
                                            style={{ background: 'rgba(119,82,98,0.5)' }}
                                        />
                                        <span className="text-[13px] font-medium text-[#866877] tracking-wide truncate">
                                            {key}
                                        </span>
                                    </div>
                                    <div className="amc-connector mx-2 opacity-0 group-hover/row:opacity-100 transition-opacity duration-300" />
                                    <span
                                        className="text-[14px] font-bold text-[#3F212E] shrink-0"
                                        style={{
                                            fontFamily: pricingMonoFontFamily,
                                            fontVariantNumeric: 'tabular-nums',
                                        }}
                                    >
                                        {String(value).trim()}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {additionalFieldEntries.length > 0 && additionalCostEntries.length > 0 && (
                        <div className="amc-sep my-3 mx-1" />
                    )}

                    {/* Additional cost panels */}
                    {additionalCostEntries.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                            {additionalCostEntries.map((cost, index) => (
                                <motion.div
                                    key={`cost-${index}`}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.22, delay: index * 0.05 }}
                                    className="relative group/costpanel overflow-hidden rounded-2xl cursor-default"
                                    style={{
                                        background: 'rgba(245,237,228,0.42)',
                                        backdropFilter: 'blur(12px) saturate(160%)',
                                        WebkitBackdropFilter: 'blur(12px) saturate(160%)',
                                        border: '1px solid rgba(174,145,157,0.28)',
                                        boxShadow:
                                            '0 2px 8px rgba(63,33,46,0.05), inset 0 1px 0 rgba(255,255,255,0.40)',
                                    }}
                                    whileHover={{
                                        y: -2,
                                        boxShadow:
                                            '0 6px 18px rgba(63,33,46,0.10), inset 0 1px 0 rgba(255,255,255,0.45)',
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
                                            border: '1px solid rgba(119,82,98,0.36)',
                                            background: 'rgba(119,82,98,0.025)',
                                        }}
                                    />
                                    <div className="relative px-4 py-3.5 flex flex-col items-center text-center">
                                        <div className="flex items-center justify-center gap-1.5 mb-2">
                                            <div
                                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                                style={{ background: 'rgba(119,82,98,0.50)' }}
                                            />
                                            <span
                                                className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#3F212E] leading-none truncate"
                                                style={{ fontFamily: procedureDisplayFontFamily }}
                                            >
                                                {cost.label.trim()}
                                            </span>
                                        </div>
                                        <span
                                            className="block text-[16px] font-bold text-[#3F212E] leading-none"
                                            style={{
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
