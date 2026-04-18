import { logger } from '@/lib/client-logger';
/**
 * Enhanced performance monitoring with Web Vitals tracking and Real User Monitoring (RUM)
 * Implements Core Web Vitals tracking, performance budgets, and comprehensive monitoring
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/api';

export interface PerformanceMetrics {
    // Core Web Vitals
    FCP?: number; // First Contentful Paint
    LCP?: number; // Largest Contentful Paint
    FID?: number; // First Input Delay
    CLS?: number; // Cumulative Layout Shift
    TTFB?: number; // Time to First Byte

    // Additional metrics
    TTI?: number; // Time to Interactive
    TBT?: number; // Total Blocking Time
    SI?: number; // Speed Index

    // Custom metrics
    navigationStart?: number;
    domContentLoaded?: number;
    loadComplete?: number;
    firstPaint?: number;

    // Resource timing
    resourceCount?: number;
    totalResourceSize?: number;
    criticalResourceTime?: number;

    // Memory usage
    usedJSHeapSize?: number;
    totalJSHeapSize?: number;
    jsHeapSizeLimit?: number;
}

export interface PerformanceBudget {
    FCP: number; // Target: < 1.8s
    LCP: number; // Target: < 2.5s
    FID: number; // Target: < 100ms
    CLS: number; // Target: < 0.1
    TTFB: number; // Target: < 600ms
    TTI: number; // Target: < 3.8s
    TBT: number; // Target: < 200ms
    bundleSize: number; // Target in KB
    resourceCount: number; // Target number of resources
}

export interface PerformanceAlert {
    metric: keyof PerformanceMetrics;
    value: number;
    threshold: number;
    severity: 'warning' | 'critical';
    timestamp: number;
    url: string;
    userAgent: string;
}

// Default performance budgets
export const DEFAULT_BUDGETS: PerformanceBudget = {
    FCP: 1800, // 1.8s
    LCP: 2500, // 2.5s
    FID: 100, // 100ms
    CLS: 0.1, // 0.1
    TTFB: 600, // 600ms
    TTI: 3800, // 3.8s
    TBT: 200, // 200ms
    bundleSize: 500, // 500KB
    resourceCount: 50, // 50 resources
};

// Performance thresholds for alerts
export const PERFORMANCE_THRESHOLDS = {
    FCP: { good: 1800, needsImprovement: 3000 },
    LCP: { good: 2500, needsImprovement: 4000 },
    FID: { good: 100, needsImprovement: 300 },
    CLS: { good: 0.1, needsImprovement: 0.25 },
    TTFB: { good: 600, needsImprovement: 1500 },
    TTI: { good: 3800, needsImprovement: 7300 },
    TBT: { good: 200, needsImprovement: 600 },
} as const;

/**
 * Core Web Vitals monitor using the web-vitals library pattern
 */
export class WebVitalsMonitor {
    private metrics: PerformanceMetrics = {};
    private observers: PerformanceObserver[] = [];
    private callbacks: Array<(metrics: PerformanceMetrics) => void> = [];

    constructor(private budgets: PerformanceBudget = DEFAULT_BUDGETS) {
        this.initializeObservers();
        this.monitorNavigation();
        this.monitorResources();
        this.monitorMemory();
    }

