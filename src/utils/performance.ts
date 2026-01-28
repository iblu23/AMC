interface PerformanceMetric {
    name: string;
    value: number;
    rating: 'good' | 'needs-improvement' | 'poor';
    timestamp: number;
}

interface WebVitalsMetrics {
    FCP?: number; // First Contentful Paint
    LCP?: number; // Largest Contentful Paint
    FID?: number; // First Input Delay
    CLS?: number; // Cumulative Layout Shift
    TTFB?: number; // Time to First Byte
    INP?: number; // Interaction to Next Paint
}

const THRESHOLDS = {
    FCP: { good: 1800, poor: 3000 },
    LCP: { good: 2500, poor: 4000 },
    FID: { good: 100, poor: 300 },
    CLS: { good: 0.1, poor: 0.25 },
    TTFB: { good: 800, poor: 1800 },
    INP: { good: 200, poor: 500 },
};

const getRating = (
    metric: keyof WebVitalsMetrics,
    value: number
): 'good' | 'needs-improvement' | 'poor' => {
    const threshold = THRESHOLDS[metric];
    if (!threshold) return 'good';

    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
};

export class PerformanceMonitor {
    private metrics: PerformanceMetric[] = [];
    private observers: PerformanceObserver[] = [];

    constructor() {
        this.initObservers();
    }

    private initObservers() {
        if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;

        try {
            const paintObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.name === 'first-contentful-paint') {
                        this.recordMetric('FCP', entry.startTime);
                    }
                }
            });
            paintObserver.observe({ entryTypes: ['paint'] });
            this.observers.push(paintObserver);
        } catch (e) {
            console.warn('Paint observer not supported');
        }

        try {
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1] as PerformanceEntry & {
                    renderTime?: number;
                    loadTime?: number;
                };
                const value = lastEntry.renderTime || lastEntry.loadTime || 0;
                this.recordMetric('LCP', value);
            });
            lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
            this.observers.push(lcpObserver);
        } catch (e) {
            console.warn('LCP observer not supported');
        }

        try {
            const clsObserver = new PerformanceObserver((list) => {
                let clsValue = 0;
                for (const entry of list.getEntries()) {
                    if (
                        !(entry as PerformanceEntry & { hadRecentInput?: boolean }).hadRecentInput
                    ) {
                        clsValue += (entry as PerformanceEntry & { value?: number }).value || 0;
                    }
                }
                this.recordMetric('CLS', clsValue);
            });
            clsObserver.observe({ entryTypes: ['layout-shift'] });
            this.observers.push(clsObserver);
        } catch (e) {
            console.warn('CLS observer not supported');
        }

        try {
            const fidObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    this.recordMetric(
                        'FID',
                        (entry as PerformanceEntry & { processingStart?: number }).processingStart
                            ? (entry as PerformanceEntry & { processingStart: number })
                                  .processingStart - entry.startTime
                            : 0
                    );
                }
            });
            fidObserver.observe({ entryTypes: ['first-input'] });
            this.observers.push(fidObserver);
        } catch (e) {
            console.warn('FID observer not supported');
        }
    }

    private recordMetric(name: keyof WebVitalsMetrics, value: number) {
        const metric: PerformanceMetric = {
            name,
            value,
            rating: getRating(name, value),
            timestamp: Date.now(),
        };

        this.metrics.push(metric);
        this.sendToAnalytics(metric);
    }

    private sendToAnalytics(metric: PerformanceMetric) {
        if (typeof window !== 'undefined' && 'gtag' in window) {
            (window as unknown as { gtag: (...args: unknown[]) => void }).gtag(
                'event',
                metric.name,
                {
                    value: Math.round(metric.value),
                    metric_rating: metric.rating,
                    event_category: 'Web Vitals',
                }
            );
        }

        if (import.meta.env.DEV) {
            console.log(`[Performance] ${metric.name}:`, {
                value: `${Math.round(metric.value)}ms`,
                rating: metric.rating,
            });
        }
    }

    getMetrics(): PerformanceMetric[] {
        return [...this.metrics];
    }

    getNavigationTiming() {
        if (typeof window === 'undefined' || !window.performance) return null;

        const navigation = performance.getEntriesByType(
            'navigation'
        )[0] as PerformanceNavigationTiming;
        if (!navigation) return null;

        return {
            dns: navigation.domainLookupEnd - navigation.domainLookupStart,
            tcp: navigation.connectEnd - navigation.connectStart,
            ttfb: navigation.responseStart - navigation.requestStart,
            download: navigation.responseEnd - navigation.responseStart,
            domInteractive: navigation.domInteractive - navigation.fetchStart,
            domComplete: navigation.domComplete - navigation.fetchStart,
            loadComplete: navigation.loadEventEnd - navigation.fetchStart,
        };
    }

    getResourceTiming() {
        if (typeof window === 'undefined' || !window.performance) return [];

        const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

        return resources.map((resource) => ({
            name: resource.name,
            duration: resource.duration,
            size: resource.transferSize,
            type: resource.initiatorType,
        }));
    }

    cleanup() {
        this.observers.forEach((observer) => observer.disconnect());
        this.observers = [];
    }
}

export const performanceMonitor = new PerformanceMonitor();

export const measureFunction = async <T>(name: string, fn: () => Promise<T> | T): Promise<T> => {
    const start = performance.now();
    try {
        const result = await fn();
        const duration = performance.now() - start;

        if (import.meta.env.DEV) {
            console.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
        }

        return result;
    } catch (error) {
        const duration = performance.now() - start;
        console.error(`[Performance] ${name} failed after ${duration.toFixed(2)}ms`, error);
        throw error;
    }
};

export const markPerformance = (name: string) => {
    if (typeof window !== 'undefined' && window.performance) {
        performance.mark(name);
    }
};

export const measurePerformance = (name: string, startMark: string, endMark: string) => {
    if (typeof window !== 'undefined' && window.performance) {
        try {
            performance.measure(name, startMark, endMark);
            const measure = performance.getEntriesByName(name)[0];

            if (import.meta.env.DEV) {
                console.log(`[Performance] ${name}: ${measure.duration.toFixed(2)}ms`);
            }

            return measure.duration;
        } catch (e) {
            console.warn('Performance measurement failed:', e);
        }
    }
    return 0;
};
