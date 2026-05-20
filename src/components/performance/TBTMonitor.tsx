'use client';

/**
 * Total Blocking Time (TBT) Monitor — AMC 21-System Mesh
 *
 * Monitors long tasks (>50ms) that block the main thread and contribute to TBT.
 * Provides real-time feedback on task duration and helps identify
 * components causing the 200ms+ execution times seen in layout-b72d4abbb502f85f.js.
 *
 * Target: Keep TBT <200ms on mobile, <100ms on desktop
 *
 * @see System 10: Core Web Vitals Optimizer
 * @see System 18: Analytics & Feedback Intelligence
 */

import { useEffect, useRef, useState } from 'react';

interface LongTaskEntry {
    duration: number;
    startTime: number;
    entryType: string;
    name: string;
    attribution?: Array<{
        containerType: string;
        containerName?: string;
        containerSrc?: string;
    }>;
}

interface TBTStats {
    totalTasks: number;
    totalBlockingTime: number;
    maxTaskDuration: number;
    tasksOver50ms: number;
    tasksOver100ms: number;
    tasksOver200ms: number;
}

interface TBTMonitorProps {
    /** Enable only in development (default: true) */
    devOnly?: boolean;
    /** Warning threshold in ms (default: 50) */
    warningThreshold?: number;
    /** Critical threshold in ms (default: 100) */
    criticalThreshold?: number;
    /** Log to console (default: true in dev) */
    logToConsole?: boolean;
    /** Send to analytics endpoint */
    analyticsEndpoint?: string;
}

function calculateTBT(entries: LongTaskEntry[]): TBTStats {
    const stats: TBTStats = {
        totalTasks: 0,
        totalBlockingTime: 0,
        maxTaskDuration: 0,
        tasksOver50ms: 0,
        tasksOver100ms: 0,
        tasksOver200ms: 0,
    };

    for (const entry of entries) {
        // TBT only counts time over 50ms
        const blockingTime = Math.max(0, entry.duration - 50);
        if (blockingTime > 0) {
            stats.totalTasks++;
            stats.totalBlockingTime += blockingTime;
            stats.maxTaskDuration = Math.max(stats.maxTaskDuration, entry.duration);

            if (entry.duration >= 200) {
                stats.tasksOver200ms++;
            } else if (entry.duration >= 100) {
                stats.tasksOver100ms++;
            } else if (entry.duration >= 50) {
                stats.tasksOver50ms++;
            }
        }
    }

    return stats;
}

export function useTBTMonitoring(
    warningThreshold = 50,
    criticalThreshold = 100,
    logToConsole = process.env.NODE_ENV === 'development'
): TBTStats | null {
    const [stats, setStats] = useState<TBTStats | null>(null);
    const entriesRef = useRef<LongTaskEntry[]>([]);

    useEffect(() => {
        if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') {
            return;
        }

        if (!PerformanceObserver.supportedEntryTypes?.includes('longtask')) {
            return;
        }

        const observer = new PerformanceObserver((list) => {
            const newEntries = list.getEntries() as unknown as LongTaskEntry[];
            entriesRef.current.push(...newEntries);

            const newStats = calculateTBT(entriesRef.current);
            setStats(newStats);

            for (const entry of newEntries) {
                // Log warnings for long tasks
                if (entry.duration >= criticalThreshold && logToConsole) {
                    // eslint-disable-next-line no-console
                    console.warn(
                        `[TBT Monitor] Critical long task: ${Math.round(entry.duration)}ms`,
                        {
                            name: entry.name,
                            startTime: Math.round(entry.startTime),
                            attribution: entry.attribution?.map((a) => a.containerName || a.containerType),
                        }
                    );
                } else if (entry.duration >= warningThreshold && logToConsole) {
                    // eslint-disable-next-line no-console
                    console.log(
                        `[TBT Monitor] Long task: ${Math.round(entry.duration)}ms`,
                        entry.name
                    );
                }
            }
        });

        try {
            observer.observe({ type: 'longtask', buffered: true });
        } catch {
            observer.observe({ type: 'longtask' });
        }

        return () => observer.disconnect();
    }, [warningThreshold, criticalThreshold, logToConsole]);

    return stats;
}