    /**
     * Initialize performance observers for Core Web Vitals
     */
    private initializeObservers(): void {
        // First Contentful Paint (FCP)
        this.observeEntryTypes(['paint'], (entries) => {
            for (const entry of entries) {
                if (entry.name === 'first-contentful-paint') {
                    this.updateMetric('FCP', entry.startTime);
                } else if (entry.name === 'first-paint') {
                    this.updateMetric('firstPaint', entry.startTime);
                }
            }
        });

        // Largest Contentful Paint (LCP)
        this.observeEntryTypes(['largest-contentful-paint'], (entries) => {
            const lastEntry = entries[entries.length - 1];
            this.updateMetric('LCP', lastEntry.startTime);
        });

        // First Input Delay (FID)
        this.observeEntryTypes(['first-input'], (entries) => {
            const firstInput = entries[0] as PerformanceEventTiming;
            this.updateMetric('FID', firstInput.processingStart - firstInput.startTime);
        });

        // Cumulative Layout Shift (CLS)
        this.observeCLS();

        // Time to First Byte (TTFB)
        this.observeEntryTypes(['navigation'], (entries) => {
            const navigation = entries[0] as PerformanceNavigationTiming;
            this.updateMetric('TTFB', navigation.responseStart - navigation.fetchStart);
            this.updateMetric('navigationStart', navigation.fetchStart);
            this.updateMetric(
                'domContentLoaded',
                navigation.domContentLoadedEventEnd - navigation.fetchStart
            );
            this.updateMetric('loadComplete', navigation.loadEventEnd - navigation.fetchStart);
        });

        // Long Tasks (for TBT calculation)
        this.observeEntryTypes(['longtask'], (entries) => {
            let totalBlockingTime = 0;
            for (const entry of entries) {
                if (entry.duration > 50) {
                    totalBlockingTime += entry.duration - 50;
                }
            }
            this.updateMetric('TBT', (this.metrics.TBT || 0) + totalBlockingTime);
        });
    }

    /**
     * Observe specific entry types
     */
    private observeEntryTypes(
        entryTypes: string[],
        callback: (entries: PerformanceEntry[]) => void
    ): void {
        if (typeof PerformanceObserver === 'undefined') {
            return;
        }

        const supportedEntryTypes = PerformanceObserver.supportedEntryTypes ?? [];
        const validEntryTypes = entryTypes.filter((entryType) =>
            supportedEntryTypes.includes(entryType)
        );

        if (validEntryTypes.length === 0) {
            return;
        }

        try {
            const observer = new PerformanceObserver((list) => {
                callback(list.getEntries());
            });

            observer.observe({ entryTypes: validEntryTypes });
            this.observers.push(observer);
        } catch {
            // no-op for partially supported browsers
        }
    }

    /**
     * Observe Cumulative Layout Shift with session handling
     */
    private observeCLS(): void {
        let clsValue = 0;
        let sessionValue = 0;
        let sessionEntries: PerformanceEntry[] = [];

        this.observeEntryTypes(['layout-shift'], (entries) => {
            for (const entry of entries) {
                const layoutShift = entry as any; // LayoutShift interface

                if (!layoutShift.hadRecentInput) {
                    const firstSessionEntry = sessionEntries[0];
                    const lastSessionEntry = sessionEntries[sessionEntries.length - 1];

                    if (
                        !sessionValue ||
                        (entry.startTime - lastSessionEntry.startTime < 1000 &&
                            entry.startTime - firstSessionEntry.startTime < 5000)
                    ) {
                        sessionValue += layoutShift.value;
                        sessionEntries.push(entry);
                    } else {
                        clsValue = Math.max(clsValue, sessionValue);
                        sessionValue = layoutShift.value;
                        sessionEntries = [entry];
                    }
                }
            }

            // Update with the maximum session value
            clsValue = Math.max(clsValue, sessionValue);
            this.updateMetric('CLS', clsValue);
        });
    }

    /**
     * Monitor navigation timing
     */
    private monitorNavigation(): void {
        // Use Navigation Timing API
        window.addEventListener('load', () => {
            setTimeout(() => {
                const navigation = performance.getEntriesByType(
                    'navigation'
                )[0] as PerformanceNavigationTiming;

                if (navigation) {
                    // Calculate Time to Interactive (TTI) approximation
                    const tti = this.calculateTTI();
                    if (tti) {
                        this.updateMetric('TTI', tti);
                    }
                }
            }, 0);
        });
    }

