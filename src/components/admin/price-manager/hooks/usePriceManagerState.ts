import { useMemo } from 'react';
import type { PriceManagerEntry, Procedure } from '../../../../services/adminApi';

type BulkPriceRow = { id: number; price: number; name: string };

type UsePriceManagerStateParams = {
    allPriceEntriesForSelection: PriceManagerEntry[];
    selectedExistingEntryId: number | null;
    entries: PriceManagerEntry[];
    procedures: Procedure[];
    bulkPrices: BulkPriceRow[];
    bulkScrollTop: number;
    bulkRowHeight: number;
    bulkOverscan: number;
    bulkContainerHeight: number;
};

export function usePriceManagerState({
    allPriceEntriesForSelection,
    selectedExistingEntryId,
    entries,
    procedures,
    bulkPrices,
    bulkScrollTop,
    bulkRowHeight,
    bulkOverscan,
    bulkContainerHeight,
}: UsePriceManagerStateParams) {
    const selectedExistingEntry = useMemo(
        () =>
            selectedExistingEntryId != null
                ? allPriceEntriesForSelection.find((entry) => entry.id === selectedExistingEntryId)
                : null,
        [allPriceEntriesForSelection, selectedExistingEntryId]
    );

    const groupedEntries = useMemo(
        () =>
            entries.reduce(
                (acc, entry) => {
                    const category = entry.category || 'Inne';
                    if (!acc[category]) {
                        acc[category] = [];
                    }
                    acc[category].push(entry);
                    return acc;
                },
                {} as Record<string, PriceManagerEntry[]>
            ),
        [entries]
    );

    const pricingHealth = useMemo(() => {
        const total = procedures.length;
        if (total === 0) {
            return {
                total: 0,
                missingConfig: 0,
                missingTax: 0,
                missingCost: 0,
                missingPromotions: 0,
                fullyConfigured: 0,
                coveragePercent: 0,
            };
        }

        let missingConfig = 0;
        let missingTax = 0;
        let missingCost = 0;
        let missingPromotions = 0;
        let fullyConfigured = 0;

        for (const procedure of procedures) {
            const config = procedure.pricing_config;
            if (!config) {
                missingConfig += 1;
                missingTax += 1;
                missingCost += 1;
                missingPromotions += 1;
                continue;
            }

            const taxEnabled = config.advanced?.tax?.enabled === true;
            const hasCost =
                (config.advanced?.cost?.baseCostPln ?? 0) > 0 ||
                (config.advanced?.cost?.overheadCostPln ?? 0) > 0;
            const hasPromotions = (config.advanced?.promotions?.length ?? 0) > 0;

            if (!taxEnabled) missingTax += 1;
            if (!hasCost) missingCost += 1;
            if (!hasPromotions) missingPromotions += 1;

            if (taxEnabled && hasCost && hasPromotions) {
                fullyConfigured += 1;
            }
        }

        return {
            total,
            missingConfig,
            missingTax,
            missingCost,
            missingPromotions,
            fullyConfigured,
            coveragePercent: Math.round((fullyConfigured / total) * 100),
        };
    }, [procedures]);

    const bulkVirtualWindow = useMemo(() => {
        const startIndex = Math.max(0, Math.floor(bulkScrollTop / bulkRowHeight) - bulkOverscan);
        const visibleCount = Math.ceil(bulkContainerHeight / bulkRowHeight) + bulkOverscan * 2;
        const endIndex = Math.min(bulkPrices.length, startIndex + visibleCount);
        return {
            startIndex,
            endIndex,
            items: bulkPrices.slice(startIndex, endIndex),
            topSpacerHeight: startIndex * bulkRowHeight,
            bottomSpacerHeight: Math.max(0, (bulkPrices.length - endIndex) * bulkRowHeight),
        };
    }, [bulkPrices, bulkScrollTop, bulkRowHeight, bulkOverscan, bulkContainerHeight]);

    return {
        selectedExistingEntry,
        groupedEntries,
        pricingHealth,
        bulkVirtualWindow,
    };
}
