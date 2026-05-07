import type { DisplayCurrency } from '@/lib/currency';
import type { ManagedTaxonomyLocaleLabels } from '@/lib/pricing/taxonomyTranslation';
import type { PriceItem, PricingDoctor } from '@/services/api';

export interface DoctorPrice {
    staffId: number | null;
    staffName: string;
    formattedPrice: string;
    pricePln: number;
    priceRangeMinPln: number;
    priceRangeMaxPln: number;
    /** Converted minimum price in the selected display currency (mirrors priceRangeMinPln when currency is PLN). */
    priceRangeMin: number;
    /** Converted maximum price in the selected display currency (mirrors priceRangeMaxPln when currency is PLN). */
    priceRangeMax: number;
    currency: DisplayCurrency;
    description: string | null;
    showFromIndicator?: boolean;
}

export interface UnifiedProcedureRow {
    id: number;
    slug: string | null;
    name: string;
    subcategory: string | null;
    subcategoryCanonical?: string | null;
    subcategoryLabels?: ManagedTaxonomyLocaleLabels | null;
    shortDescription: string | null;
    description: string | null;
    additionalFields: Record<string, string> | null;
    additionalCosts: PriceItem['additionalCosts'];
    durationMinutes: number | null;
    exactPrice: number | null;
    priceRangeMin: number | null;
    priceRangeMax: number | null;
    displayPrice: string;
    displayPricePln: number;
    doctorPrices: DoctorPrice[];
    raw: PriceItem;
    duplicateCount: number;
}

function normalizeProcedureKey(item: PriceItem): string {
    const slug = item.slug?.trim().toLowerCase();
    if (slug) {
        return `slug:${slug}`;
    }

    const normalizedName = item.name.trim().toLowerCase().replace(/\s+/g, ' ');
    return `name:${normalizedName}`;
}

function extractDoctorPrices(item: PriceItem, allDoctors: PricingDoctor[]): DoctorPrice[] {
    const available = item.availablePrices ?? [];
    const doctorPrices: DoctorPrice[] = [];

    for (const ap of available) {
        if (ap.staffNames.length > 0) {
            for (const staffName of ap.staffNames) {
                const doctor = allDoctors.find((d) => d.name === staffName);
                const minPln = ap.priceRangeMinPln ?? ap.pricePln;
                const maxPln = ap.priceRangeMaxPln ?? ap.pricePln;
                doctorPrices.push({
                    staffId: doctor?.id ?? null,
                    staffName,
                    formattedPrice: ap.price,
                    pricePln: ap.pricePln,
                    priceRangeMinPln: minPln,
                    priceRangeMaxPln: maxPln,
                    priceRangeMin: ap.priceRangeMin ?? minPln,
                    priceRangeMax: ap.priceRangeMax ?? maxPln,
                    currency: ap.currency as DisplayCurrency,
                    description: ap.description,
                    showFromIndicator: Boolean(ap.showFromIndicator),
                });
            }
            continue;
        }

        if (available.length === 1) {
            const minPln = ap.priceRangeMinPln ?? ap.pricePln;
            const maxPln = ap.priceRangeMaxPln ?? ap.pricePln;
            doctorPrices.push({
                staffId: item.staffId ?? null,
                staffName: item.staffName ?? '',
                formattedPrice: ap.price,
                pricePln: ap.pricePln,
                priceRangeMinPln: minPln,
                priceRangeMaxPln: maxPln,
                priceRangeMin: ap.priceRangeMin ?? minPln,
                priceRangeMax: ap.priceRangeMax ?? maxPln,
                currency: ap.currency as DisplayCurrency,
                description: ap.description,
                showFromIndicator: Boolean(ap.showFromIndicator),
            });
        }
    }

    return doctorPrices;
}

function doctorPriceDedupKey(doctorPrice: DoctorPrice): string {
    const normalizedName = doctorPrice.staffName.trim().toLowerCase();
    const staffKey =
        doctorPrice.staffId != null ? `id:${doctorPrice.staffId}` : `name:${normalizedName}`;
    return `${staffKey}::${doctorPrice.priceRangeMinPln}::${doctorPrice.priceRangeMaxPln}::${doctorPrice.currency}`;
}

function dedupeAndSortDoctorPrices(doctorPrices: DoctorPrice[]): DoctorPrice[] {
    const seen = new Set<string>();
    const deduped: DoctorPrice[] = [];

    for (const doctorPrice of doctorPrices) {
        const key = doctorPriceDedupKey(doctorPrice);
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        deduped.push(doctorPrice);
    }

    return deduped.sort((a, b) => a.pricePln - b.pricePln);
}