    /**
     * Monitor resource loading
     */
    private monitorResources(): void {
        window.addEventListener('load', () => {
            const resources = performance.getEntriesByType('resource');

            this.updateMetric('resourceCount', resources.length);

            let totalSize = 0;
            let criticalResourceTime = 0;

            resources.forEach((resource) => {
                const resourceTiming = resource as PerformanceResourceTiming;

                // Estimate resource size (not always available)
                if (resourceTiming.transferSize) {
                    totalSize += resourceTiming.transferSize;
                }

                // Track critical resource timing (CSS, JS)
                if (resource.name.includes('.css') || resource.name.includes('.js')) {
                    criticalResourceTime = Math.max(criticalResourceTime, resource.duration);
                }
            });

            this.updateMetric('totalResourceSize', totalSize);
            this.updateMetric('criticalResourceTime', criticalResourceTime);
        });
    }

    /**
     * Monitor memory usage
     */
    private monitorMemory(): void {
        if ('memory' in performance) {
            const updateMemoryMetrics = () => {
                const memory = (performance as any).memory;
                this.updateMetric('usedJSHeapSize', memory.usedJSHeapSize);
                this.updateMetric('totalJSHeapSize', memory.totalJSHeapSize);
                this.updateMetric('jsHeapSizeLimit', memory.jsHeapSizeLimit);
            };

            updateMemoryMetrics();

            // Update every 30 seconds
            setInterval(updateMemoryMetrics, 30000);
        }
    }

    /**
     * Calculate Time to Interactive (TTI) approximation
     */
    private calculateTTI(): number | null {
        const navigation = performance.getEntriesByType(
            'navigation'
        )[0] as PerformanceNavigationTiming;
        if (!navigation) return null;

        // Simplified TTI calculation
        // In a real implementation, you would use the official TTI library
        const domContentLoaded = navigation.domContentLoadedEventEnd;
        const longTasks = performance.getEntriesByType('longtask');

        let tti = domContentLoaded;

        // Find the first 5-second window with no long tasks after DOMContentLoaded
        for (let i = 0; i < longTasks.length; i++) {
            const task = longTasks[i];
            if (task.startTime > domContentLoaded) {
                tti = Math.max(tti, task.startTime + task.duration);
            }
        }

        return tti;
    }

    /**
     * Update a performance metric
     */
    private updateMetric(key: keyof PerformanceMetrics, value: number): void {
        this.metrics[key] = value;
        this.checkBudgets(key, value);
        this.notifyCallbacks();
    }

    /**
     * Check if metric exceeds budget
     */
    private checkBudgets(metric: keyof PerformanceMetrics, value: number): void {
        const budget = this.budgets[metric as keyof PerformanceBudget];

        if (budget && value > budget) {
            this.triggerAlert({
                metric,
                value,
                threshold: budget,
                severity: value > budget * 1.5 ? 'critical' : 'warning',
                timestamp: Date.now(),
                url: window.location.href,
                userAgent: navigator.userAgent,
            });
        }
    }

    /**
     * Trigger performance alert
     */
    private triggerAlert(alert: PerformanceAlert): void {
        logger.warn('Performance Budget Exceeded:', { error: alert });

        // Send to analytics or monitoring service
        this.sendToAnalytics('performance_alert', alert);

        // Store in localStorage for later analysis (SSR-safe)
        if (typeof window === 'undefined') return;
        const alerts = JSON.parse(localStorage.getItem('performance_alerts') || '[]');
        alerts.push(alert);

        // Keep only last 50 alerts
        if (alerts.length > 50) {
            alerts.splice(0, alerts.length - 50);
        }

        if (typeof window !== 'undefined') {
            localStorage.setItem('performance_alerts', JSON.stringify(alerts));
        }
    }

