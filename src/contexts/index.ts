/**
 * React Contexts
 *
 * Collection of context providers for the AMC platform.
 */

// Loading Overlay Context
export {
    LoadingOverlayProvider,
    useLoadingOverlay,
    default as LoadingOverlayProviderDefault,
} from './LoadingOverlayContext';
export type {
    LoadingTrigger,
    LoadingOverlayContextValue,
    LoadingOverlayProviderProps,
} from './LoadingOverlayContext';
