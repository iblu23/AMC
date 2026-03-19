/**
 * Memory Intelligence System
 *
 * Upgrades the basic memory monitor with:
 *   1. Predictive cleanup — triggers GC-friendly disposal before pressure hits
 *   2. GPU resource disposal prioritization — manages WebGL/canvas resource lifecycle
 *   3. Cache aging — evicts stale entries based on access recency & frequency
 *
 * Integrates with the PerformanceOrchestrator via the MemoryPressure signal.
 */

import type { MemoryPressure } from './PerformanceOrchestrator';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type ResourcePriority = 'critical' | 'high' | 'medium' | 'low';

export interface DisposableResource {
    /** Unique key for this resource */
    id: string;
    /** Disposal priority — lower priorities are freed first */
    priority: ResourcePriority;
    /** Approximate byte cost of this resource */
    estimatedBytes: number;
    /** Whether this is a GPU resource (WebGL texture, canvas, etc.) */
    gpu: boolean;
    /** Cleanup callback — must be idempotent */
    dispose: () => void;
}

export interface CacheEntry<T = unknown> {
    key: string;
    value: T;
    sizeBytes: number;
    createdAt: number;
    lastAccessedAt: number;
    accessCount: number;
}

export interface MemoryIntelligenceConfig {
    /** Polling interval for memory checks (ms). Default: 5000 */
    pollInterval: number;
    /** Memory ratio at which predictive cleanup begins. Default: 0.55 */
    predictiveThreshold: number;
    /** Memory ratio at which moderate pressure is declared. Default: 0.65 */
    moderateThreshold: number;
    /** Memory ratio at which critical pressure is declared. Default: 0.85 */
    criticalThreshold: number;
    /** Maximum cache age in ms before forced eviction. Default: 5 min */
    maxCacheAgeMs: number;
    /** Maximum total cache size in bytes. Default: 50 MB */
    maxCacheSizeBytes: number;
}

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const DEFAULT_CONFIG: MemoryIntelligenceConfig = {
    pollInterval: 5_000,
    predictiveThreshold: 0.55,
    moderateThreshold: 0.65,
    criticalThreshold: 0.85,
    maxCacheAgeMs: 5 * 60 * 1000,
    maxCacheSizeBytes: 50 * 1024 * 1024,
};

const PRIORITY_ORDER: ResourcePriority[] = ['low', 'medium', 'high', 'critical'];

// ---------------------------------------------------------------------------
//  Memory ratio detection
// ---------------------------------------------------------------------------

interface PerfMemory {
    usedJSHeapSize: number;
    jsHeapSizeLimit: number;
}

function getMemoryRatio(): number | null {
    if (typeof performance === 'undefined') return null;
    const mem = (performance as Performance & { memory?: PerfMemory }).memory;
    if (!mem || mem.jsHeapSizeLimit === 0) return null;
    return mem.usedJSHeapSize / mem.jsHeapSizeLimit;
}

// ---------------------------------------------------------------------------
//  Memory Intelligence class
// ---------------------------------------------------------------------------

export class MemoryIntelligence {
    private config: MemoryIntelligenceConfig;
    private resources = new Map<string, DisposableResource>();
    private cache = new Map<string, CacheEntry>();
    private ratioHistory: number[] = [];
    private pollId: ReturnType<typeof setInterval> | null = null;
    private pressureListeners = new Set<(pressure: MemoryPressure) => void>();
    private lastPressure: MemoryPressure = 'none';

    constructor(config?: Partial<MemoryIntelligenceConfig>) {
        this.config = { ...DEFAULT_CONFIG, ...config };
    }

    // -----------------------------------------------------------------------
    //  Lifecycle
    // -----------------------------------------------------------------------

    start(): void {
        if (typeof window === 'undefined' || this.pollId !== null) return;
        this.pollId = setInterval(() => this.tick(), this.config.pollInterval);
        this.tick();
    }

