'use client';

import React, {
    createContext,
    useContext,
    useState,
    useCallback,
    useMemo,
    useEffect,
    useRef,
    type ReactNode,
} from 'react';
import {
    PremiumLoadingOverlay,
    type LoadingOverlayConfig,
} from '@/components/loading/PremiumLoadingOverlay';
import { usePageLoad, type UsePageLoadOptions } from '@/hooks/usePageLoad';
import { isReloadShortcut, shouldShowOverlayForAnchorNavigation } from '@/lib/navigationOverlay';

// =============================================================================
// TYPES
// =============================================================================

export type LoadingTrigger = 'initial' | 'navigation' | 'manual' | 'none';

export interface LoadingOverlayContextValue {
    /** Whether the overlay is currently visible */
    isVisible: boolean;
    /** Current loading progress (0-100) */
    progress: number;
    /** Current loading state */
    state: 'idle' | 'loading' | 'complete' | 'error';
    /** Show the loading overlay */
    show: (trigger?: LoadingTrigger) => void;
    /** Hide the loading overlay */
    hide: () => void;
    /** Update loading progress */
    setProgress: (progress: number) => void;
    /** Update configuration */
    updateConfig: (config: Partial<LoadingOverlayConfig>) => void;
    /** Current configuration */
    config: LoadingOverlayConfig;
    /** Set loading text */
    setLoadingText: (text: string) => void;
    /** Set sub text */
    setSubText: (text: string) => void;
    /** Trigger navigation loading */
    triggerNavigation: () => void;
    /** Whether navigation is in progress */
    isNavigating: boolean;
}

export interface LoadingOverlayProviderProps {
    children: ReactNode;
    /** Default configuration */
    defaultConfig?: Partial<LoadingOverlayConfig>;
    /** Whether to enable on initial page load */
    enableOnInitialLoad?: boolean;
    /** Whether to enable on navigation */
    enableOnNavigation?: boolean;
    /** Minimum display duration in milliseconds */
    minDisplayDuration?: number;
    /** Page load options */
    pageLoadOptions?: UsePageLoadOptions;
    /** Whether to respect reduced motion preference */
    respectReducedMotion?: boolean;
}

// =============================================================================
// CONTEXT
// =============================================================================

const LoadingOverlayContext = createContext<LoadingOverlayContextValue | null>(null);
const EMPTY_PAGE_LOAD_OPTIONS: UsePageLoadOptions = {};

export const useLoadingOverlay = (): LoadingOverlayContextValue => {
    const context = useContext(LoadingOverlayContext);
    if (!context) {
        throw new Error('useLoadingOverlay must be used within LoadingOverlayProvider');
    }
    return context;
};

// =============================================================================
// PROVIDER
// =============================================================================