    /**
     * Send data to analytics service
     */
    private sendToAnalytics(event: string, data: any): void {
        // Integration with analytics services (Google Analytics, etc.)
        if (typeof (window as any).gtag !== 'undefined') {
            (window as any).gtag('event', event, data);
        }

        // Send to custom analytics endpoint
        if (navigator.sendBeacon) {
            navigator.sendBeacon(`${API_BASE_URL}/analytics/performance`, JSON.stringify(data));
        }
    }

    /**
     * Notify registered callbacks
     */
    private notifyCallbacks(): void {
        this.callbacks.forEach((callback) => {
            try {
                callback({ ...this.metrics });
            } catch (error) {
                logger.error('Performance callback error:', { error: error });
            }
        });
    }

    /**
     * Subscribe to metric updates
     */
    public onUpdate(callback: (metrics: PerformanceMetrics) => void): () => void {
        this.callbacks.push(callback);

        // Return unsubscribe function
        return () => {
            const index = this.callbacks.indexOf(callback);
            if (index > -1) {
                this.callbacks.splice(index, 1);
            }
        };
    }

    /**
     * Get current metrics
     */
    public getMetrics(): PerformanceMetrics {
        return { ...this.metrics };
    }

    /**
     * Get performance score based on Core Web Vitals
     */
    public getPerformanceScore(): {
        overall: number;
        scores: Record<string, { value: number; score: number; rating: string }>;
    } {
        const scores: Record<string, { value: number; score: number; rating: string }> = {};

        // Calculate individual scores
        Object.entries(PERFORMANCE_THRESHOLDS).forEach(([metric, thresholds]) => {
            const value = this.metrics[metric as keyof PerformanceMetrics];

            if (value !== undefined) {
                let score: number;
                let rating: string;

                if (value <= thresholds.good) {
                    score = 1;
                    rating = 'good';
                } else if (value <= thresholds.needsImprovement) {
                    score = 0.5;
                    rating = 'needs-improvement';
                } else {
                    score = 0;
                    rating = 'poor';
                }

                scores[metric] = { value, score, rating };
            }
        });

        // Calculate overall score
        const totalScore = Object.values(scores).reduce((sum, { score }) => sum + score, 0);
        const maxScore = Object.keys(scores).length;
        const overall = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

        return { overall, scores };
    }

    /**
     * Generate performance report
     */
    public generateReport(): {
        timestamp: number;
        url: string;
        userAgent: string;
        metrics: PerformanceMetrics;
        score: {
            overall: number;
            scores: Record<string, { value: number; score: number; rating: string }>;
        };
        budgetViolations: PerformanceAlert[];
    } {
        // SSR safety: localStorage only exists in browser
        const alerts =
            typeof window !== 'undefined'
                ? JSON.parse(localStorage.getItem('performance_alerts') || '[]')
                : [];
        const recentAlerts = alerts.filter(
            (alert: PerformanceAlert) => Date.now() - alert.timestamp < 24 * 60 * 60 * 1000 // Last 24 hours
        );

        return {
            timestamp: Date.now(),
            url: window.location.href,
            userAgent: navigator.userAgent,
            metrics: this.getMetrics(),
            score: this.getPerformanceScore(),
            budgetViolations: recentAlerts,
        };
    }

    /**
     * Clean up observers
     */
    public destroy(): void {
        this.observers.forEach((observer) => observer.disconnect());
        this.observers = [];
        this.callbacks = [];
    }
}

/**
 * Real User Monitoring (RUM) implementation
 */
export class RealUserMonitoring {
    private webVitals: WebVitalsMonitor;
    private sessionData: {
        sessionId: string;
        startTime: number;
        pageViews: number;
        interactions: number;
        errors: number;
    };

    constructor(budgets?: PerformanceBudget) {
        this.webVitals = new WebVitalsMonitor(budgets);
        this.sessionData = {
            sessionId: this.generateSessionId(),
            startTime: Date.now(),
            pageViews: 1,
            interactions: 0,
            errors: 0,
        };

        this.initializeRUM();
    }

