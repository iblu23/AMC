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

import {
    Fragment,
    memo,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type KeyboardEvent,
    type MouseEvent,
} from 'react';
import Image from 'next/image';
import { ChevronDownIcon, ChevronRightIcon, UserIcon } from './PriceListIcons';
import type { PricingDoctor } from '@/services/api';
import { convertPlnAmount, formatCurrencyValue, type DisplayCurrency, type ExchangeRatesMap } from '@/lib/currency';
import { color, radius, shadow, typography } from './tokens';
import PriceTag from './PriceTag';
import ScopeBadge, { type ScopeBadgeVariant } from './ScopeBadge';
import { deriveScopeBadgeForRow } from './priceScopeHeuristics';
import type { PriceListRow } from './priceListViewModel';
import { dedupeDoctorsForDisplay, sortDoctorsForDisplay } from './doctorDisplayOrdering';
import {
    ProcedureAdditionalFields,
    extractProcedureSupplementaryFields,
} from './ProcedureAdditionalFields';
import { localizeSupplementaryContent } from './supplementaryLocalization';

/* ── Types ─────────────────────────────────────────────────────────── */

export interface ListViewProps {
    rows: PriceListRow[];
    t: (key: string, defaultOrOpts?: string | Record<string, unknown>) => string;
    selectedCurrency: DisplayCurrency;
    pricingDoctors?: PricingDoctor[];
    onRowActivate?: (row: PriceListRow) => void;
    emptyLabelKey?: string;
    emptyLabelDefault?: string;
    className?: string;
    resolveCategoryLabel?: (categoryLabel: string) => string;
    /** Live exchange rates for instant client-side price conversion on currency switch */
    exchangeRates?: ExchangeRatesMap;
    /**
     * Explicit override for which scope badge to display for a given
     * procedure id. When `undefined`, the component derives the badge
     * from `priceScopeHeuristics.deriveScopeBadgeForRow`.
     * Pass `{ [id]: null }` to suppress the auto-badge for a row.
     */
    scopeBadgeOverrides?: Readonly<Record<number, ScopeBadgeVariant | null>>;
}

interface ListSubcategorySection {
    key: string;
    label: string;
    rows: PriceListRow[];
}

interface ListCategorySection {
    key: string;
    label: string;
    subcategories: ListSubcategorySection[];
}

interface ExpandChevronProps {
    expanded: boolean;
    direction: 'right' | 'down';
    colorValue: string;
    className?: string;
    iconClassName?: string;
}

function toSentenceCaseLabel(value: string): string {
    const trimmed = value.trim();
    if (trimmed.length === 0) return value;
    const [first, ...rest] = [...trimmed];
    return `${first.toLocaleUpperCase('pl-PL')}${rest.join('').toLocaleLowerCase('pl-PL')}`;
}

function ExpandChevron({
    expanded,
    direction,
    colorValue,
    className,
    iconClassName,
}: ExpandChevronProps) {
    const rotation =
        direction === 'right'
            ? expanded
                ? 'rotate(90deg)'
                : 'rotate(0deg)'
            : expanded
              ? 'rotate(180deg)'
              : 'rotate(0deg)';

    return (
        <span
            style={{
                color: colorValue,
                transform: rotation,
            }}
            className={[
                'inline-flex items-center justify-center transition-transform duration-200 ease-in-out',
                className,
            ]
                .filter(Boolean)
                .join(' ')}
            aria-hidden
        >
            {direction === 'right' ? (
                <ChevronRightIcon className={iconClassName} />
            ) : (
                <ChevronDownIcon className={iconClassName} />
            )}
        </span>
    );
}

/* ── Main component ───────────────────────────────────────────────── */

