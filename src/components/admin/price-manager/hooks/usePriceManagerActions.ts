import { useCallback, type Dispatch, type SetStateAction } from 'react';

type BulkPriceRow = { id: number; price: number; name: string };

type UsePriceManagerActionsParams = {
    setSelectedIds: Dispatch<SetStateAction<Set<number>>>;
    setCollapsedCategories: Dispatch<SetStateAction<Set<string>>>;
    setBulkPrices: Dispatch<SetStateAction<BulkPriceRow[]>>;
};

export function usePriceManagerActions({
    setSelectedIds,
    setCollapsedCategories,
    setBulkPrices,
}: UsePriceManagerActionsParams) {
    const toggleSelection = useCallback(
        (id: number) => {
            setSelectedIds((previous) => {
                const next = new Set(previous);
                if (next.has(id)) next.delete(id);
                else next.add(id);
                return next;
            });
        },
        [setSelectedIds]
    );

    const toggleCategory = useCallback(
        (category: string) => {
            setCollapsedCategories((previous) => {
                const next = new Set(previous);
                if (next.has(category)) next.delete(category);
                else next.add(category);
                return next;
            });
        },
        [setCollapsedCategories]
    );

    const handleBulkPriceChange = useCallback(
        (id: number, newPrice: number) => {
            setBulkPrices((previous) =>
                previous.map((item) => (item.id === id ? { ...item, price: newPrice } : item))
            );
        },
        [setBulkPrices]
    );

    return {
        toggleSelection,
        toggleCategory,
        handleBulkPriceChange,
    };
}
