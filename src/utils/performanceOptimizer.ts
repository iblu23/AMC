// Extended Navigator interface to include experimental APIs
interface NavigatorExtended extends Navigator {
    deviceMemory?: number;
    connection?: {
        effectiveType: string;
        saveData: boolean;
    };
}

interface Asset {
    url: string;
    type: string;
}

type DebouncedFunction<T extends (...args: unknown[]) => unknown> = (
    ...args: Parameters<T>
) => void;
type ThrottledFunction<T extends (...args: unknown[]) => unknown> = (
    ...args: Parameters<T>
) => void;

export const performanceOptimizer = {
    shouldReduceMotion: (): boolean => {
        if (typeof window === 'undefined') return false;
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },

    isMobileDevice: (): boolean => {
        if (typeof window === 'undefined') return false;
        return window.innerWidth < 768;
    },

    hasLowMemory: (): boolean => {
        if (typeof navigator === 'undefined') return false;
        const nav = navigator as NavigatorExtended;
        if (!nav.deviceMemory) return false;
        return nav.deviceMemory < 4;
    },

    hasSlowConnection: (): boolean => {
        if (typeof navigator === 'undefined') return false;
        const nav = navigator as NavigatorExtended;
        if (!nav.connection) return false;
        const connection = nav.connection;
        return (
            connection.effectiveType === 'slow-2g' ||
            connection.effectiveType === '2g' ||
            connection.saveData === true
        );
    },

    shouldDisable3D: (): boolean => {
        return (
            performanceOptimizer.shouldReduceMotion() ||
            performanceOptimizer.hasLowMemory() ||
            performanceOptimizer.hasSlowConnection()
        );
    },

    getOptimizedParticleCount: (baseCount: number): number => {
        if (performanceOptimizer.isMobileDevice()) {
            return Math.floor(baseCount * 0.3);
        }
        if (performanceOptimizer.hasLowMemory()) {
            return Math.floor(baseCount * 0.5);
        }
        return baseCount;
    },

    getOptimizedGeometry: (baseSegments: number): number => {
        if (performanceOptimizer.isMobileDevice()) {
            return Math.floor(baseSegments * 0.5);
        }
        if (performanceOptimizer.hasLowMemory()) {
            return Math.floor(baseSegments * 0.7);
        }
        return baseSegments;
    },

    throttleFrameUpdates: (time: number, throttleFactor: number = 2): boolean => {
        if (performanceOptimizer.isMobileDevice()) {
            return Math.floor(time * 30) % throttleFactor === 0;
        }
        return true;
    },

    getCanvasConfig: (): {
        dpr: [number, number];
        antialias: boolean;
        powerPreference: string;
        alpha: boolean;
        stencil: boolean;
        depth: boolean;
        preserveDrawingBuffer: boolean;
    } => {
        const isMobile = performanceOptimizer.isMobileDevice();
        const hasLowMemory = performanceOptimizer.hasLowMemory();

        return {
            dpr: isMobile || hasLowMemory ? [1, 1.5] : [1, 2],
            antialias: !isMobile && !hasLowMemory,
            powerPreference: 'high-performance',
            alpha: true,
            stencil: false,
            depth: false,
            preserveDrawingBuffer: false,
        };
    },

    measurePerformance: <T>(metricName: string, callback: () => T): T => {
        if (typeof performance === 'undefined') {
            return callback();
        }

        const startMark = `${metricName}-start`;
        const endMark = `${metricName}-end`;
        const measureName = metricName;

        performance.mark(startMark);
        const result = callback();
        performance.mark(endMark);

        try {
            performance.measure(measureName, startMark, endMark);
            const measure = performance.getEntriesByName(measureName)[0];

            if (import.meta.env.DEV) {
                console.log(`Performance: ${metricName} took ${measure.duration.toFixed(2)}ms`);
            }

            performance.clearMarks(startMark);
            performance.clearMarks(endMark);
            performance.clearMeasures(measureName);
        } catch (error) {
            console.warn('Performance measurement failed:', error);
        }

        return result;
    },

    debounce: <T extends (...args: unknown[]) => unknown>(
        func: T,
        wait: number
    ): DebouncedFunction<T> => {
        let timeout: ReturnType<typeof setTimeout> | null = null;
        return function executedFunction(...args: Parameters<T>): void {
            const later = (): void => {
                if (timeout) clearTimeout(timeout);
                func(...args);
            };
            if (timeout) clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    throttle: <T extends (...args: unknown[]) => unknown>(
        func: T,
        limit: number
    ): ThrottledFunction<T> => {
        let inThrottle: boolean = false;
        return function executedFunction(...args: Parameters<T>): void {
            if (!inThrottle) {
                func(...args);
                inThrottle = true;
                setTimeout(() => (inThrottle = false), limit);
            }
        };
    },

    preloadCriticalAssets: (assets: Asset[]): void => {
        if (typeof document === 'undefined') return;

        assets.forEach((asset: Asset) => {
            const link = document.createElement('link');
            link.rel = 'preload';
            link.href = asset.url;
            link.as = asset.type;
            if (asset.type === 'font') {
                link.crossOrigin = 'anonymous';
            }
            document.head.appendChild(link);
        });
    },

    enableGPUAcceleration: (element: HTMLElement | undefined): void => {
        if (typeof element === 'undefined' || !element.style) return;

        element.style.transform = 'translateZ(0)';
        element.style.willChange = 'transform';
    },

    cleanupGPUAcceleration: (element: HTMLElement | undefined): void => {
        if (typeof element === 'undefined' || !element.style) return;

        element.style.willChange = 'auto';
    },
};

export default performanceOptimizer;
