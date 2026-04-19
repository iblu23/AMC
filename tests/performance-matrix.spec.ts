import { expect, test } from '@playwright/test';

type PerfMetrics = {
    lcp: number;
    cls: number;
    inp: number;
    fps: number;
};

function budgetsForProject(projectName: string): {
    lcpMax: number;
    inpMax: number;
    fpsMin: number;
} {
    if (
        projectName.includes('iphone') ||
        projectName.includes('android') ||
        projectName.includes('samsung')
    ) {
        return { lcpMax: 2000, inpMax: 200, fpsMin: 45 };
    }
    if (projectName.includes('tablet')) {
        return { lcpMax: 1800, inpMax: 150, fpsMin: 50 };
    }
    return { lcpMax: 1400, inpMax: 150, fpsMin: 55 };
}

test.describe('Performance Regression Matrix', () => {
    test('home route maintains luxury performance budget', async ({ page }, testInfo) => {
        const budgets = budgetsForProject(testInfo.project.name);

        await page.addInitScript(() => {
            (
                window as typeof window & {
                    __amcPerf?: {
                        lcp: number;
                        cls: number;
                        inp: number;
                        longTasks: number;
                    };
                }
            ).__amcPerf = {
                lcp: 0,
                cls: 0,
                inp: 0,
                longTasks: 0,
            };

            const supported = PerformanceObserver.supportedEntryTypes ?? [];

            if (supported.includes('largest-contentful-paint')) {
                const lcpObserver = new PerformanceObserver((list) => {
                    const entries = list.getEntries();
                    const latest = entries[entries.length - 1];
                    const payload = (window as typeof window & { __amcPerf: { lcp: number } })
                        .__amcPerf;
                    payload.lcp = Math.round(latest.startTime);
                });
                lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
            }

            if (supported.includes('layout-shift')) {
                const clsObserver = new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        const layoutShift = entry as PerformanceEntry & {
                            value?: number;
                            hadRecentInput?: boolean;
                        };
                        if (!layoutShift.hadRecentInput) {
                            const payload = (
                                window as typeof window & { __amcPerf: { cls: number } }
                            ).__amcPerf;
                            payload.cls += layoutShift.value ?? 0;
                        }
                    }
                });
                clsObserver.observe({ type: 'layout-shift', buffered: true });
            }

            if (supported.includes('event')) {
                const eventObserver = new PerformanceObserver((list) => {
                    for (const entry of list.getEntries()) {
                        const eventEntry = entry as PerformanceEntry & { duration?: number };
                        const payload = (window as typeof window & { __amcPerf: { inp: number } })
                            .__amcPerf;
                        const duration = eventEntry.duration ?? 0;
                        if (duration > payload.inp) {
                            payload.inp = duration;
                        }
                    }
                });
                eventObserver.observe({
                    type: 'event',
                    buffered: true,
                    durationThreshold: 16,
                } as PerformanceObserverInit);
            }

            if (supported.includes('longtask')) {
                const longTaskObserver = new PerformanceObserver((list) => {
                    const payload = (window as typeof window & { __amcPerf: { longTasks: number } })
                        .__amcPerf;
                    payload.longTasks += list.getEntries().length;
                });
                longTaskObserver.observe({ type: 'longtask', buffered: true });
            }
        });

        await page.goto('/', { waitUntil: 'networkidle' });
        await page.waitForTimeout(1500);

        const fps = await page.evaluate(async () => {
            return await new Promise<number>((resolve) => {
                const start = performance.now();
                let frames = 0;
                const tick = () => {
                    frames += 1;
                    const elapsed = performance.now() - start;
                    if (elapsed >= 3000) {
                        resolve(Math.round((frames * 1000) / elapsed));
                        return;
                    }
                    requestAnimationFrame(tick);
                };
                requestAnimationFrame(tick);
            });
        });

        const perf = await page.evaluate(() => {
            const payload = (
                window as typeof window & {
                    __amcPerf: { lcp: number; cls: number; inp: number };
                }
            ).__amcPerf;

            return {
                lcp: Math.round(payload.lcp || 0),
                cls: Number((payload.cls || 0).toFixed(4)),
                inp: Math.round(payload.inp || 0),
            };
        });

        const metrics: PerfMetrics = {
            lcp: perf.lcp,
            cls: perf.cls,
            inp: perf.inp,
            fps,
        };

        testInfo.annotations.push({
            type: 'perf-metrics',
            description: JSON.stringify(metrics),
        });

        expect(metrics.lcp).toBeGreaterThan(0);
        expect(metrics.lcp).toBeLessThanOrEqual(budgets.lcpMax);
        expect(metrics.inp).toBeLessThanOrEqual(budgets.inpMax);
        expect(metrics.cls).toBeLessThanOrEqual(0.05);
        expect(metrics.fps).toBeGreaterThanOrEqual(budgets.fpsMin);
    });

    test('booking route remains within interaction budget', async ({ page }, testInfo) => {
        const budgets = budgetsForProject(testInfo.project.name);

        await page.goto('/konsultacja', { waitUntil: 'networkidle' });
        await page.waitForTimeout(1200);

        const interactionLag = await page.evaluate(async () => {
            const start = performance.now();
            await new Promise<void>((resolve) => {
                requestAnimationFrame(() => resolve());
            });
            return Math.round(performance.now() - start);
        });

        expect(interactionLag).toBeLessThanOrEqual(Math.max(30, Math.floor(budgets.inpMax / 4)));
    });
});
