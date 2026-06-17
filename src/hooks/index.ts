/**
 * Custom React Hooks
 *
 * Collection of reusable hooks for the AMC platform.
 */

// Loading hooks
export {
    usePageLoad,
    useInitialPageLoad,
    useNavigationLoad,
    default as usePageLoadDefault,
} from './usePageLoad';
export type { LoadState, PageLoadProgress, UsePageLoadOptions } from './usePageLoad';

// Optimized hooks for token reduction
export { useOptimizedCurrency } from './useOptimizedCurrency';
export { useLiveRefresh } from './useLiveRefresh';
export { useOptimizedBoolean, useOptimizedSet, useOptimizedCounter } from './useOptimizedState';
export { useDataFetching, usePaginatedFetching } from './useDataFetching';
