export const performanceOptimizer = {
    shouldReduceMotion: () => {
        if (typeof window === 'undefined') return false;
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },

    isMobileDevice: () => {
        if (typeof window === 'undefined') return false;
        return window.innerWidth < 768;
    },

    hasLowMemory: () => {
        if (typeof navigator === 'undefined' || !navigator.deviceMemory) return false;
        return navigator.deviceMemory < 4;
    },

    hasSlowConnection: () => {
        if (typeof navigator === 'undefined' || !navigator.connection) return false;
        const connection = navigator.connection;
        return (
            connection.effectiveType === 'slow-2g' ||
            connection.effectiveType === '2g' ||
            connection.saveData === true
        );
    },

    shouldDisable3D: () => {
        return (
            performanceOptimizer.shouldReduceMotion() ||
            performanceOptimizer.hasLowMemory() ||
            performanceOptimizer.hasSlowConnection()
        );
    },

    getOptimizedParticleCount: (baseCount) => {
        if (performanceOptimizer.isMobileDevice()) {
            return Math.floor(baseCount * 0.3);
        }
        if (performanceOptimizer.hasLowMemory()) {
            return Math.floor(baseCount * 0.5);
        }
        return baseCount;
    },

    getOptimizedGeometry: (baseSegments) => {
        if (performanceOptimizer.isMobileDevice()) {
            return Math.floor(baseSegments * 0.5);
        }
        if (performanceOptimizer.hasLowMemory()) {
            return Math.floor(baseSegments * 0.7);
        }
        return baseSegments;
    },

    throttleFrameUpdates: (time, throttleFactor = 2) => {
        if (performanceOptimizer.isMobileDevice()) {
            return Math.floor(time * 30) % throttleFactor === 0;
        }
        return true;
    },

    getCanvasConfig: () => {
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

    measurePerformance: (metricName, callback) => {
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

    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    throttle: (func, limit) => {
        let inThrottle;
        return function executedFunction(...args) {
            if (!inThrottle) {
                func.apply(this, args);
                inThrottle = true;
                setTimeout(() => (inThrottle = false), limit);
            }
        };
    },

    preloadCriticalAssets: (assets) => {
        if (typeof document === 'undefined') return;

        assets.forEach((asset) => {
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

    enableGPUAcceleration: (element) => {
        if (typeof element === 'undefined' || !element.style) return;

        element.style.transform = 'translateZ(0)';
        element.style.willChange = 'transform';
    },

    cleanupGPUAcceleration: (element) => {
        if (typeof element === 'undefined' || !element.style) return;

        element.style.willChange = 'auto';
    },
};

export default performanceOptimizer;
