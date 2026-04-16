export const UNIFIED_PROCEDURE_SEARCH_BAR = {
    ids: {
        priceList: 'unified-price-list-search',
        procedures: 'unified-procedures-search',
    },
    i18n: {
        labelKey: 'pricing.searchLabel',
        labelFallback: 'Search procedures',
        placeholderKey: 'pricing.searchPlaceholder',
        placeholderFallback: 'Type to filter...',
        clearSearchKey: 'pricing.clearSearch',
        clearSearchFallback: 'Clear search',
    },
    layout: {
        proceduresPanelClassName:
            'grid grid-cols-1 gap-4 px-4 py-4 min-[390px]:px-5 sm:px-6 sm:py-5 lg:px-8',
        proceduresSearchClassName: 'w-full',
    },
} as const;
