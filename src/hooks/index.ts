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
