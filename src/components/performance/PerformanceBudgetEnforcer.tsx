'use client';

/**
 * Performance Budget Enforcer — AMC 21-System Mesh
 *
 * Monitors CWV against route-specific budgets and triggers
 * degradation actions when thresholds are exceeded.
 *
 * @see ROUTE_PERFORMANCE_BUDGETS in next.config.ts
 * @see System 10: Core Web Vitals Optimizer
 */

import { useEffect, useRef } from 'react';

interface PerformanceBudget {
    lcpMs: number;
    inpMs: number;
    cls: number;
}

// Mirrors ROUTE_PERFORMANCE_BUDGETS from next.config.ts
const ROUTE_BUDGETS: Record<string, PerformanceBudget> = {
    '/': { lcpMs: 1400, inpMs: 150, cls: 0.05 },
    '/services': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/contact': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/konsultacja': { lcpMs: 1800, inpMs: 100, cls: 0.05 },
    '/cennik': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/nasze-centrum': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/zespol': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/zabiegi': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/dla-pacjentow': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/aktualnosci': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/galeria': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
    '/kontakt': { lcpMs: 1800, inpMs: 150, cls: 0.05 },
};

function getBudgetForPath(path: string): PerformanceBudget | null {
    // Exact match
    if (ROUTE_BUDGETS[path]) return ROUTE_BUDGETS[path];

    // Locale-prefixed match
    const localePattern = /^\/(pl|en|de)(\/.*)?$/;
    const match = path.match(localePattern);
    if (match) {
        const subPath = match[2] || '/';
        return ROUTE_BUDGETS[subPath] || null;
    }

    return null;
}

function applyBudgetDegradation(metric: 'lcp' | 'inp' | 'cls', value: number, budget: number) {
    const root = document.documentElement;
    const severity = value / budget;

    // Log violation
    if (process.env.NODE_ENV === 'development') {
        // eslint-disable-next-line no-console
        console.warn(`[PerformanceBudget] ${metric.toUpperCase()} exceeded: ${Math.round(value)} > ${budget} (severity: ${severity.toFixed(2)})`);
    }

    // Apply degradation based on severity
    if (severity > 1.5) {
        root.classList.add('performance-degraded-severe');
    } else if (severity > 1.2) {
        root.classList.add('performance-degraded');
    } else if (severity > 1.0) {
        root.classList.add('performance-degraded-light');
    }

    // Report to analytics
    if (typeof window !== 'undefined') {
        const globalWindow = window as Window & {
            gtag?: (...args: unknown[]) => void;
        };

        if (globalWindow.gtag) {
            globalWindow.gtag('event', 'performance_budget_violation', {
                event_category: 'Performance',
                event_label: metric,
                value: Math.round(value),
                budget,
                severity: Math.round(severity * 100),
                page_path: window.location.pathname,
            });
        }
    }
}

export function PerformanceBudgetEnforcer() {
    const violationsRef = useRef<Set<string>>(new Set());

    useEffect(() => {
        if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
            return;
        }

        const path = window.location.pathname;
        const budget = getBudgetForPath(path);

        if (!budget) return;

        const supported = PerformanceObserver.supportedEntryTypes ?? [];
        const cleanups: (() => void)[] = [];

        // LCP monitoring
        if (supported.includes('largest-contentful-paint')) {
            let lastLCP = 0;
            const lcpObserver = new PerformanceObserver((list) => {
                const entries = list.getEntries();
                const lastEntry = entries[entries.length - 1];
                if (lastEntry) {
                    lastLCP = lastEntry.startTime;
                }
            });

            try {
                lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
            } catch {
                lcpObserver.observe({ type: 'largest-contentful-paint' });
            }

            const reportLCP = () => {
                if (lastLCP > budget.lcpMs && !violationsRef.current.has('lcp')) {
                    violationsRef.current.add('lcp');
                    applyBudgetDegradation('lcp', lastLCP, budget.lcpMs);
                }
            };

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') reportLCP();
            });

            // Report at 3s if not already reported
            const timeoutId = setTimeout(reportLCP, 3000);

            cleanups.push(() => {
                lcpObserver.disconnect();
                clearTimeout(timeoutId);
            });
        }

        // INP monitoring
        if (supported.includes('event')) {
            let inpValue = 0;
            const inpObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    if (entry.duration > inpValue) {
                        inpValue = entry.duration;
                    }
                }
            });

            try {
                inpObserver.observe({ type: 'event', buffered: true });
            } catch {
                inpObserver.observe({ type: 'event' });
            }

            const reportINP = () => {
                if (inpValue > budget.inpMs && !violationsRef.current.has('inp')) {
                    violationsRef.current.add('inp');
                    applyBudgetDegradation('inp', inpValue, budget.inpMs);
                }
            };

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') reportINP();
            });

            cleanups.push(() => inpObserver.disconnect());
        }

        // CLS monitoring
        if (supported.includes('layout-shift')) {
            let clsValue = 0;
            let sessionValue = 0;
            let sessionEntries: PerformanceEntry[] = [];

            const clsObserver = new PerformanceObserver((list) => {
                for (const entry of list.getEntries()) {
                    const e = entry as PerformanceEntry & {
                        hadRecentInput: boolean;
                        value: number;
                    };
                    if (e.hadRecentInput) continue;

                    const firstEntry = sessionEntries[0];
                    const lastEntry = sessionEntries[sessionEntries.length - 1];

                    if (
                        sessionValue &&
                        firstEntry &&
                        lastEntry &&
                        entry.startTime - lastEntry.startTime < 1000 &&
                        entry.startTime - firstEntry.startTime < 5000
                    ) {
                        sessionValue += e.value;
                        sessionEntries.push(entry);
                    } else {
                        sessionValue = e.value;
                        sessionEntries = [entry];
                    }

                    if (sessionValue > clsValue) {
                        clsValue = sessionValue;
                    }
                }
            });

            try {
                clsObserver.observe({ type: 'layout-shift', buffered: true });
            } catch {
                clsObserver.observe({ type: 'layout-shift' });
            }

            const reportCLS = () => {
                if (clsValue > budget.cls && !violationsRef.current.has('cls')) {
                    violationsRef.current.add('cls');
                    applyBudgetDegradation('cls', clsValue, budget.cls);
                }
            };

            document.addEventListener('visibilitychange', () => {
                if (document.visibilityState === 'hidden') reportCLS();
            });

            cleanups.push(() => clsObserver.disconnect());
        }

        return () => {
            cleanups.forEach((cleanup) => cleanup());
        };
    }, []);

    return null;
}
