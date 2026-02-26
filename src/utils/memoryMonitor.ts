/**
 * Memory monitoring utility using the Performance.measureUserAgentSpecificMemory API.
 *
 * This is a cross-origin isolated API (requires COEP/COOP headers).
 * Falls back gracefully when unavailable.
 *
 * @see https://web.dev/monitor-total-page-memory-usage/
 */

import { logger } from '../lib/client-logger';

interface MemoryBreakdown {
    bytes: number;
    types: string[];
}

interface MemoryMeasurement {
    bytes: number;
    breakdown: MemoryBreakdown[];
}

interface MemorySnapshot {
    totalBytes: number;
    totalMB: number;
    breakdown: Array<{ bytes: number; types: string[] }>;
    timestamp: number;
}

interface MemoryTrend {
    snapshots: MemorySnapshot[];
    averageMB: number;
    peakMB: number;
    currentMB: number;
    isGrowing: boolean;
}

const MAX_SNAPSHOTS = 50;

let snapshots: MemorySnapshot[] = [];
let monitorInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Check whether the measureUserAgentSpecificMemory API is available.
 */
export function isMemoryAPIAvailable(): boolean {
    return (
        typeof performance !== 'undefined' &&
        typeof (performance as unknown as Record<string, unknown>)
            .measureUserAgentSpecificMemory === 'function'
    );
}

/**
 * Perform a single memory measurement.
 * Returns null if the API is unavailable.
 */
export async function measureMemory(): Promise<MemorySnapshot | null> {
    if (!isMemoryAPIAvailable()) {
        return getFallbackMemory();
    }

    try {
        const measurement = await (
            performance as unknown as {
                measureUserAgentSpecificMemory: () => Promise<MemoryMeasurement>;
            }
        ).measureUserAgentSpecificMemory();

        const snapshot: MemorySnapshot = {
            totalBytes: measurement.bytes,
            totalMB: Math.round((measurement.bytes / (1024 * 1024)) * 100) / 100,
            breakdown: measurement.breakdown.map((b) => ({
                bytes: b.bytes,
                types: b.types,
            })),
            timestamp: Date.now(),
        };

        snapshots.push(snapshot);
        if (snapshots.length > MAX_SNAPSHOTS) {
            snapshots = snapshots.slice(-MAX_SNAPSHOTS);
        }

        return snapshot;
    } catch {
        return getFallbackMemory();
    }
}

/**
 * Fallback using the legacy `performance.memory` (Chromium-only, non-standard).
 */
function getFallbackMemory(): MemorySnapshot | null {
    const perfMemory = (performance as unknown as Record<string, unknown>).memory as
        | { usedJSHeapSize: number; totalJSHeapSize: number; jsHeapSizeLimit: number }
        | undefined;

    if (!perfMemory) return null;

    const snapshot: MemorySnapshot = {
        totalBytes: perfMemory.usedJSHeapSize,
        totalMB: Math.round((perfMemory.usedJSHeapSize / (1024 * 1024)) * 100) / 100,
        breakdown: [
            {
                bytes: perfMemory.usedJSHeapSize,
                types: ['JS heap (used)'],
            },
            {
                bytes: perfMemory.totalJSHeapSize,
                types: ['JS heap (total)'],
            },
        ],
        timestamp: Date.now(),
    };

    snapshots.push(snapshot);
    if (snapshots.length > MAX_SNAPSHOTS) {
        snapshots = snapshots.slice(-MAX_SNAPSHOTS);
    }

    return snapshot;
}

/**
 * Start periodic memory monitoring.
 * @param intervalMs - Sampling interval (default 30 s)
 */
export function startMemoryMonitoring(intervalMs = 30_000): void {
    if (monitorInterval) return;

    monitorInterval = setInterval(async () => {
        const snapshot = await measureMemory();
        if (snapshot) {
            if (snapshot.totalMB > 200) {
                logger.warn(`[MemoryMonitor] High memory usage: ${snapshot.totalMB} MB`);
            }
        }
    }, intervalMs);

    measureMemory();
}

/**
 * Stop periodic memory monitoring.
 */
export function stopMemoryMonitoring(): void {
    if (monitorInterval) {
        clearInterval(monitorInterval);
        monitorInterval = null;
    }
}

/**
 * Retrieve the memory trend from collected snapshots.
 */
export function getMemoryTrend(): MemoryTrend {
    if (snapshots.length === 0) {
        return {
            snapshots: [],
            averageMB: 0,
            peakMB: 0,
            currentMB: 0,
            isGrowing: false,
        };
    }

    const mbValues = snapshots.map((s) => s.totalMB);
    const averageMB =
        Math.round((mbValues.reduce((a, b) => a + b, 0) / mbValues.length) * 100) / 100;
    const peakMB = Math.max(...mbValues);
    const currentMB = mbValues[mbValues.length - 1];

    let isGrowing = false;
    if (snapshots.length >= 5) {
        const recent = mbValues.slice(-5);
        const diffs = recent.slice(1).map((v, i) => v - recent[i]);
        isGrowing = diffs.filter((d) => d > 0).length >= 3;
    }

    return {
        snapshots: [...snapshots],
        averageMB,
        peakMB,
        currentMB,
        isGrowing,
    };
}

/**
 * Clear all collected memory snapshots.
 */
export function clearMemorySnapshots(): void {
    snapshots = [];
}
