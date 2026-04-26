'use client';

import { useEffect, useState, useCallback, useRef, useMemo } from 'react';

// =============================================================================
// TYPES
// =============================================================================

export type LoadState = 'idle' | 'loading' | 'interactive' | 'complete' | 'error';

export interface PageLoadProgress {
    /** Current loading state */
    state: LoadState;
    /** Loading progress percentage (0-100) */
    progress: number;
    /** Whether the page is fully loaded */
    isComplete: boolean;
    /** Whether an error occurred during loading */
    hasError: boolean;
    /** Error message if loading failed */
    errorMessage: string | null;
    /** Time elapsed since loading started (ms) */
    elapsedTime: number;
    /** Number of assets detected */
    totalAssets: number;
    /** Number of assets loaded */
    loadedAssets: number;
    /** DOM readiness state */
    domReady: boolean;
    /** Critical resources loaded */
    criticalResourcesLoaded: boolean;
}

export interface UsePageLoadOptions {
    /** Assets to wait for before considering page loaded */
    criticalAssets?: string[];
    /** CSS selectors for elements that must be present */
    requiredElements?: string[];
    /** Whether to wait for fonts to load */
    waitForFonts?: boolean;
    /** Whether to wait for images to load */
    waitForImages?: boolean;
    /** Timeout duration in milliseconds */
    timeout?: number;
    /** Callback when loading completes */
    onComplete?: () => void;
    /** Callback on timeout */
    onTimeout?: () => void;
    /** Callback on error */
    onError?: (error: Error) => void;
    /** Key for forcing re-trigger (internal use) */
    key?: string;
}

// =============================================================================
// CONSTANTS
// =============================================================================

const DEFAULT_OPTIONS: Required<UsePageLoadOptions> = {
    criticalAssets: [],
    requiredElements: [],
    waitForFonts: true,
    waitForImages: true,
    timeout: 30000,
    onComplete: () => {},
    onTimeout: () => {},
    onError: () => {},
    key: '',
};

// =============================================================================
// UTILITY FUNCTIONS
// =============================================================================

/**
 * Checks if all fonts have loaded
 */
async function checkFontsLoaded(): Promise<boolean> {
    if (typeof document === 'undefined' || !('fonts' in document)) {
        return true;
    }
    try {
        await document.fonts.ready;
        return true;
    } catch {
        return false;
    }
}

/**
 * Waits for a specific image to load
 */
function waitForImage(img: HTMLImageElement, timeout: number): Promise<void> {
    return new Promise((resolve, reject) => {
        if (img.complete && img.naturalWidth > 0 && img.naturalHeight > 0) {
            resolve();
            return;
        }

        if (img.complete && (img.naturalWidth === 0 || img.naturalHeight === 0)) {
            reject(new Error(`Failed to load image: ${img.src}`));
            return;
        }

        const timeoutId = setTimeout(() => {
            cleanup();
            reject(new Error(`Timed out waiting for image: ${img.src}`));
        }, timeout);

        const handleLoad = () => {
            cleanup();
            resolve();
        };

        const handleError = () => {
            cleanup();
            reject(new Error(`Failed to load image: ${img.src}`));
        };

        const cleanup = () => {
            clearTimeout(timeoutId);
            img.removeEventListener('load', handleLoad);
            img.removeEventListener('error', handleError);
        };

        img.addEventListener('load', handleLoad);
        img.addEventListener('error', handleError);
    });
}

/**
 * Uses IntersectionObserver to detect in-viewport images without forced layout reads.
 */
function detectVisibleImages(images: HTMLImageElement[], timeoutMs = 180): Promise<Set<HTMLImageElement>> {
    return new Promise((resolve) => {
        if (typeof window === 'undefined' || !('IntersectionObserver' in window) || images.length === 0) {
            resolve(new Set());
            return;
        }

        const visible = new Set<HTMLImageElement>();
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (entry.isIntersecting) {
                        visible.add(entry.target as HTMLImageElement);
                    }
                }
            },
            { root: null, rootMargin: '200px 0px', threshold: 0.01 }
        );

        for (const img of images) {
            observer.observe(img);
        }

        const finish = () => {
            observer.disconnect();
            resolve(visible);
        };

        window.setTimeout(finish, timeoutMs);
    });
}

/**
 * Waits for a specific element to appear in the DOM
 */