function additionalCostDedupKey(cost: NonNullable<PriceItem['additionalCosts']>[number]): string {
    const label = cost.label.trim().toLowerCase();
    const mode = cost.amountMode === 'range' ? 'range' : 'exact';
    const min = typeof cost.amountMinPln === 'number' ? cost.amountMinPln : cost.amountPln;
    const max = typeof cost.amountMaxPln === 'number' ? cost.amountMaxPln : cost.amountPln;
    return `${label}::${mode}::${min}::${max}`;
}

function mergeAdditionalCosts(
    left: PriceItem['additionalCosts'],
    right: PriceItem['additionalCosts']
): PriceItem['additionalCosts'] {
    const merged = [...(left ?? []), ...(right ?? [])];
    if (merged.length === 0) {
        return null;
    }

    const deduped: NonNullable<PriceItem['additionalCosts']> = [];
    const seen = new Set<string>();

    for (const cost of merged) {
        const key = additionalCostDedupKey(cost);
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        deduped.push(cost);
    }

    return deduped;
}

function buildBaseUnifiedProcedureRow(
    item: PriceItem,
    allDoctors: PricingDoctor[]
): UnifiedProcedureRow {
    const doctorPrices = dedupeAndSortDoctorPrices(extractDoctorPrices(item, allDoctors));
    const lowestPln = doctorPrices[0]?.pricePln ?? item.pricePln ?? 0;
    const lowestFormatted = doctorPrices[0]?.formattedPrice ?? item.price;

    return {
        id: item.id,
        slug: item.slug ?? null,
        name: item.name,
        subcategory: item.subcategory ?? null,
        subcategoryCanonical: item.subcategoryCanonical ?? null,
        subcategoryLabels: item.subcategoryLabels ?? null,
        shortDescription: item.shortDescription ?? null,
        description: item.description ?? null,
        additionalFields: item.additionalFields ?? null,
        additionalCosts: item.additionalCosts ?? null,
        durationMinutes: item.durationMinutes ?? null,
        exactPrice: item.exactPrice ?? null,
        priceRangeMin: item.priceRangeMin ?? null,
        priceRangeMax: item.priceRangeMax ?? null,
        displayPrice: lowestFormatted,
        displayPricePln: lowestPln,
        doctorPrices,
        raw: item,
        duplicateCount: 1,
    };
}

export function groupDuplicateProcedures(
    items: PriceItem[],
    allDoctors: PricingDoctor[]
): UnifiedProcedureRow[] {
    const grouped = new Map<string, UnifiedProcedureRow>();

    for (const item of items) {
        const procedureKey = normalizeProcedureKey(item);
        const nextRow = buildBaseUnifiedProcedureRow(item, allDoctors);
        const currentRow = grouped.get(procedureKey);

        if (!currentRow) {
            grouped.set(procedureKey, nextRow);
            continue;
        }

        const mergedDoctorPrices = dedupeAndSortDoctorPrices([
            ...currentRow.doctorPrices,
            ...nextRow.doctorPrices,
        ]);
        const lowestMergedPln = mergedDoctorPrices[0]?.pricePln ?? nextRow.displayPricePln;
        const lowestMergedFormatted = mergedDoctorPrices[0]?.formattedPrice ?? nextRow.displayPrice;

        grouped.set(procedureKey, {
            ...currentRow,
            subcategory: currentRow.subcategory ?? nextRow.subcategory,
            subcategoryCanonical: currentRow.subcategoryCanonical ?? nextRow.subcategoryCanonical,
            subcategoryLabels: currentRow.subcategoryLabels ?? nextRow.subcategoryLabels,
            shortDescription: currentRow.shortDescription ?? nextRow.shortDescription,
            description: currentRow.description ?? nextRow.description,
            additionalFields: currentRow.additionalFields ?? nextRow.additionalFields,
            additionalCosts: mergeAdditionalCosts(
                currentRow.additionalCosts,
                nextRow.additionalCosts
            ),
            durationMinutes: currentRow.durationMinutes ?? nextRow.durationMinutes,
            exactPrice: currentRow.exactPrice ?? nextRow.exactPrice,
            priceRangeMin: currentRow.priceRangeMin ?? nextRow.priceRangeMin,
            priceRangeMax: currentRow.priceRangeMax ?? nextRow.priceRangeMax,
            displayPrice: lowestMergedFormatted,
            displayPricePln: lowestMergedPln,
            doctorPrices: mergedDoctorPrices,
            duplicateCount: currentRow.duplicateCount + 1,
        });
    }

    return Array.from(grouped.values());
}