    private generateSessionId(): string {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    private initializeRUM(): void {
        // Track page visibility changes
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                this.sendRUMData('page_hidden');
            } else {
                this.sendRUMData('page_visible');
            }
        });

        // Track user interactions
        ['click', 'keydown', 'scroll', 'touchstart'].forEach((eventType) => {
            document.addEventListener(
                eventType,
                () => {
                    this.sessionData.interactions++;
                },
                { passive: true, capture: true }
            );
        });

        // Track JavaScript errors
        window.addEventListener('error', (event) => {
            this.sessionData.errors++;
            this.sendRUMData('javascript_error', {
                message: event.message,
                filename: event.filename,
                lineno: event.lineno,
                colno: event.colno,
            });
        });

        // Track unhandled promise rejections
        window.addEventListener('unhandledrejection', (event) => {
            this.sessionData.errors++;
            this.sendRUMData('unhandled_rejection', {
                reason: event.reason,
            });
        });

        // Send periodic updates
        setInterval(() => {
            this.sendPeriodicUpdate();
        }, 30000); // Every 30 seconds

        // Modern page lifecycle events for reliable unload-safe data delivery
        // Prefer pagehide (most reliable, fires even when unload is blocked by Permissions Policy)
        window.addEventListener('pagehide', () => {
            this.sendRUMData('page_unload');
        });

        // Fallback to visibilitychange for browsers that don't support pagehide
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                this.sendRUMData('page_hidden');
            }
        });

        // Legacy beforeunload as final safety net (may be blocked by Permissions Policy)
        window.addEventListener('beforeunload', () => {
            this.sendRUMData('page_beforeunload');
        });
    }

    private sendRUMData(event: string, data?: any): void {
        const payload = {
            sessionId: this.sessionData.sessionId,
            timestamp: Date.now(),
            event,
            data,
            url: window.location.href,
            userAgent: navigator.userAgent,
            viewport: {
                width: window.innerWidth,
                height: window.innerHeight,
            },
            connection: this.getConnectionInfo(),
            sessionData: { ...this.sessionData },
            performance: this.webVitals.getMetrics(),
        };

        // Send via beacon if available, otherwise use fetch
        if (navigator.sendBeacon) {
            navigator.sendBeacon(`${API_BASE_URL}/rum`, JSON.stringify(payload));
        } else {
            fetch(`${API_BASE_URL}/rum`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                keepalive: true,
            }).catch(() => {
                // Silently fail for RUM data
            });
        }
    }

    private getConnectionInfo() {
        const connection =
            (navigator as any).connection ||
            (navigator as any).mozConnection ||
            (navigator as any).webkitConnection;

        if (connection) {
            return {
                effectiveType: connection.effectiveType,
                downlink: connection.downlink,
                rtt: connection.rtt,
                saveData: connection.saveData,
            };
        }

        return null;
    }

    private sendPeriodicUpdate(): void {
        this.sendRUMData('periodic_update');
    }

    public trackPageView(url?: string): void {
        this.sessionData.pageViews++;
        this.sendRUMData('page_view', { url: url || window.location.href });
    }

    public trackCustomEvent(eventName: string, data?: any): void {
        this.sendRUMData(eventName, data);
    }

    public getSessionData() {
        return { ...this.sessionData };
    }
}

/**
 * Create and initialize global performance monitoring
 */
export const initializePerformanceMonitoring = (
    budgets?: PerformanceBudget
): {
    webVitals: WebVitalsMonitor;
    rum: RealUserMonitoring;
} => {
    const webVitals = new WebVitalsMonitor(budgets);
    const rum = new RealUserMonitoring(budgets);

    // Make available globally for debugging
    if (typeof window !== 'undefined') {
        (window as any).__performanceMonitoring = { webVitals, rum };
    }

    return { webVitals, rum };
};

// Export default instance
export const performanceMonitoring = initializePerformanceMonitoring();