    dispose(): void {
        if (this.pollId !== null) {
            clearInterval(this.pollId);
            this.pollId = null;
        }
        this.resources.clear();
        this.cache.clear();
        this.pressureListeners.clear();
    }

    onPressureChange(listener: (pressure: MemoryPressure) => void): () => void {
        this.pressureListeners.add(listener);
        return () => this.pressureListeners.delete(listener);
    }

    /** Current computed pressure level. */
    getPressure(): MemoryPressure {
        return this.lastPressure;
    }

    // -----------------------------------------------------------------------
    //  Resource registry — GPU & general disposable resources
    // -----------------------------------------------------------------------

    registerResource(resource: DisposableResource): void {
        this.resources.set(resource.id, resource);
    }

    unregisterResource(id: string): void {
        this.resources.delete(id);
    }

    // -----------------------------------------------------------------------
    //  Cache with aging
    // -----------------------------------------------------------------------

    cacheGet<T>(key: string): T | undefined {
        const entry = this.cache.get(key);
        if (!entry) return undefined;

        // Check staleness
        if (Date.now() - entry.createdAt > this.config.maxCacheAgeMs) {
            this.cache.delete(key);
            return undefined;
        }

        entry.lastAccessedAt = Date.now();
        entry.accessCount++;
        return entry.value as T;
    }

    cacheSet<T>(key: string, value: T, sizeBytes: number): void {
        // Evict if over budget before inserting
        this.enforceMaxCacheSize(sizeBytes);

        this.cache.set(key, {
            key,
            value,
            sizeBytes,
            createdAt: Date.now(),
            lastAccessedAt: Date.now(),
            accessCount: 1,
        });
    }

    cacheDelete(key: string): void {
        this.cache.delete(key);
    }

    cacheClear(): void {
        this.cache.clear();
    }

    // -----------------------------------------------------------------------
    //  Core tick — runs every pollInterval
    // -----------------------------------------------------------------------

    private tick(): void {
        const ratio = getMemoryRatio();
        if (ratio !== null) {
            this.ratioHistory.push(ratio);
            if (this.ratioHistory.length > 20) {
                this.ratioHistory = this.ratioHistory.slice(-20);
            }
        }

        const pressure = this.computePressure(ratio);

        // Predictive cleanup: if trend is rising, start early disposal
        if (ratio !== null && ratio > this.config.predictiveThreshold) {
            const trend = this.getMemoryTrend();
            if (trend === 'rising') {
                this.performPredictiveCleanup(ratio);
            }
        }

        // Reactive cleanup on pressure
        if (pressure === 'moderate') {
            this.evictStaleCacheEntries();
        } else if (pressure === 'critical') {
            this.evictStaleCacheEntries();
            this.disposeByPriority('medium');
        }

        if (pressure !== this.lastPressure) {
            this.lastPressure = pressure;
            this.pressureListeners.forEach((fn) => fn(pressure));
        }
    }

    private computePressure(ratio: number | null): MemoryPressure {
        if (ratio === null) return 'none';
        if (ratio >= this.config.criticalThreshold) return 'critical';
        if (ratio >= this.config.moderateThreshold) return 'moderate';
        return 'none';
    }

    // -----------------------------------------------------------------------
    //  Predictive cleanup
    // -----------------------------------------------------------------------

    private getMemoryTrend(): 'rising' | 'falling' | 'stable' {
        if (this.ratioHistory.length < 4) return 'stable';

        const recent = this.ratioHistory.slice(-6);
        let increases = 0;
        for (let i = 1; i < recent.length; i++) {
            if (recent[i] > recent[i - 1]) increases++;
        }

        if (increases >= Math.ceil(recent.length * 0.6)) return 'rising';
        if (increases <= Math.floor(recent.length * 0.2)) return 'falling';
        return 'stable';
    }