function ListViewImpl({
    rows,
    t,
    selectedCurrency,
    exchangeRates,
    pricingDoctors,
    onRowActivate,
    emptyLabelKey = 'pricing.listViewEmpty',
    emptyLabelDefault = 'Brak procedur do wyświetlenia.',
    className,
    resolveCategoryLabel,
    scopeBadgeOverrides,
}: ListViewProps) {
    const doctorLookup = useMemo(() => {
        const map = new Map<number, PricingDoctor>();
        (pricingDoctors ?? []).forEach((doctor) => map.set(doctor.id, doctor));
        return map;
    }, [pricingDoctors]);

    const groupedSections = useMemo<ListCategorySection[]>(() => {
        const fallbackSubcategoryLabel = t('pricing.otherProcedures', 'Other procedures');
        const categories = new Map<string, ListCategorySection>();
        const subcategoryMaps = new Map<string, Map<string, ListSubcategorySection>>();

        for (const row of rows) {
            const categoryKey = row.category;
            const normalizedSubcategory = row.subcategory?.trim() ?? '';
            const subcategoryKey =
                normalizedSubcategory.length > 0
                    ? normalizedSubcategory.toLocaleLowerCase('pl-PL')
                    : '__uncategorized__';
            const subcategoryLabel =
                normalizedSubcategory.length > 0 ? normalizedSubcategory : fallbackSubcategoryLabel;

            const categorySection =
                categories.get(categoryKey) ??
                (() => {
                    const created: ListCategorySection = {
                        key: categoryKey,
                        label: resolveCategoryLabel?.(categoryKey) ?? categoryKey,
                        subcategories: [],
                    };
                    categories.set(categoryKey, created);
                    return created;
                })();

            const sectionSubcategoryMap =
                subcategoryMaps.get(categoryKey) ??
                (() => {
                    const created = new Map<string, ListSubcategorySection>();
                    subcategoryMaps.set(categoryKey, created);
                    return created;
                })();

            const subcategorySection =
                sectionSubcategoryMap.get(subcategoryKey) ??
                (() => {
                    const created: ListSubcategorySection = {
                        key: subcategoryKey,
                        label: subcategoryLabel,
                        rows: [],
                    };
                    categorySection.subcategories.push(created);
                    sectionSubcategoryMap.set(subcategoryKey, created);
                    return created;
                })();

            subcategorySection.rows.push(row);
        }

        return [...categories.values()];
    }, [rows, t, resolveCategoryLabel]);

    const allCategoryKeys = useMemo(
        () => groupedSections.map((section) => section.key),
        [groupedSections]
    );
    const allSubcategoryKeys = useMemo(
        () =>
            groupedSections.flatMap((section) =>
                section.subcategories.map((subcategory) => `${section.key}::${subcategory.key}`)
            ),
        [groupedSections]
    );

    const [expandedCategoryKeys, setExpandedCategoryKeys] = useState<string[]>(allCategoryKeys);
    const [expandedSubcategoryKeys, setExpandedSubcategoryKeys] = useState<string[]>([]);

    // Track which category keys have already been seen so we never re-expand a key
    // the user explicitly collapsed.  Only keys that are *genuinely new* (not present
    // in a previous render) get auto-expanded.
    const knownCategoryKeysRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        const allowed = new Set(allCategoryKeys);
        const genuinelyNew = allCategoryKeys.filter(
            (key) => !knownCategoryKeysRef.current.has(key)
        );
        knownCategoryKeysRef.current = allowed;
        setExpandedCategoryKeys((current) => {
            const pruned = current.filter((key) => allowed.has(key));
            return genuinelyNew.length > 0 ? [...new Set([...pruned, ...genuinelyNew])] : pruned;
        });
    }, [allCategoryKeys]);

    useEffect(() => {
        setExpandedSubcategoryKeys((current) => {
            const allowed = new Set(allSubcategoryKeys);
            return current.filter((key) => allowed.has(key));
        });
    }, [allSubcategoryKeys]);

    const toggleCategory = useCallback((categoryKey: string) => {
        setExpandedCategoryKeys((current) =>
            current.includes(categoryKey)
                ? current.filter((key) => key !== categoryKey)
                : [...current, categoryKey]
        );
    }, []);

    const toggleSubcategory = useCallback((compoundKey: string) => {
        setExpandedSubcategoryKeys((current) =>
            current.includes(compoundKey)
                ? current.filter((key) => key !== compoundKey)
                : [...current, compoundKey]
        );
    }, []);

    const tableScrollParentRef = useRef<HTMLDivElement | null>(null);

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
                ref={tableScrollParentRef}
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
                                {t('pricing.listCol.price', 'Cena')}
                            </th>
                        </tr>
                    </thead>

                    <tbody
                        style={{ contentVisibility: 'auto', containIntrinsicSize: '1px 1600px' }}
                    >
                        {(() => {
                            let visibleProcedureIndex = 0;
                            const visibleRowRange = null as { from: number; to: number } | null;

                            return groupedSections.map((categorySection) => {
                                const categoryExpanded = expandedCategoryKeys.includes(
                                    categorySection.key
                                );
                                const categoryProcedureCount = categorySection.subcategories.reduce(
                                    (sum, subcategory) => sum + subcategory.rows.length,
                                    0
                                );

                                return (
                                    <Fragment key={`category-block-${categorySection.key}`}>
                                        <tr key={`category-${categorySection.key}`}>
                                            <td
                                                colSpan={3}
                                                className="px-2.5 py-2.5 sm:px-4 sm:py-3 md:px-5"
                                                style={{
                                                    borderBottom:
                                                        '1px solid rgba(174,145,157,0.20)',
                                                    background:
                                                        'linear-gradient(132deg,rgba(63,33,46,0.075) 0%,rgba(119,82,98,0.105) 46%,rgba(174,145,157,0.125) 100%)',
                                                    boxShadow:
                                                        'inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 0 rgba(119,82,98,0.08)',
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleCategory(categorySection.key)
                                                    }
                                                    className="group flex w-full items-center gap-2.5 rounded-xl px-1 py-0.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)]"
                                                    aria-expanded={categoryExpanded}
                                                >
                                                    <ExpandChevron
                                                        expanded={categoryExpanded}
                                                        direction="right"
                                                        colorValue={color.plumDeep}
                                                        className="h-4 w-4"
                                                        iconClassName="h-4 w-4"
                                                    />
                                                    <span
                                                        className="min-w-0 flex-1 text-[14px] font-bold leading-tight tracking-[-0.012em] sm:truncate sm:text-[15px] md:text-[16px]"
                                                        style={{
                                                            color: color.textHeading,
                                                            fontFamily:
                                                                typography.fontFamily.display,
                                                            textShadow:
                                                                '0 1px 0 rgba(255,255,255,0.35), 0 0 0.01px rgba(63,33,46,0.45)',
                                                        }}
                                                    >
                                                        {categorySection.label}
                                                    </span>
                                                    <span className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
                                                        <span
                                                            className="rounded-full px-2.5 py-1 text-[13px] leading-none"
                                                            style={{
                                                                color: color.plumDarker,
                                                                fontFamily:
                                                                    typography.fontFamily.mono,
                                                                fontWeight: 900,
                                                                letterSpacing: '-0.01em',
                                                                fontVariantNumeric: 'tabular-nums',
                                                                fontFeatureSettings: '"tnum" 1',
                                                                background:
                                                                    'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(245,237,228,0.62) 100%)',
                                                                border: '1px solid rgba(119,82,98,0.18)',
                                                                boxShadow:
                                                                    'inset 0 1px 0 rgba(255,255,255,0.7)',
                                                            }}
                                                        >
                                                            {categoryProcedureCount}
                                                        </span>
                                                        <ExpandChevron
                                                            expanded={categoryExpanded}
                                                            direction="right"
                                                            colorValue={color.plumDeep}
                                                            className="h-4 w-4"
                                                            iconClassName="h-4 w-4"
                                                        />
                                                    </span>
                                                </button>
                                            </td>
                                        </tr>

                                        {categoryExpanded &&
                                            categorySection.subcategories.map(
                                                (subcategorySection) => {
                                                    const compoundSubcategoryKey = `${categorySection.key}::${subcategorySection.key}`;
                                                    const subcategoryExpanded =
                                                        expandedSubcategoryKeys.includes(
                                                            compoundSubcategoryKey
                                                        );

                                                    return (
                                                        <Fragment
                                                            key={`subcategory-block-${compoundSubcategoryKey}`}
                                                        >
                                                            <tr
                                                                key={`subcategory-${compoundSubcategoryKey}`}
                                                            >
                                                                <td
                                                                    colSpan={3}
                                                                    className="px-2.5 py-2 sm:px-4 sm:py-2.5 md:px-5"
                                                                    style={{
                                                                        borderBottom:
                                                                            '1px solid rgba(174,145,157,0.16)',
                                                                        background:
                                                                            'linear-gradient(145deg,rgba(248,242,234,0.62) 0%,rgba(245,237,228,0.52) 100%)',
                                                                        boxShadow:
                                                                            'inset 0 1px 0 rgba(255,255,255,0.48)',
                                                                    }}
                                                                >
                                                                    <button
                                                                        type="button"
                                                                        onClick={() =>
                                                                            toggleSubcategory(
                                                                                compoundSubcategoryKey
                                                                            )
                                                                        }
                                                                        className="group flex w-full items-center gap-2 rounded-lg px-1 py-0.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.24)]"
                                                                        aria-expanded={
                                                                            subcategoryExpanded
                                                                        }
                                                                    >
                                                                        <ExpandChevron
                                                                            expanded={
                                                                                subcategoryExpanded
                                                                            }
                                                                            direction="right"
                                                                            colorValue={
                                                                                color.textMuted
                                                                            }
                                                                            className="h-3.5 w-3.5"
                                                                            iconClassName="h-3.5 w-3.5"
                                                                        />
                                                                        <span
                                                                            className="min-w-0 flex-1 text-[13px] font-bold leading-tight tracking-[-0.006em] sm:truncate sm:text-[14px]"
                                                                            style={{
                                                                                color: color.textLabel,
                                                                                fontFamily:
                                                                                    typography
                                                                                        .fontFamily
                                                                                        .display,
                                                                                textShadow:
                                                                                    '0 1px 0 rgba(255,255,255,0.28)',
                                                                            }}
                                                                        >
                                                                            {toSentenceCaseLabel(
                                                                                subcategorySection.label
                                                                            )}
                                                                        </span>
                                                                        <span className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
                                                                            <span
                                                                                className="rounded-full px-2 py-0.5 text-[12px] leading-none"
                                                                                style={{
                                                                                    color: color.plumDarker,
                                                                                    fontFamily:
                                                                                        typography
                                                                                            .fontFamily
                                                                                            .mono,
                                                                                    fontWeight: 900,
                                                                                    letterSpacing:
                                                                                        '-0.01em',
                                                                                    fontVariantNumeric:
                                                                                        'tabular-nums',
                                                                                    fontFeatureSettings:
                                                                                        '"tnum" 1',
                                                                                    background:
                                                                                        'linear-gradient(145deg,rgba(255,253,250,0.72) 0%,rgba(245,237,228,0.58) 100%)',
                                                                                    border: '1px solid rgba(119,82,98,0.14)',
                                                                                }}
                                                                            >
                                                                                {
                                                                                    subcategorySection
                                                                                        .rows.length
                                                                                }
                                                                            </span>
                                                                            <ExpandChevron
                                                                                expanded={
                                                                                    subcategoryExpanded
                                                                                }
                                                                                direction="right"
                                                                                colorValue={
                                                                                    color.textMuted
                                                                                }
                                                                                className="h-3.5 w-3.5"
                                                                                iconClassName="h-3.5 w-3.5"
                                                                            />
                                                                        </span>
                                                                    </button>
                                                                </td>
                                                            </tr>

                                                            {subcategoryExpanded &&
                                                                subcategorySection.rows.map(
                                                                    (row) => {
                                                                        if (
                                                                            visibleRowRange &&
                                                                            (visibleProcedureIndex <
                                                                                visibleRowRange.from -
                                                                                    30 ||
                                                                                visibleProcedureIndex >
                                                                                    visibleRowRange.to +
                                                                                        30)
                                                                        ) {
                                                                            visibleProcedureIndex += 1;
                                                                            return null;
                                                                        }
                                                                        const override =
                                                                            scopeBadgeOverrides?.[
                                                                                row.id
                                                                            ];
                                                                        const resolvedBadge: ScopeBadgeVariant | null =
                                                                            override === null
                                                                                ? null
                                                                                : (override ??
                                                                                  deriveScopeBadgeForRow(
                                                                                      row
                                                                                  ).variant);
                                                                        const zebra =
                                                                            visibleProcedureIndex %
                                                                                2 ===
                                                                            1;
                                                                        visibleProcedureIndex += 1;

                                                                        return (
                                                                            <PriceListRowItem
                                                                                key={`listview-row-${categorySection.key}-${subcategorySection.key}-${row.id}`}
                                                                                row={row}
                                                                                zebra={zebra}
                                                                                doctorLookup={
                                                                                    doctorLookup
                                                                                }
                                                                                selectedCurrency={
                                                                                    selectedCurrency
                                                                                }
                                                                                exchangeRates={
                                                                                    exchangeRates
                                                                                }
                                                                                onActivate={
                                                                                    onRowActivate
                                                                                }
                                                                                t={t}
                                                                                scopeBadge={
                                                                                    resolvedBadge
                                                                                }
                                                                                hideContextLabels
                                                                            />
                                                                        );
                                                                    }
                                                                )}
                                                        </Fragment>
                                                    );
                                                }
                                            )}
                                    </Fragment>
                                );
                            });
                        })()}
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

function hasFromPriceFlag(additionalFields: Record<string, string> | null | undefined): boolean {
    if (!additionalFields) return false;
    const raw = additionalFields.show_from_price ?? additionalFields.showFromPrice;
    if (typeof raw !== 'string') return false;
    const normalized = raw.trim().toLocaleLowerCase('pl-PL');
    return ['1', 'true', 'yes', 'on', 'from'].includes(normalized);
}

/* ── Row ──────────────────────────────────────────────────────────── */

interface PriceListRowItemProps {
    row: PriceListRow;
    zebra: boolean;
    doctorLookup: Map<number, PricingDoctor>;
    selectedCurrency: DisplayCurrency;
    exchangeRates?: ExchangeRatesMap;
    onActivate?: (row: PriceListRow) => void;
    t: ListViewProps['t'];
    scopeBadge: ScopeBadgeVariant | null;
    hideContextLabels?: boolean;
}

const ROW_BG_BASE = 'linear-gradient(145deg,rgba(255,253,250,0.78) 0%,rgba(250,248,245,0.52) 100%)';
const ROW_BG_ZEBRA =
    'linear-gradient(145deg,rgba(248,242,234,0.68) 0%,rgba(245,237,228,0.48) 100%)';

function PriceListRowItem({
    row,
    zebra,
    doctorLookup,
    selectedCurrency,
    exchangeRates,
    onActivate,
    t,
    scopeBadge,
    hideContextLabels = false,
}: PriceListRowItemProps) {
    // Instant price display: when exchange rates are loaded, convert PLN base prices
    // client-side so the UI updates synchronously on currency change (no RSC wait).
    const displayPriceText = (() => {
        if (exchangeRates && row.displayPricePln > 0) {
            const converted = convertPlnAmount(row.displayPricePln, selectedCurrency, exchangeRates);
            if (converted !== null) {
                return formatCurrencyValue(converted, selectedCurrency);
            }
        }
        // Fallback: use server-pre-formatted values
        return typeof row.priceRangeMin === 'number' &&
            typeof row.priceRangeMax === 'number' &&
            row.priceRangeMax > row.priceRangeMin
            ? `${formatCurrencyValue(row.priceRangeMin, selectedCurrency)} - ${formatCurrencyValue(row.priceRangeMax, selectedCurrency)}`
            : row.displayPrice;
    })();
    const showFromIndicator = hasFromPriceFlag(row.additionalFields);

    const [expanded, setExpanded] = useState(false);
    const supplementaryFields = extractProcedureSupplementaryFields(row.additionalFields);
    const hasSupplementaryFields =
        Boolean(supplementaryFields.priceIncludes) ||
        Boolean(supplementaryFields.additionalCostNote);

    // Only named doctors are shown (matches card view's filter).
    // row.doctorPrices is already sorted by pricePln ascending from unifiedProcedureGrouping.
    const namedDoctorPrices = useMemo(
        () => row.doctorPrices.filter((d) => d.staffName.length > 0),
        [row.doctorPrices]
    );

    // Display order (founder first) — shared with card view via doctorDisplayOrdering.
    const sortedDoctorPrices = useMemo(
        () => sortDoctorsForDisplay(dedupeDoctorsForDisplay(namedDoctorPrices)),
        [namedDoctorPrices]
    );

    // Allow expansion whenever we have at least one named doctor.
    // This keeps the interaction consistent and lets single-doctor rows
    // reveal the same premium breakdown panel.
    const hasDoctorBreakdown = namedDoctorPrices.length > 0;
    const hasExpandableDetails = hasDoctorBreakdown || hasSupplementaryFields;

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
            if (hasExpandableDetails) {
                setExpanded((prev) => !prev);
            }
        },
        [hasExpandableDetails, onActivate, row]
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
        <div className="overflow-hidden" style={{ contain: 'layout paint' }}>
            <div className="px-3 py-3 sm:px-5 sm:py-4">
                {hasDoctorBreakdown && (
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
                                    dp.staffId != null
                                        ? (doctorLookup.get(dp.staffId) ?? null)
                                        : null;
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
                                                const convertedPriceText = (() => {
                                                    if (customPrice) return customPrice;
                                                    // Instant: convert from PLN base when rates available
                                                    if (exchangeRates && dp.priceRangeMinPln > 0) {
                                                        const minC = convertPlnAmount(dp.priceRangeMinPln, selectedCurrency, exchangeRates);
                                                        const maxC = convertPlnAmount(dp.priceRangeMaxPln, selectedCurrency, exchangeRates);
                                                        if (minC !== null && maxC !== null && maxC > minC) {
                                                            return `${formatCurrencyValue(minC, selectedCurrency)} - ${formatCurrencyValue(maxC, selectedCurrency)}`;
                                                        }
                                                        if (minC !== null) return formatCurrencyValue(minC, selectedCurrency);
                                                    }
                                                    // Fallback to server-converted values
                                                    return dp.priceRangeMax > dp.priceRangeMin
                                                        ? `${formatCurrencyValue(dp.priceRangeMin, selectedCurrency)} - ${formatCurrencyValue(dp.priceRangeMax, selectedCurrency)}`
                                                        : formatCurrencyValue(dp.priceRangeMin, selectedCurrency);
                                                })();
                                                return (
                                                    <>
                                                        <div className="sm:hidden">
                                                            <PriceTag
                                                                amount={stripFromPrefix(
                                                                    convertedPriceText,
                                                                    t
                                                                )}
                                                                from={Boolean(dp.showFromIndicator)}
                                                                size="sm"
                                                                align="start"
                                                                tooltipCopy={null}
                                                                t={t}
                                                            />
                                                        </div>
                                                        <div className="hidden sm:block">
                                                            <PriceTag
                                                                amount={stripFromPrefix(
                                                                    convertedPriceText,
                                                                    t
                                                                )}
                                                                from={Boolean(dp.showFromIndicator)}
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
                )}
                {hasSupplementaryFields && (
                    <div
                        className={hasDoctorBreakdown ? 'mt-3.5' : ''}
                        style={
                            hasDoctorBreakdown
                                ? {
                                      borderTop: '1px solid rgba(174,145,157,0.16)',
                                      paddingTop: '0.875rem',
                                  }
                                : undefined
                        }
                    >
                        <ProcedureAdditionalFields
                            additionalFields={row.additionalFields}
                            priceIncludesLabel={t('unifiedPricing.priceIncludes', 'Price includes')}
                            additionalCostNoteLabel={t(
                                'pricing.additionalCostNoteLabel',
                                'Additional costs'
                            )}
                            sectionAriaLabel={t(
                                'pricing.procedurePricingDetailsAria',
                                'Procedure pricing details'
                            )}
                            transformValue={(value) => localizeSupplementaryContent(value, t)}
                        />
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <>
            <tr
                role="button"
                tabIndex={0}
                aria-label={`${row.name}, ${t('pricing.listCol.category', 'kategoria')}: ${row.category}, ${t('pricing.fromPriceAria', 'od')} ${row.displayPrice}`}
                aria-expanded={hasExpandableDetails ? expanded : undefined}
                onClick={() => handleActivate()}
                onKeyDown={handleActivate}
                className="group/listrow cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(119,82,98,0.32)] hover:bg-[rgba(255,255,255,0.24)]"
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
                            {hasExpandableDetails ? (
                                <ExpandChevron
                                    expanded={expanded}
                                    direction="down"
                                    colorValue={color.plumDeep}
                                    className="h-full w-full rounded-full [@media(hover:none)_and_(pointer:coarse)]:bg-[rgba(119,82,98,0.08)] [@media(hover:none)_and_(pointer:coarse)]:ring-1 [@media(hover:none)_and_(pointer:coarse)]:ring-[rgba(119,82,98,0.16)]"
                                    iconClassName="h-4 w-4 sm:h-3.5 sm:w-3.5"
                                />
                            ) : (
                                <span className="h-3.5 w-3.5 opacity-0" />
                            )}
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col">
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
                            {!hideContextLabels && (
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
                            )}
                            {/* Mobile-only price – collapses at sm+ where the dedicated price column is shown */}
                            <div className="mt-1.5 sm:hidden">
                                <PriceTag
                                    amount={stripFromPrefix(displayPriceText, t)}
                                    from={showFromIndicator}
                                    size="sm"
                                    align="start"
                                    tooltipCopy={null}
                                    t={t}
                                />
                            </div>
                        </div>
                        {/* Right chevron – mobile only; mirrors left chevron at the same vertical centre.
                            Hidden at sm+ because the price column <td> renders it there instead. */}
                        <span
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full sm:hidden"
                            aria-hidden
                        >
                            {hasExpandableDetails ? (
                                <ExpandChevron
                                    expanded={expanded}
                                    direction="down"
                                    colorValue={color.plumDeep}
                                    className="h-full w-full rounded-full [@media(hover:none)_and_(pointer:coarse)]:bg-[rgba(119,82,98,0.08)] [@media(hover:none)_and_(pointer:coarse)]:ring-1 [@media(hover:none)_and_(pointer:coarse)]:ring-[rgba(119,82,98,0.16)]"
                                    iconClassName="h-4 w-4 sm:h-3.5 sm:w-3.5"
                                />
                            ) : (
                                <span className="h-3.5 w-3.5 opacity-0" />
                            )}
                        </span>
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
                    <div className="flex items-center justify-end gap-3">
                        <PriceTag
                            amount={stripFromPrefix(displayPriceText, t)}
                            from={showFromIndicator}
                            size="sm"
                            align="end"
                            tooltipCopy={null}
                            t={t}
                        />
                        {hasExpandableDetails ? (
                            <span
                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                                aria-hidden
                            >
                                <ExpandChevron
                                    expanded={expanded}
                                    direction="down"
                                    colorValue={color.plumDeep}
                                    className="h-full w-full rounded-full [@media(hover:none)_and_(pointer:coarse)]:bg-[rgba(119,82,98,0.08)] [@media(hover:none)_and_(pointer:coarse)]:ring-1 [@media(hover:none)_and_(pointer:coarse)]:ring-[rgba(119,82,98,0.16)]"
                                    iconClassName="h-4 w-4 sm:h-3.5 sm:w-3.5"
                                />
                            </span>
                        ) : null}
                    </div>
                </td>
            </tr>

            {/* Expanded doctor-breakdown row — premium glass styling */}
            {expanded && hasExpandableDetails ? (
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
            ) : null}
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
            <UserIcon
                style={{ width: size * 0.5, height: size * 0.5, color: color.plumDeep }}
                aria-hidden
            />
        </span>
    );
}
