import type { DisplayCurrency } from '@/lib/currency';
import type { PriceItem, PricingDoctor } from '@/services/api';

export interface DoctorPrice {
    staffId: number | null;
    staffName: string;
    formattedPrice: string;
    pricePln: number;
    currency: DisplayCurrency;
    description: string | null;
}

export interface UnifiedProcedureRow {
    id: number;
    slug: string | null;
    name: string;
    description: string | null;
    durationMinutes: number | null;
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
                doctorPrices.push({
                    staffId: doctor?.id ?? null,
                    staffName,
                    formattedPrice: ap.price,
                    pricePln: ap.pricePln,
                    currency: ap.currency as DisplayCurrency,
                    description: ap.description,
                });
            }
            continue;
        }

        if (available.length === 1) {
            doctorPrices.push({
                staffId: item.staffId ?? null,
                staffName: item.staffName ?? '',
                formattedPrice: ap.price,
                pricePln: ap.pricePln,
                currency: ap.currency as DisplayCurrency,
                description: ap.description,
            });
        }
    }

    return doctorPrices;
}

function doctorPriceDedupKey(doctorPrice: DoctorPrice): string {
    const normalizedName = doctorPrice.staffName.trim().toLowerCase();
    const staffKey =
        doctorPrice.staffId != null ? `id:${doctorPrice.staffId}` : `name:${normalizedName}`;
    return `${staffKey}::${doctorPrice.pricePln}::${doctorPrice.currency}`;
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
        description: item.description ?? null,
        durationMinutes: item.durationMinutes ?? null,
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
            description: currentRow.description ?? nextRow.description,
            durationMinutes: currentRow.durationMinutes ?? nextRow.durationMinutes,
            displayPrice: lowestMergedFormatted,
            displayPricePln: lowestMergedPln,
            doctorPrices: mergedDoctorPrices,
            duplicateCount: currentRow.duplicateCount + 1,
        });
    }

    return Array.from(grouped.values());
}