    private performPredictiveCleanup(currentRatio: number): void {
        // Step 1: evict stale cache entries
        this.evictStaleCacheEntries();

        // Step 2: if still above predictive threshold, dispose low-priority resources
        if (currentRatio > this.config.predictiveThreshold + 0.05) {
            this.disposeByPriority('low');
        }

        // Step 3: if nearing moderate, also dispose GPU low-priority first
        if (currentRatio > this.config.moderateThreshold - 0.05) {
            this.disposeGpuResources('low');
        }
    }

    // -----------------------------------------------------------------------
    //  GPU resource disposal — prioritized
    // -----------------------------------------------------------------------

    /**
     * Dispose GPU resources up to (and including) the given priority ceiling.
     * GPU resources are freed before CPU-only resources because GPU memory
     * exhaustion causes catastrophic failures (context loss).
     */
    private disposeGpuResources(maxPriority: ResourcePriority): void {
        const ceiling = PRIORITY_ORDER.indexOf(maxPriority);
        const gpuResources = Array.from(this.resources.values())
            .filter((r) => r.gpu && PRIORITY_ORDER.indexOf(r.priority) <= ceiling)
            .sort((a, b) => {
                // Dispose lowest priority first, then largest byte cost
                const pa = PRIORITY_ORDER.indexOf(a.priority);
                const pb = PRIORITY_ORDER.indexOf(b.priority);
                return pa !== pb ? pa - pb : b.estimatedBytes - a.estimatedBytes;
            });

        for (const resource of gpuResources) {
            resource.dispose();
            this.resources.delete(resource.id);
        }
    }

    /**
     * Dispose all registered resources up to the given priority ceiling.
     * GPU resources are freed first within each priority tier.
     */
    private disposeByPriority(maxPriority: ResourcePriority): void {
        const ceiling = PRIORITY_ORDER.indexOf(maxPriority);
        const eligible = Array.from(this.resources.values())
            .filter((r) => PRIORITY_ORDER.indexOf(r.priority) <= ceiling)
            .sort((a, b) => {
                const pa = PRIORITY_ORDER.indexOf(a.priority);
                const pb = PRIORITY_ORDER.indexOf(b.priority);
                if (pa !== pb) return pa - pb;
                // GPU resources first within same priority
                if (a.gpu !== b.gpu) return a.gpu ? -1 : 1;
                return b.estimatedBytes - a.estimatedBytes;
            });

        for (const resource of eligible) {
            resource.dispose();
            this.resources.delete(resource.id);
        }
    }

    // -----------------------------------------------------------------------
    //  Cache aging & eviction
    // -----------------------------------------------------------------------

    private evictStaleCacheEntries(): void {
        const now = Date.now();
        const maxAge = this.config.maxCacheAgeMs;

        for (const [key, entry] of this.cache) {
            if (now - entry.createdAt > maxAge) {
                this.cache.delete(key);
            }
        }
    }

    /**
     * Enforce max cache size by evicting lowest-score entries.
     * Score = accessCount / age — frequently accessed recent entries survive.
     */
    private enforceMaxCacheSize(incomingBytes: number): void {
        let totalSize = 0;
        for (const entry of this.cache.values()) {
            totalSize += entry.sizeBytes;
        }

        if (totalSize + incomingBytes <= this.config.maxCacheSizeBytes) return;

        // Score and sort: lowest score evicted first
        const entries = Array.from(this.cache.values()).sort((a, b) => {
            return this.cacheScore(a) - this.cacheScore(b);
        });

        let freed = 0;
        const target = totalSize + incomingBytes - this.config.maxCacheSizeBytes;

        for (const entry of entries) {
            if (freed >= target) break;
            freed += entry.sizeBytes;
            this.cache.delete(entry.key);
        }
    }

    private cacheScore(entry: CacheEntry): number {
        const ageMs = Math.max(1, Date.now() - entry.createdAt);
        const recencyMs = Math.max(1, Date.now() - entry.lastAccessedAt);
        // Favor frequently accessed, recently used entries
        return (entry.accessCount / (ageMs / 1000)) * (1000 / recencyMs);
    }
}