function waitForElement(selector: string, timeout: number): Promise<Element> {
    return new Promise((resolve, reject) => {
        const element = document.querySelector(selector);
        if (element) {
            resolve(element);
            return;
        }

        const observer = new MutationObserver(() => {
            const element = document.querySelector(selector);
            if (element) {
                observer.disconnect();
                resolve(element);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true,
        });

        setTimeout(() => {
            observer.disconnect();
            reject(new Error(`Timeout waiting for element: ${selector}`));
        }, timeout);
    });
}

/**
 * Waits for critical assets to load
 */
async function waitForAssets(assetUrls: string[], timeout: number): Promise<void> {
    const promises = assetUrls.map((url) => {
        return new Promise<void>((resolve) => {
            const extension = url.split('.').pop()?.toLowerCase();

            if (extension === 'css') {
                // Check if stylesheet is already loaded
                const links = document.querySelectorAll('link[rel="stylesheet"]');
                const isLoaded = Array.from(links).some((link) =>
                    link.getAttribute('href')?.includes(url)
                );
                if (isLoaded) {
                    resolve();
                    return;
                }
            }

            // For other assets, just resolve after a short delay
            // (Modern browsers load these with preload/link tags)
            setTimeout(resolve, 100);
        });
    });

    await Promise.race([
        Promise.all(promises),
        new Promise<void>((_, reject) =>
            setTimeout(() => reject(new Error('Asset loading timeout')), timeout)
        ),
    ]);
}

// =============================================================================
// MAIN HOOK
// =============================================================================

export function usePageLoad(options: UsePageLoadOptions = {}): PageLoadProgress {
    const opts = useMemo(() => ({ ...DEFAULT_OPTIONS, ...options }), [options]);

    const [state, setState] = useState<LoadState>('idle');
    const [progress, setProgress] = useState(0);
    const [isComplete, setIsComplete] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [elapsedTime, setElapsedTime] = useState(0);
    const [totalAssets, setTotalAssets] = useState(0);
    const [loadedAssets, setLoadedAssets] = useState(0);
    const [domReady, setDomReady] = useState(false);
    const [criticalResourcesLoaded, setCriticalResourcesLoaded] = useState(false);

    const startTimeRef = useRef<number>(Date.now());
    const progressIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const elapsedIntervalRef = useRef<NodeJS.Timeout | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    // Calculate current progress based on various factors
    const calculateProgress = useCallback(() => {
        const factors: number[] = [];

        // DOM readiness (25%)
        factors.push(domReady ? 25 : 0);

        // Document readyState (25%)
        if (typeof document !== 'undefined') {
            factors.push(
                document.readyState === 'complete'
                    ? 25
                    : document.readyState === 'interactive'
                      ? 15
                      : 0
            );
        }

        // Assets loaded (30%)
        const assetProgress = totalAssets > 0 ? (loadedAssets / totalAssets) * 30 : 0;
        factors.push(assetProgress);

        // Critical resources (20%)
        factors.push(criticalResourcesLoaded ? 20 : 0);

        const totalProgress = Math.min(100, Math.round(factors.reduce((a, b) => a + b, 0)));
        return totalProgress;
    }, [domReady, totalAssets, loadedAssets, criticalResourcesLoaded]);

    // Update progress
    useEffect(() => {
        const newProgress = calculateProgress();
        setProgress(newProgress);

        if (newProgress >= 100 && !isComplete && state !== 'error') {
            setState('complete');
            setIsComplete(true);
            opts.onComplete();
        }
    }, [calculateProgress, isComplete, state, opts]);

    // Initialize loading
    useEffect(() => {
        if (typeof window === 'undefined') return;

        abortControllerRef.current = new AbortController();
        const { signal } = abortControllerRef.current;

        const initLoad = async () => {
            try {
                setState('loading');
                startTimeRef.current = Date.now();

                // Start elapsed time counter
                elapsedIntervalRef.current = setInterval(() => {
                    if (!signal.aborted) {
                        setElapsedTime(Date.now() - startTimeRef.current);
                    }
                }, 100);

                // Start progress simulation
                progressIntervalRef.current = setInterval(() => {
                    if (!signal.aborted) {
                        setProgress((prev) => {
                            // Simulate progress until real progress catches up
                            if (prev < 90) {
                                return Math.min(90, prev + Math.random() * 5);
                            }
                            return prev;
                        });
                    }
                }, 200);

                // Wait for DOM to be interactive
                if (document.readyState === 'loading') {
                    await new Promise<void>((resolve) => {
                        const handler = () => {
                            if (document.readyState !== 'loading') {
                                document.removeEventListener('readystatechange', handler);
                                resolve();
                            }
                        };
                        document.addEventListener('readystatechange', handler);
                        if (document.readyState !== 'loading') {
                            document.removeEventListener('readystatechange', handler);
                            resolve();
                        }
                    });
                }
                setDomReady(true);

                // Wait for required elements
                if (opts.requiredElements.length > 0) {
                    await Promise.all(
                        opts.requiredElements.map((selector) =>
                            waitForElement(selector, opts.timeout / 2)
                        )
                    );
                }

                // Count and wait for images
                if (opts.waitForImages) {
                    const images = Array.from(
                        document.querySelectorAll('img')
                    ) as HTMLImageElement[];
                    const lazyPendingImages = images.filter(
                        (img) => img.loading === 'lazy' && !img.complete && img.fetchPriority !== 'high'
                    );
                    const visibleLazyImages = await detectVisibleImages(lazyPendingImages);
                    const trackableImages = images.filter((img) => {
                        const isLazy = img.loading === 'lazy';
                        const isHighPriority = img.fetchPriority === 'high';
                        const isVisibleLazy = visibleLazyImages.has(img);

                        return !isLazy || img.complete || isVisibleLazy || isHighPriority;
                    });

                    setTotalAssets((prev) => prev + trackableImages.length);

                    const perImageTimeout = Math.max(
                        1000,
                        Math.min(5000, Math.floor(opts.timeout / 2))
                    );

                    await Promise.all(
                        trackableImages.map(async (img) => {
                            try {
                                await waitForImage(img, perImageTimeout);
                                setLoadedAssets((prev) => prev + 1);
                            } catch {
                                // Continue even if an image fails
                            }
                        })
                    );
                }

                // Wait for fonts
                if (opts.waitForFonts) {
                    await checkFontsLoaded();
                }

                // Wait for critical assets
                if (opts.criticalAssets.length > 0) {
                    await waitForAssets(opts.criticalAssets, opts.timeout);
                }

                // Wait for document to be complete
                if (document.readyState !== 'complete') {
                    await new Promise<void>((resolve) => {
                        const handler = () => {
                            if (document.readyState === 'complete') {
                                document.removeEventListener('readystatechange', handler);
                                resolve();
                            }
                        };
                        document.addEventListener('readystatechange', handler);
                    });
                }

                setCriticalResourcesLoaded(true);

                // Final progress update
                setProgress(100);
                setState('complete');
                setIsComplete(true);

                // Cleanup intervals
                if (progressIntervalRef.current) {
                    clearInterval(progressIntervalRef.current);
                }
                if (elapsedIntervalRef.current) {
                    clearInterval(elapsedIntervalRef.current);
                }

                if (!signal.aborted) {
                    opts.onComplete();
                }
            } catch (error) {
                if (signal.aborted) return;

                setState('error');
                setHasError(true);
                setErrorMessage(error instanceof Error ? error.message : 'Unknown error');
                opts.onError?.(error instanceof Error ? error : new Error('Unknown error'));
            }
        };

        // Set timeout
        const timeoutId = setTimeout(() => {
            if (!isComplete && !hasError) {
                opts.onTimeout();
            }
        }, opts.timeout);

        initLoad();

        return () => {
            abortControllerRef.current?.abort();
            clearTimeout(timeoutId);
            if (progressIntervalRef.current) {
                clearInterval(progressIntervalRef.current);
            }
            if (elapsedIntervalRef.current) {
                clearInterval(elapsedIntervalRef.current);
            }
        };
    }, [opts, isComplete, hasError]);

    return {
        state,
        progress,
        isComplete,
        hasError,
        errorMessage,
        elapsedTime,
        totalAssets,
        loadedAssets,
        domReady,
        criticalResourcesLoaded,
    };
}

// =============================================================================
// SPECIALIZED HOOKS
// =============================================================================

/**
 * Hook for tracking initial page load only
 */
export function useInitialPageLoad(options: UsePageLoadOptions = {}): PageLoadProgress {
    const [hasRun, setHasRun] = useState(false);

    useEffect(() => {
        setHasRun(true);
    }, []);

    const loadState = usePageLoad(hasRun ? options : {});

    return loadState;
}

/**
 * Hook for tracking navigation between pages (Next.js)
 */
export function useNavigationLoad(
    isNavigating: boolean,
    options: UsePageLoadOptions = {}
): PageLoadProgress {
    const [key, setKey] = useState(0);

    useEffect(() => {
        if (isNavigating) {
            setKey((prev) => prev + 1);
        }
    }, [isNavigating]);

    // Reset options with unique key to trigger new load
    const loadState = usePageLoad(
        isNavigating ? { ...options, key: String(key) } : { key: String(key) }
    );

    return {
        ...loadState,
        isComplete: !isNavigating || loadState.isComplete,
        state: isNavigating ? loadState.state : 'idle',
    };
}

export default usePageLoad;