/**
 * TBT Monitor Component
 * Renders nothing but monitors long tasks in the background
 */
export function TBTMonitor({
    devOnly = true,
    warningThreshold = 50,
    criticalThreshold = 100,
    logToConsole = process.env.NODE_ENV === 'development',
    analyticsEndpoint,
}: TBTMonitorProps) {
    const stats = useTBTMonitoring(warningThreshold, criticalThreshold, logToConsole);
    const reportedRef = useRef(false);

    useEffect(() => {
        if (devOnly && process.env.NODE_ENV !== 'development') {
            return;
        }

        if (!stats || !analyticsEndpoint || reportedRef.current) {
            return;
        }

        // Report to analytics if TBT is high
        if (stats.totalBlockingTime > 200 || stats.tasksOver200ms > 0) {
            reportedRef.current = true;

            fetch(analyticsEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    type: 'tbt_violation',
                    totalBlockingTime: Math.round(stats.totalBlockingTime),
                    maxTaskDuration: Math.round(stats.maxTaskDuration),
                    tasksOver200ms: stats.tasksOver200ms,
                    page: window.location.pathname,
                    timestamp: Date.now(),
                }),
                keepalive: true,
            }).catch(() => {
                // Silently fail
            });
        }
    }, [stats, analyticsEndpoint, devOnly]);

    // Debug overlay in development
    if (process.env.NODE_ENV === 'development' && stats && stats.totalBlockingTime > 0) {
        return (
            <div
                style={{
                    position: 'fixed',
                    bottom: '8px',
                    right: '8px',
                    zIndex: 9999,
                    padding: '8px 12px',
                    background: stats.tasksOver200ms > 0 ? 'rgba(239,68,68,0.9)' : 'rgba(34,197,94,0.9)',
                    color: 'white',
                    fontSize: '12px',
                    fontFamily: 'monospace',
                    borderRadius: '4px',
                    pointerEvents: 'none',
                }}
            >
                TBT: {Math.round(stats.totalBlockingTime)}ms |
                Max: {Math.round(stats.maxTaskDuration)}ms |
                &gt;200ms: {stats.tasksOver200ms}
            </div>
        );
    }

    return null;
}

/**
 * Yield control to the main thread to break up long tasks
 */
export async function yieldToMain(throttleMs = 0): Promise<void> {
    return new Promise((resolve) => {
        if (throttleMs > 0) {
            setTimeout(resolve, throttleMs);
        } else if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
            (
                window as Window & {
                    requestIdleCallback: (cb: () => void) => number;
                }
            ).requestIdleCallback(() => resolve());
        } else {
            setTimeout(resolve, 0);
        }
    });
}

/**
 * Chunk large arrays into smaller pieces with yielding
 */
export async function processInChunks<T, R>(
    items: T[],
    processor: (item: T) => R,
    chunkSize = 50,
    throttleMs = 0
): Promise<R[]> {
    const results: R[] = [];

    for (let i = 0; i < items.length; i += chunkSize) {
        const chunk = items.slice(i, i + chunkSize);

        // Process chunk synchronously
        for (const item of chunk) {
            results.push(processor(item));
        }

        // Yield after each chunk
        if (i + chunkSize < items.length) {
            await yieldToMain(throttleMs);
        }
    }

    return results;
}

/**
 * Schedule a task to run during idle time
 */
export function scheduleIdleTask(
    task: () => void,
    timeout = 2000
): { cancel: () => void } {
    if (typeof window === 'undefined') {
        const timeoutId = setTimeout(task, 0);
        return { cancel: () => clearTimeout(timeoutId) };
    }

    if ('requestIdleCallback' in window) {
        const id = (
            window as Window & {
                requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number;
                cancelIdleCallback: (id: number) => void;
            }
        ).requestIdleCallback(task, { timeout });

        return {
            cancel: () => {
                (
                    window as Window & { cancelIdleCallback: (id: number) => void }
                ).cancelIdleCallback(id);
            },
        };
    } else {
        const timeoutId = setTimeout(task, Math.min(timeout, 100));
        return { cancel: () => clearTimeout(timeoutId) };
    }
}
