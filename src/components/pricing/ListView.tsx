'use client';

/**
 * ListView
 * ---------------------------------------------------------------
 * High-density, analytical rendering of the price list optimised for
 * *rapid price comparison*. Designed to pack as many rows as possible
 * above the fold while preserving strict columnar alignment.
 *
 * Layout:
 *   ┌──────────────────────────────────────┬───────────┬────────────┐
 *   │ Procedure                            │ Doctors   │      From │
 *   ├──────────────────────────────────────┼───────────┼────────────┤
 *   │ Powiększanie piersi    • Piersi      │ 3         │ od 18 000 zł
 *   │ Lifting twarzy         • Twarz       │ 2         │ od 22 000 zł
 *   │ …                                                              │
 *   └──────────────────────────────────────┴───────────┴────────────┘
 *
 *   • Sticky `<thead>` inside a scrollable shell so headers stay
 *     pinned while scanning long lists.
 *   • Prices use `font-variant-numeric: tabular-nums` + bold type +
 *     high-contrast colour for the "eye-scan" affordance.
 *   • Each body row is a single focusable button that hosts all
 *     interaction (keyboard: Enter/Space triggers detail navigation).
 */

import { memo, useCallback, useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, User } from 'lucide-react';
import type { PricingDoctor } from '@/services/api';
import { color, radius, shadow, typography } from './tokens';
import InfoTooltip from './InfoTooltip';
import PriceTag from './PriceTag';
import ScopeBadge, { type ScopeBadgeVariant } from './ScopeBadge';
import { deriveScopeBadgeForRow } from './priceScopeHeuristics';
import type { PriceListRow } from './priceListViewModel';
import { sortDoctorsForDisplay } from './doctorDisplayOrdering';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface ListViewProps {
    rows: PriceListRow[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    pricingDoctors?: PricingDoctor[];
    onRowActivate?: (row: PriceListRow) => void;
    emptyLabelKey?: string;
    emptyLabelDefault?: string;
    className?: string;
    /**
     * Explicit override for which scope badge to display for a given
     * procedure id. When `undefined`, the component derives the badge
     * from `priceScopeHeuristics.deriveScopeBadgeForRow`.
     * Pass `{ [id]: null }` to suppress the auto-badge for a row.
     */
    scopeBadgeOverrides?: Readonly<Record<number, ScopeBadgeVariant | null>>;
}

/* ── Main component ───────────────────────────────────────────────── */

function ListViewImpl({
    rows,
    t,
    pricingDoctors,
    onRowActivate,
    emptyLabelKey = 'pricing.listViewEmpty',
    emptyLabelDefault = 'Brak procedur do wyświetlenia.',
    className,
    scopeBadgeOverrides,
}: ListViewProps) {
    const doctorLookup = useMemo(() => {
        const map = new Map<number, PricingDoctor>();
        (pricingDoctors ?? []).forEach((doctor) => map.set(doctor.id, doctor));
        return map;
    }, [pricingDoctors]);

    if (rows.length === 0) {
        return (
            <div
                role="status"
                className={`rounded-2xl px-6 py-10 text-center amc-glass ${className ?? ''}`}
                style={{
                    background:
                        'linear-gradient(145deg,rgba(250,248,245,0.95) 0%,rgba(245,237,228,0.85) 100%)',
                    border: '1px solid rgba(174,145,157,0.25)',
                    boxShadow: '0 2px 16px -6px rgba(63,33,46,0.08)',
                    fontFamily: typography.fontFamily.display,
                    color: color.textBody,
                }}
            >
                {t(emptyLabelKey, emptyLabelDefault)}
            </div>
        );
    }

    return (
        <div
            className={`relative overflow-hidden rounded-2xl amc-grain ${className ?? ''}`}
            style={{
                background:
                    'linear-gradient(145deg,rgba(250,248,245,0.97) 0%,rgba(246,240,236,0.96) 60%,rgba(243,237,231,0.94) 100%)',
                border: '1px solid rgba(174,145,157,0.25)',
                boxShadow:
                    '0 4px 24px -8px rgba(63,33,46,0.10), 0 1px 4px -2px rgba(63,33,46,0.06), inset 0 1px 0 rgba(255,255,255,0.7)',
            }}
            data-testid="price-list-listview"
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

            <div
                className="max-h-[75vh] overflow-y-auto overflow-x-hidden amc-scroll [overscroll-behavior-x:none] [touch-action:pan-y]"
                style={{ WebkitOverflowScrolling: 'touch' }}
            >
                <table
                    className="w-full min-w-0 table-auto border-separate"
                    style={{ borderSpacing: 0, fontFamily: typography.fontFamily.display }}
                >
                    <caption className="sr-only">
                        {t('pricing.listViewCaption', 'Price list table')}
                    </caption>

                    <thead>
                        <tr>
                            <th
                                scope="col"
                                className="sticky top-0 z-10 px-2.5 py-2 text-left text-[11px] font-bold uppercase tracking-[0.14em] sm:px-4 sm:py-2.5 sm:text-[10px] md:px-5"
                                style={{
                                    color: color.textLabel,
                                    background:
                                        'linear-gradient(135deg,rgba(63,33,46,0.04) 0%,rgba(119,82,98,0.06) 40%,rgba(174,145,157,0.08) 100%)',
                                    borderBottom: '1px solid rgba(174,145,157,0.22)',
                                    backdropFilter: 'blur(8px) saturate(140%)',
                                    WebkitBackdropFilter: 'blur(8px) saturate(140%)',
                                }}
                            >
                                {t('pricing.listCol.procedure', 'Procedura')}
                            </th>
                            <th
                                scope="col"
                                className="sticky top-0 z-10 hidden px-2.5 py-2 text-left text-[11px] font-bold uppercase tracking-[0.14em] sm:table-cell sm:px-4 sm:py-2.5 sm:text-[10px] md:px-5"
                                style={{
                                    color: color.textLabel,
                                    background:
                                        'linear-gradient(135deg,rgba(63,33,46,0.04) 0%,rgba(119,82,98,0.06) 40%,rgba(174,145,157,0.08) 100%)',
                                    borderBottom: '1px solid rgba(174,145,157,0.22)',
                                    backdropFilter: 'blur(8px) saturate(140%)',
                                    WebkitBackdropFilter: 'blur(8px) saturate(140%)',
                                    flex: '0 0 auto',
                                    minWidth: '14rem',
                                }}
                            >
                                {t('pricing.listCol.doctor', 'Lekarz')}
                            </th>
                            <th
                                scope="col"
                                className="sticky top-0 z-10 hidden px-2.5 py-2 text-right text-[11px] font-bold uppercase tracking-[0.14em] sm:table-cell sm:px-4 sm:py-2.5 sm:text-[10px] md:px-5"
                                style={{
                                    color: color.textLabel,
                                    background:
                                        'linear-gradient(135deg,rgba(63,33,46,0.04) 0%,rgba(119,82,98,0.06) 40%,rgba(174,145,157,0.08) 100%)',
                                    borderBottom: '1px solid rgba(174,145,157,0.22)',
                                    backdropFilter: 'blur(8px) saturate(140%)',
                                    WebkitBackdropFilter: 'blur(8px) saturate(140%)',
                                    flex: '0 0 auto',
                                    minWidth: '10rem',
                                }}
                            >
                                <span className="inline-flex items-center justify-end gap-1.5">
                                    <span>{t('pricing.listCol.price', 'Od')}</span>
                                    <InfoTooltip
                                        content={t(
                                            'pricing.priceScopeHint',
                                            'Cena zależy od zakresu zabiegu'
                                        )}
                                        ariaLabel={t(
                                            'pricing.priceScopeHintAria',
                                            'Więcej o sposobie wyceny'
                                        )}
                                        align="end"
                                        placement="bottom"
                                    />
                                </span>
                            </th>
                        </tr>
                    </thead>

                    <tbody>
                        {rows.map((row, idx) => {
                            const override = scopeBadgeOverrides?.[row.id];
                            const resolvedBadge: ScopeBadgeVariant | null =
                                override === null
                                    ? null
                                    : (override ?? deriveScopeBadgeForRow(row).variant);
                            return (
                                <PriceListRowItem
                                    key={`listview-row-${row.id}`}
                                    row={row}
                                    zebra={idx % 2 === 1}
                                    doctorLookup={doctorLookup}
                                    onActivate={onRowActivate}
                                    t={t}
                                    scopeBadge={resolvedBadge}
                                />
                            );
                        })}
                    </tbody>
                </table>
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
        </div>
    );
}

export const ListView = memo(ListViewImpl);
ListView.displayName = 'ListView';

export default ListView;

/* ── Helpers ──────────────────────────────────────────────────────── */

/**
 * Defensive guard: the `PriceTag` component renders the "od" prefix
 * itself. If upstream data ever pre-prefixes the amount string
 * (legacy or non-PL locales), we strip that token here so the
 * prefix is never duplicated in the UI.
 */
/**
 * Returns true when a formatted price string represents a range
 * (e.g. "8 000 zł – 12 000 zł"). In that case the "od" prefix is
 * redundant and misleading, so callers should pass `from={false}`.
 */
function isRangePrice(value: string): boolean {
    // The API formats ranges with ' – ' (space + en-dash + space).
    return value.includes(' – ');
}

function stripFromPrefix(
    value: string,
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string
): string {
    const candidates = new Set<string>([
        (t('pricing.fromPrefix', 'od') || 'od').toLowerCase(),
        'od',
        'from',
    ]);
    const trimmed = value.trim();
    const firstToken = trimmed.split(/\s+/)[0]?.toLowerCase() ?? '';
    if (candidates.has(firstToken)) {
        return trimmed.slice(firstToken.length).trimStart();
    }
    return trimmed;
}

/* ── Row ──────────────────────────────────────────────────────────── */

interface PriceListRowItemProps {
    row: PriceListRow;
    zebra: boolean;
    doctorLookup: Map<number, PricingDoctor>;
    onActivate?: (row: PriceListRow) => void;
    t: ListViewProps['t'];
    scopeBadge: ScopeBadgeVariant | null;
}

const ROW_BG_BASE = 'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(250,248,245,0.52) 100%)';
const ROW_BG_ZEBRA =
    'linear-gradient(145deg,rgba(248,242,234,0.68) 0%,rgba(245,237,228,0.48) 100%)';

function PriceListRowItem({
    row,
    zebra,
    doctorLookup,
    onActivate,
    t,
    scopeBadge,
}: PriceListRowItemProps) {
    const [expanded, setExpanded] = useState(false);

    // Only named doctors are shown (matches card view's filter).
    // row.doctorPrices is already sorted by pricePln ascending from unifiedProcedureGrouping.
    const namedDoctorPrices = useMemo(
        () => row.doctorPrices.filter((d) => d.staffName.length > 0),
        [row.doctorPrices]
    );

    // Display order (founder first) — shared with card view via doctorDisplayOrdering.
    const sortedDoctorPrices = useMemo(
        () => sortDoctorsForDisplay(namedDoctorPrices),
        [namedDoctorPrices]
    );

    // Allow expansion whenever we have at least one named doctor.
    // This keeps the interaction consistent and lets single-doctor rows
    // reveal the same premium breakdown panel.
    const hasDoctorBreakdown = namedDoctorPrices.length > 0;

    const handleActivate = useCallback(
        (event?: MouseEvent<HTMLTableRowElement> | KeyboardEvent<HTMLTableRowElement>) => {
            if (event && 'key' in event) {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
            }
            if (onActivate) {
                onActivate(row);
                return;
            }
            if (hasDoctorBreakdown) {
                setExpanded((prev) => !prev);
            }
        },
        [hasDoctorBreakdown, onActivate, row]
    );

    const doctorAvatarItems = useMemo(
        () =>
            sortedDoctorPrices.map((doctorPrice, idx) => {
                const profile =
                    doctorPrice.staffId != null
                        ? (doctorLookup.get(doctorPrice.staffId) ?? null)
                        : null;
                const fallbackName =
                    doctorPrice.staffName || t('pricing.noDoctorAssigned', 'Klinika');
                const staffKey =
                    doctorPrice.staffId != null ? String(doctorPrice.staffId) : 'clinic';
                return {
                    key: `${row.id}-${staffKey}-${idx}`,
                    name: fallbackName,
                    imageUrl: profile?.image_url ?? null,
                };
            }),
        [sortedDoctorPrices, doctorLookup, row.id, t]
    );

    const expandedBreakdownContent = (
        <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
            style={{ contain: 'layout paint', willChange: 'height, opacity' }}
        >
            <div className="px-3 py-3 sm:px-5 sm:py-4">
                <div
                    className="overflow-hidden rounded-xl"
                    style={{
                        background:
                            'linear-gradient(145deg, rgba(255,253,250,0.72) 0%, rgba(250,248,245,0.58) 100%)',
                        backdropFilter: 'blur(12px) saturate(140%)',
                        WebkitBackdropFilter: 'blur(12px) saturate(140%)',
                        border: '1px solid rgba(174,145,157,0.18)',
                        boxShadow:
                            'inset 0 1px 0 rgba(255,255,255,0.50), 0 2px 8px -4px rgba(63,33,46,0.08)',
                        padding: '0.75rem 1rem',
                    }}
                >
                    <ul className="flex flex-col gap-2">
                        {sortedDoctorPrices.map((dp, idx) => {
                            const profile =
                                dp.staffId != null ? (doctorLookup.get(dp.staffId) ?? null) : null;
                            const displayName =
                                dp.staffName || t('pricing.noDoctorAssigned', 'Klinika');
                            return (
                                <li
                                    key={`${row.id}-${dp.staffId ?? dp.staffName}`}
                                    className="flex flex-col gap-2 rounded-lg px-3 py-2 transition-all duration-150 hover:scale-[1.01] active:scale-[0.99] sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                                    style={{
                                        background:
                                            'linear-gradient(145deg, rgba(255,253,250,0.65) 0%, rgba(245,237,228,0.50) 100%)',
                                        backdropFilter: 'blur(10px) saturate(130%)',
                                        WebkitBackdropFilter: 'blur(10px) saturate(130%)',
                                        border:
                                            idx === 0
                                                ? '1px solid rgba(119,82,98,0.22)'
                                                : '1px solid rgba(174,145,157,0.14)',
                                        boxShadow:
                                            idx === 0
                                                ? 'inset 0 1px 0 rgba(255,255,255,0.45), 0 1px 4px rgba(63,33,46,0.06)'
                                                : 'inset 0 1px 0 rgba(255,255,255,0.40), 0 1px 2px rgba(63,33,46,0.03)',
                                    }}
                                >
                                    <div className="flex min-w-0 w-full flex-1 items-center gap-2.5">
                                        <DoctorThumb
                                            name={displayName}
                                            imageUrl={profile?.image_url ?? null}
                                            size={32}
                                        />
                                        <span
                                            className="truncate text-[13px] font-semibold sm:text-[14px]"
                                            style={{
                                                color: color.textBody,
                                                letterSpacing: '-0.003em',
                                            }}
                                        >
                                            {displayName}
                                        </span>
                                    </div>
                                    <div className="w-full shrink-0 self-start sm:w-auto sm:self-center [&_[data-testid=price-tag]]:w-full sm:[&_[data-testid=price-tag]]:w-auto">
                                        {/* Respect description override (same as PhysicianComparison).
                                            Suppress "od" prefix for range prices — a range already
                                            implies a span, "od X–Y" would be semantically wrong. */}
                                        {(() => {
                                            const customPrice =
                                                typeof dp.description === 'string' &&
                                                dp.description.trim().length > 0
                                                    ? dp.description.trim()
                                                    : null;
                                            const priceText = customPrice ?? dp.formattedPrice;
                                            const isRange =
                                                dp.priceRangeMaxPln > dp.priceRangeMinPln;
                                            return (
                                                <>
                                                    <div className="sm:hidden">
                                                        <PriceTag
                                                            amount={stripFromPrefix(priceText, t)}
                                                            from={!isRange}
                                                            size="sm"
                                                            align="start"
                                                            tooltipCopy={null}
                                                            t={t}
                                                        />
                                                    </div>
                                                    <div className="hidden sm:block">
                                                        <PriceTag
                                                            amount={stripFromPrefix(priceText, t)}
                                                            from={!isRange}
                                                            size="sm"
                                                            align="end"
                                                            tooltipCopy={null}
                                                            t={t}
                                                        />
                                                    </div>
                                                </>
                                            );
                                        })()}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            </div>
        </motion.div>
    );

    return (
        <>
            <tr
                role="button"
                tabIndex={0}
                aria-label={`${row.name}, ${t('pricing.listCol.category', 'kategoria')}: ${row.category}, ${t('pricing.fromPriceAria', 'od')} ${row.displayPrice}`}
                aria-expanded={hasDoctorBreakdown ? expanded : undefined}
                onClick={() => handleActivate()}
                onKeyDown={handleActivate}
                className="group/listrow cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
                style={{
                    background: zebra ? ROW_BG_ZEBRA : ROW_BG_BASE,
                }}
                data-testid="price-list-row"
            >
                {/* Procedure + category */}
                <td
                    className="px-2.5 py-2 align-middle sm:px-4 sm:py-2.5 md:px-5"
                    style={{
                        borderBottom: '1px solid rgba(174,145,157,0.12)',
                        minWidth: 0,
                    }}
                >
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                        <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                            aria-hidden
                        >
                            {hasDoctorBreakdown ? (
                                <motion.span
                                    animate={{ rotate: expanded ? 180 : 0 }}
                                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                                    className="inline-flex h-full w-full items-center justify-center rounded-full [@media(hover:none)_and_(pointer:coarse)]:bg-[rgba(119,82,98,0.08)] [@media(hover:none)_and_(pointer:coarse)]:ring-1 [@media(hover:none)_and_(pointer:coarse)]:ring-[rgba(119,82,98,0.16)]"
                                    style={{ color: color.plumDeep }}
                                >
                                    <ChevronDown
                                        className="h-4 w-4 sm:h-3.5 sm:w-3.5"
                                        strokeWidth={2.4}
                                    />
                                </motion.span>
                            ) : (
                                <span className="h-3.5 w-3.5 opacity-0" />
                            )}
                        </span>
                        <div className="flex min-w-0 flex-col">
                            <div className="flex min-w-0 flex-wrap items-center gap-1">
                                <span
                                    className="text-[13px] font-semibold leading-tight sm:text-[14px] md:text-[15px] break-words"
                                    style={{
                                        color: color.textHeading,
                                        letterSpacing: '-0.005em',
                                        fontWeight: 600,
                                    }}
                                >
                                    {row.name}
                                </span>
                                {scopeBadge && <ScopeBadge variant={scopeBadge} size="sm" t={t} />}
                            </div>
                            <span
                                className="mt-0.5 flex min-w-0 items-center gap-1 truncate text-[9px] font-semibold uppercase tracking-[0.12em] sm:gap-1.5 sm:text-[10px]"
                                style={{ color: color.textMuted }}
                            >
                                <span
                                    className="inline-block h-1 w-1 shrink-0 rounded-full"
                                    style={{ background: color.champagne }}
                                    aria-hidden
                                />
                                <span className="truncate">{row.category}</span>
                                {row.subcategory ? (
                                    <>
                                        <span aria-hidden>·</span>
                                        <span className="truncate">{row.subcategory}</span>
                                    </>
                                ) : null}
                            </span>
                            {/* Mobile-only doctor avatars — overlapping stack */}
                            {doctorAvatarItems.length > 0 && (
                                <div
                                    className="mt-1.5 flex items-center sm:hidden"
                                    aria-label={t('pricing.listCol.doctor', 'Lekarz')}
                                >
                                    <div className="flex items-center -space-x-1.5">
                                        {doctorAvatarItems.slice(0, 4).map((avatar, idx) => (
                                            <span
                                                key={avatar.key}
                                                className="relative inline-block rounded-full ring-2 ring-white/80"
                                                style={{ zIndex: doctorAvatarItems.length - idx }}
                                            >
                                                <DoctorThumb
                                                    name={avatar.name}
                                                    imageUrl={avatar.imageUrl}
                                                    size={22}
                                                />
                                            </span>
                                        ))}
                                        {doctorAvatarItems.length > 4 && (
                                            <span
                                                className="relative inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-[9px] font-bold ring-2 ring-white/80"
                                                style={{
                                                    background:
                                                        'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                                                    color: color.plumDeep,
                                                    zIndex: 0,
                                                }}
                                                aria-hidden
                                            >
                                                +{doctorAvatarItems.length - 4}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            )}
                            {/* Mobile-only price – collapses at sm+ where the dedicated price column is shown */}
                            <div className="mt-1.5 sm:hidden">
                                <PriceTag
                                    amount={stripFromPrefix(row.displayPrice, t)}
                                    from={!isRangePrice(row.displayPrice)}
                                    size="sm"
                                    align="start"
                                    tooltipCopy={null}
                                    t={t}
                                />
                            </div>
                        </div>
                    </div>
                </td>

                {/* Doctors (≥ sm) */}
                <td
                    className="hidden px-2.5 py-2 align-middle sm:table-cell sm:px-4 sm:py-2.5 md:px-5"
                    style={{
                        borderBottom: '1px solid rgba(174,145,157,0.12)',
                        overflow: 'hidden',
                    }}
                >
                    {doctorAvatarItems.length > 0 ? (
                        <div
                            className="flex min-w-0 flex-wrap items-center gap-1.5"
                            aria-label={t('pricing.listCol.doctor', 'Lekarz')}
                        >
                            {doctorAvatarItems.map((avatar) => (
                                <DoctorThumb
                                    key={avatar.key}
                                    name={avatar.name}
                                    imageUrl={avatar.imageUrl}
                                    size={24}
                                />
                            ))}
                        </div>
                    ) : (
                        <DoctorThumb
                            name={t('pricing.noDoctorAssigned', 'Klinika')}
                            imageUrl={null}
                            size={24}
                        />
                    )}
                </td>

                {/* Price (focal column) – hidden on mobile; shown via inline price in procedure cell */}
                <td
                    className="hidden px-2.5 py-2 text-right align-middle sm:table-cell sm:px-4 sm:py-2.5 md:px-5"
                    style={{
                        borderBottom: '1px solid rgba(174,145,157,0.12)',
                        minWidth: 'max-content',
                    }}
                >
                    <PriceTag
                        amount={stripFromPrefix(row.displayPrice, t)}
                        from={!isRangePrice(row.displayPrice)}
                        size="sm"
                        align="end"
                        tooltipCopy={null}
                        t={t}
                    />
                </td>
            </tr>

            {/* Expanded doctor-breakdown row — premium glass styling */}
            <AnimatePresence initial={false}>
                {expanded && hasDoctorBreakdown && (
                    <tr style={{ background: zebra ? ROW_BG_ZEBRA : ROW_BG_BASE }}>
                        <td
                            className="sm:hidden"
                            colSpan={1}
                            style={{
                                padding: 0,
                                borderBottom: '1px solid rgba(174,145,157,0.12)',
                            }}
                        >
                            {expandedBreakdownContent}
                        </td>
                        <td
                            className="hidden sm:table-cell"
                            colSpan={3}
                            style={{
                                padding: 0,
                                borderBottom: '1px solid rgba(174,145,157,0.12)',
                            }}
                        >
                            {expandedBreakdownContent}
                        </td>
                    </tr>
                )}
            </AnimatePresence>
        </>
    );
}

/* ── Doctor thumbnail ─────────────────────────────────────────────── */

function DoctorThumb({
    name,
    imageUrl,
    size,
}: {
    name: string;
    imageUrl: string | null;
    size: number;
}) {
    return imageUrl ? (
        <span
            className="shrink-0 overflow-hidden rounded-full"
            style={{
                width: size,
                height: size,
                boxShadow: shadow.avatar,
                borderRadius: radius.full,
            }}
            aria-hidden
        >
            <Image
                src={imageUrl}
                alt=""
                width={size}
                height={size}
                className="h-full w-full object-cover"
            />
        </span>
    ) : (
        <span
            className="flex shrink-0 items-center justify-center rounded-full"
            style={{
                width: size,
                height: size,
                background: 'linear-gradient(135deg,#f5ede4 0%,#efe4da 100%)',
                boxShadow: shadow.avatar,
            }}
            aria-label={name}
        >
            <User
                style={{ width: size * 0.5, height: size * 0.5, color: color.plumDeep }}
                aria-hidden
            />
        </span>
    );
}