export function LoadingOverlayProvider({
    children,
    defaultConfig = {},
    enableOnInitialLoad = true,
    enableOnNavigation = true,
    minDisplayDuration = 800,
    pageLoadOptions = EMPTY_PAGE_LOAD_OPTIONS,
    respectReducedMotion = true,
}: LoadingOverlayProviderProps) {
    // State
    const [isVisible, setIsVisible] = useState(false);
    const [progress, setProgressState] = useState(0);
    const [config, setConfig] = useState<LoadingOverlayConfig>({
        minDisplayDuration,
        timeoutDuration: 30000,
        animationVariant: 'ripple',
        progressStyle: 'circular',
        showBranding: true,
        blurBackground: true,
        preventInteraction: true,
        fadeDuration: 600,
        loadingText: 'Preparing your experience',
        subText: 'Art Medical Center',
        respectReducedMotion,
        ...defaultConfig,
    });
    const [loadingText, setLoadingText] = useState(config.loadingText);
    const [subText, setSubTextState] = useState(config.subText);
    const [currentTrigger, setCurrentTrigger] = useState<LoadingTrigger>('none');
    const [isNavigating, setIsNavigating] = useState(false);
    const [initialLoadComplete, setInitialLoadComplete] = useState(() => !enableOnInitialLoad);
    const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const handleInitialLoadComplete = useCallback(() => {
        setInitialLoadComplete(true);
        setIsVisible(false);
        pageLoadOptions?.onComplete?.();
    }, [pageLoadOptions]);

    const handleInitialLoadTimeout = useCallback(() => {
        setInitialLoadComplete(true);
        setIsVisible(false);
        pageLoadOptions?.onTimeout?.();
    }, [pageLoadOptions]);

    const initialLoadTrackingOptions = useMemo<UsePageLoadOptions>(() => {
        if (!enableOnInitialLoad || initialLoadComplete) {
            return EMPTY_PAGE_LOAD_OPTIONS;
        }

        return {
            ...pageLoadOptions,
            onComplete: handleInitialLoadComplete,
            onTimeout: handleInitialLoadTimeout,
        };
    }, [
        enableOnInitialLoad,
        initialLoadComplete,
        pageLoadOptions,
        handleInitialLoadComplete,
        handleInitialLoadTimeout,
    ]);

    // Page load tracking for initial load
    const pageLoadState = usePageLoad(initialLoadTrackingOptions);

    // Handle initial load
    useEffect(() => {
        if (enableOnInitialLoad && !initialLoadComplete && typeof window !== 'undefined') {
            setIsVisible(true);
            setCurrentTrigger('initial');
        }
    }, [enableOnInitialLoad, initialLoadComplete]);

    // Update progress from page load state
    useEffect(() => {
        if (currentTrigger === 'initial') {
            setProgressState(pageLoadState.progress);
        }
    }, [pageLoadState.progress, currentTrigger]);

    useEffect(() => {
        if (!enableOnNavigation || !initialLoadComplete || typeof window === 'undefined') {
            return;
        }

        const showDocumentNavigationOverlay = () => {
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }

            setIsNavigating(true);
            setIsVisible(true);
            setCurrentTrigger('navigation');
            setProgressState(92);
        };

        const resetDocumentNavigationOverlay = () => {
            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
            }

            hideTimerRef.current = setTimeout(() => {
                setIsVisible(false);
                setIsNavigating(false);
                setCurrentTrigger('none');
                setProgressState(0);
                hideTimerRef.current = null;
            }, minDisplayDuration);
        };

        const handleDocumentClick = (event: MouseEvent) => {
            if (
                event.defaultPrevented ||
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const target = event.target;
            if (!(target instanceof Element)) {
                return;
            }

            const anchor = target.closest('a[href]');
            if (!anchor) {
                return;
            }

            const anchorElement = anchor as HTMLAnchorElement;

            if (
                shouldShowOverlayForAnchorNavigation(
                    {
                        href: anchorElement.href,
                        target: anchorElement.target,
                        download: anchorElement.download,
                        hasDownloadAttribute: anchorElement.hasAttribute('download'),
                    },
                    window.location
                )
            ) {
                showDocumentNavigationOverlay();
            }
        };

        const handleReloadKeydown = (event: KeyboardEvent) => {
            if (event.defaultPrevented || !isReloadShortcut(event)) {
                return;
            }

            showDocumentNavigationOverlay();
        };

        const handleBeforeUnload = () => {
            showDocumentNavigationOverlay();
        };

        const handlePageHide = () => {
            showDocumentNavigationOverlay();
        };

        const handlePageShow = () => {
            resetDocumentNavigationOverlay();
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                resetDocumentNavigationOverlay();
            }
        };

        document.addEventListener('click', handleDocumentClick, true);
        window.addEventListener('keydown', handleReloadKeydown, true);
        window.addEventListener('beforeunload', handleBeforeUnload);
        window.addEventListener('pagehide', handlePageHide);
        window.addEventListener('pageshow', handlePageShow);
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            document.removeEventListener('click', handleDocumentClick, true);
            window.removeEventListener('keydown', handleReloadKeydown, true);
            window.removeEventListener('beforeunload', handleBeforeUnload);
            window.removeEventListener('pagehide', handlePageHide);
            window.removeEventListener('pageshow', handlePageShow);
            document.removeEventListener('visibilitychange', handleVisibilityChange);

            if (hideTimerRef.current) {
                clearTimeout(hideTimerRef.current);
                hideTimerRef.current = null;
            }
        };
    }, [enableOnNavigation, initialLoadComplete, minDisplayDuration]);

    // Actions
    const show = useCallback((trigger: LoadingTrigger = 'manual') => {
        setIsVisible(true);
        setCurrentTrigger(trigger);
        setProgressState(0);
    }, []);

    const hide = useCallback(() => {
        setProgressState(100);
        // Small delay to show 100% before hiding
        setTimeout(() => {
            setIsVisible(false);
            setIsNavigating(false);
            setCurrentTrigger('none');
        }, 300);
    }, []);

    const setProgress = useCallback((newProgress: number) => {
        setProgressState(Math.min(100, Math.max(0, newProgress)));
    }, []);

    const updateConfig = useCallback((newConfig: Partial<LoadingOverlayConfig>) => {
        setConfig((prev) => ({ ...prev, ...newConfig }));
    }, []);

    const setLoadingTextCallback = useCallback((text: string) => {
        setLoadingText(text);
    }, []);

    const setSubTextCallback = useCallback((text: string) => {
        setSubTextState(text);
    }, []);

    const triggerNavigation = useCallback(() => {
        setIsNavigating(true);
        setIsVisible(true);
        setCurrentTrigger('navigation');
        setProgressState(92);
    }, []);

    // Determine current state
    const state: LoadingOverlayContextValue['state'] = useMemo(() => {
        if (!isVisible) return 'idle';
        if (progress >= 100) return 'complete';
        if (currentTrigger === 'initial' && pageLoadState.hasError) return 'error';
        return 'loading';
    }, [isVisible, progress, currentTrigger, pageLoadState.hasError]);

    // Current effective config
    const currentConfig = useMemo(
        () => ({
            ...config,
            loadingText,
            subText: subText,
        }),
        [config, loadingText, subText]
    );

    const contextValue = useMemo(
        () => ({
            isVisible,
            progress,
            state,
            show,
            hide,
            setProgress,
            updateConfig,
            config: currentConfig,
            setLoadingText: setLoadingTextCallback,
            setSubText: setSubTextCallback,
            triggerNavigation,
            isNavigating,
        }),
        [
            isVisible,
            progress,
            state,
            show,
            hide,
            setProgress,
            updateConfig,
            currentConfig,
            setLoadingTextCallback,
            setSubTextCallback,
            triggerNavigation,
            isNavigating,
        ]
    );

    return (
        <LoadingOverlayContext.Provider value={contextValue}>
            {children}
            <PremiumLoadingOverlay
                isVisible={isVisible}
                progress={progress}
                config={currentConfig}
                onDismiss={hide}
                onTimeout={() => {
                    hide();
                    pageLoadOptions?.onTimeout?.();
                }}
            />
        </LoadingOverlayContext.Provider>
    );
}

export default LoadingOverlayProvider;
