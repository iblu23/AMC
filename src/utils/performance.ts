import { logger } from '../lib/client-logger';
import '../types/global.d';

interface MetricThreshold {
    good: number;
    poor: number;
}

interface Metric {
    name: string;
    value: number;
    rating: string;
    timestamp: number;
}

interface NavigationTiming {
    dns: number;
    tcp: number;
    ttfb: number;
    download: number;
    domInteractive: number;
    domComplete: number;
    loadComplete: number;
}

interface ResourceTiming {
    name: string;
    duration: number;
    size: number;
    type: string;
}

const THRESHOLDS: Record<string, MetricThreshold> = {
    FCP: { good: 1200, poor: 1500 },
    LCP: { good: 2000, poor: 2200 },
    FID: { good: 100, poor: 300 },
    CLS: { good: 0.05, poor: 0.1 },
    TTFB: { good: 800, poor: 1800 },
    INP: { good: 150, poor: 200 },
    TBT: { good: 150, poor: 300 },
};

const getRating = (metric: string, value: number): string => {
    const threshold = THRESHOLDS[metric];
    if (!threshold) return 'good';

    if (value <= threshold.good) return 'good';
    if (value <= threshold.poor) return 'needs-improvement';
    return 'poor';
};

export class PerformanceMonitor {
    private metrics: Metric[];
    private observers: PerformanceObserver[];

    constructor() {
        this.metrics = [];
        this.observers = [];
        this.initObservers();
    }

    initObservers(): void {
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
        } catch (_e) {
            logger.warn('Paint observer not supported');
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
        } catch (_e) {
            logger.warn('LCP observer not supported');
        }

        try {
            const clsObserver = new PerformanceObserver((list) => {
                let clsValue = 0;
                for (const entry of list.getEntries()) {
                    const layoutEntry = entry as PerformanceEntry & {
                        hadRecentInput?: boolean;
                        value?: number;
                    };
                    if (!layoutEntry.hadRecentInput) {
                        clsValue += layoutEntry.value || 0;
                    }
                }
                this.recordMetric('CLS', clsValue);
            });
            clsObserver.observe({ entryTypes: ['layout-shift'] });
            this.observers.push(clsObserver);
        } catch (_e) {
            logger.warn('CLS observer not supported');
        }

        try {
            const fidObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const fidEntry = entry as PerformanceEntry & { processingStart?: number };
                    this.recordMetric(
                        'FID',
                        fidEntry.processingStart ? fidEntry.processingStart - entry.startTime : 0
                    );
                }
            });
            fidObserver.observe({ entryTypes: ['first-input'] });
            this.observers.push(fidObserver);
        } catch (_e) {
            logger.warn('FID observer not supported');
        }
    }

    recordMetric(name: string, value: number): void {
        const metric: Metric = {
            name,
            value,
            rating: getRating(name, value),
            timestamp: Date.now(),
        };

        this.metrics.push(metric);
        this.sendToAnalytics(metric);
    }

    sendToAnalytics(metric: Metric): void {
        if (typeof window !== 'undefined' && window.gtag) {
            window.gtag('event', metric.name, {
                value: Math.round(metric.value),
                metric_rating: metric.rating,
                event_category: 'Web Vitals',
            });
        }

        if (process.env.NODE_ENV === 'development') {
            logger.log(`[Performance] ${metric.name}:`, {
                value: `${Math.round(metric.value)}ms`,
                rating: metric.rating,
            });
        }
    }

    getMetrics(): Metric[] {
        return [...this.metrics];
    }

    getNavigationTiming(): NavigationTiming | null {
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

    getResourceTiming(): ResourceTiming[] {
        if (typeof window === 'undefined' || !window.performance) return [];

        const resources = performance.getEntriesByType('resource') as PerformanceResourceTiming[];

        return resources.map((resource) => ({
            name: resource.name,
            duration: resource.duration,
            size: resource.transferSize,
            type: resource.initiatorType,
        }));
    }

    cleanup(): void {
        this.observers.forEach((observer) => observer.disconnect());
        this.observers = [];
    }
}

export const performanceMonitor = new PerformanceMonitor();

export const measureFunction = async <T>(name: string, fn: () => Promise<T>): Promise<T> => {
    const start = performance.now();
    try {
        const result = await fn();
        const duration = performance.now() - start;

        if (process.env.NODE_ENV === 'development') {
            logger.log(`[Performance] ${name}: ${duration.toFixed(2)}ms`);
        }

        return result;
    } catch (error) {
        const duration = performance.now() - start;
        logger.error(`[Performance] ${name} failed after ${duration.toFixed(2)}ms`, {
            error: error,
        });
        throw error;
    }
};

export const markPerformance = (name: string): void => {
    if (typeof window !== 'undefined' && window.performance) {
        performance.mark(name);
    }
};

export const measurePerformance = (name: string, startMark: string, endMark: string): number => {
    if (typeof window !== 'undefined' && window.performance) {
        try {
            performance.measure(name, startMark, endMark);
            const measure = performance.getEntriesByName(name)[0];

            if (process.env.NODE_ENV === 'development') {
                logger.log(`[Performance] ${name}: ${measure.duration.toFixed(2)}ms`);
            }

            return measure.duration;
        } catch (e) {
            logger.warn('Performance measurement failed:', {
                error: e instanceof Error ? e : new Error(String(e)),
            });
        }
    }
    return 0;
};
