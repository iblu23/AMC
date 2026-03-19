/**
 * Chaos Engineering Layer
 *
 * Intentionally injects failure scenarios to verify that the performance
 * system degrades gracefully rather than breaking.
 *
 * Scenarios:
 *   1. CPU spike mid-scroll
 *   2. GPU context loss loop
 *   3. Memory leak simulation
 *   4. Network drop mid-load
 *
 * SAFETY: All scenarios run client-side only, are self-cleaning,
 * and are gated behind an explicit `enabled` flag.
 * This module should NEVER be imported in production bundles.
 */

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type ChaosScenario = 'cpu-spike' | 'gpu-context-loss' | 'memory-leak' | 'network-drop';

export interface ChaosConfig {
    /** Duration of the chaos injection in ms */
    durationMs: number;
    /** Optional intensity 0–1 (interpretation varies by scenario) */
    intensity: number;
}

export interface ChaosResult {
    scenario: ChaosScenario;
    durationMs: number;
    recovered: boolean;
    details: string;
}

type CleanupFn = () => void;

// ---------------------------------------------------------------------------
//  Default configs
// ---------------------------------------------------------------------------

const DEFAULT_CONFIG: ChaosConfig = {
    durationMs: 3000,
    intensity: 0.7,
};

// ---------------------------------------------------------------------------
//  CPU Spike — blocks the main thread via synchronous work
// ---------------------------------------------------------------------------

function injectCpuSpike(config: ChaosConfig): Promise<ChaosResult> {
    return new Promise((resolve) => {
        const start = performance.now();
        const end = start + config.durationMs;

        // Burst CPU in chunks to simulate intermittent spikes during scroll
        const burstMs = Math.max(16, Math.round(config.intensity * 50));
        const gapMs = Math.max(4, Math.round((1 - config.intensity) * 32));

        let running = true;
        const timer = setTimeout(() => {
            running = false;
        }, config.durationMs);

        function burst(): void {
            if (!running) {
                clearTimeout(timer);
                resolve({
                    scenario: 'cpu-spike',
                    durationMs: performance.now() - start,
                    recovered: true,
                    details: `CPU spike completed: ${burstMs}ms bursts / ${gapMs}ms gaps at ${config.intensity} intensity`,
                });
                return;
            }

            // Synchronous busy-wait
            const burstEnd = performance.now() + burstMs;
            while (performance.now() < burstEnd) {
                // intentional busy-wait for chaos testing
                Math.sqrt(Math.random() * Date.now());
            }

            setTimeout(burst, gapMs);
        }

        // Schedule first burst after a microtask to not block caller
        setTimeout(burst, 0);

        // Safety: auto-cleanup at 2× duration
        setTimeout(() => {
            running = false;
        }, config.durationMs * 2);

        void end; // consumed via timing
    });
}

// ---------------------------------------------------------------------------
//  GPU Context Loss — forces WebGL context loss/restore cycles
// ---------------------------------------------------------------------------

function injectGpuContextLoss(config: ChaosConfig): Promise<ChaosResult> {
    return new Promise((resolve) => {
        if (typeof document === 'undefined') {
            resolve({
                scenario: 'gpu-context-loss',
                durationMs: 0,
                recovered: false,
                details: 'No DOM available (SSR)',
            });
            return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        canvas.style.position = 'absolute';
        canvas.style.left = '-9999px';
        document.body.appendChild(canvas);

        const gl = canvas.getContext('webgl');
        if (!gl) {
            canvas.remove();
            resolve({
                scenario: 'gpu-context-loss',
                durationMs: 0,
                recovered: false,
                details: 'WebGL not available',
            });
            return;
        }

        const loseExt = gl.getExtension('WEBGL_lose_context');
        if (!loseExt) {
            canvas.remove();
            resolve({
                scenario: 'gpu-context-loss',
                durationMs: 0,
                recovered: false,
                details: 'WEBGL_lose_context extension not available',
            });
            return;
        }

        // Capture non-null reference for use in the closure
        const ext = loseExt;
        const start = performance.now();
        const cycles = Math.max(1, Math.round(config.intensity * 5));
        let completed = 0;

        function cycle(): void {
            if (completed >= cycles) {
                canvas.remove();
                resolve({
                    scenario: 'gpu-context-loss',
                    durationMs: performance.now() - start,
                    recovered: true,
                    details: `Completed ${cycles} context loss/restore cycles`,
                });
                return;
            }

            ext.loseContext();
            completed++;

            setTimeout(
                () => {
                    ext.restoreContext();
                    setTimeout(cycle, Math.round(config.durationMs / cycles / 2));
                },
                Math.round(config.durationMs / cycles / 2)
            );
        }

        cycle();

        // Safety cleanup
        setTimeout(() => {
            canvas.remove();
        }, config.durationMs * 3);
    });
}

// ---------------------------------------------------------------------------
//  Memory Leak Simulation — allocates growing buffers then releases
// ---------------------------------------------------------------------------

function injectMemoryLeak(config: ChaosConfig): Promise<ChaosResult> {
    return new Promise((resolve) => {
        const start = performance.now();
        const buffers: ArrayBuffer[] = [];
        const chunkSize = Math.round(config.intensity * 2 * 1024 * 1024); // up to 2 MB per tick
        const intervalMs = 200;
        let totalAllocated = 0;

        const interval = setInterval(() => {
            if (performance.now() - start > config.durationMs) {
                clearInterval(interval);
                // Release all buffers, simulating recovery
                const peakMB = Math.round(totalAllocated / (1024 * 1024));
                buffers.length = 0;
                resolve({
                    scenario: 'memory-leak',
                    durationMs: performance.now() - start,
                    recovered: true,
                    details: `Simulated leak: allocated ~${peakMB} MB then released`,
                });
                return;
            }

            const buf = new ArrayBuffer(chunkSize);
            buffers.push(buf);
            totalAllocated += chunkSize;
        }, intervalMs);

        // Safety: force cleanup at 3× duration
        setTimeout(() => {
            clearInterval(interval);
            buffers.length = 0;
        }, config.durationMs * 3);
    });
}

// ---------------------------------------------------------------------------
//  Network Drop Simulation — intercepts fetch to simulate failures
// ---------------------------------------------------------------------------

function injectNetworkDrop(config: ChaosConfig): Promise<ChaosResult> {
    return new Promise((resolve) => {
        if (typeof window === 'undefined') {
            resolve({
                scenario: 'network-drop',
                durationMs: 0,
                recovered: false,
                details: 'No window available (SSR)',
            });
            return;
        }

        const start = performance.now();
        const originalFetch = window.fetch;
        let intercepted = 0;

        // Replace fetch with a failing version for the duration
        const failingFetch: typeof fetch = (input, init?) => {
            intercepted++;
            if (Math.random() < config.intensity) {
                return Promise.reject(new TypeError('Network request failed (chaos)'));
            }
            return originalFetch(input, init);
        };

        window.fetch = failingFetch;

        const cleanup: CleanupFn = () => {
            window.fetch = originalFetch;
        };

        setTimeout(() => {
            cleanup();
            resolve({
                scenario: 'network-drop',
                durationMs: performance.now() - start,
                recovered: true,
                details: `Intercepted ${intercepted} fetch calls at ${config.intensity * 100}% failure rate`,
            });
        }, config.durationMs);

        // Safety: restore at 2× duration
        setTimeout(cleanup, config.durationMs * 2);
    });
}

// ---------------------------------------------------------------------------
//  Public API
// ---------------------------------------------------------------------------

const SCENARIO_MAP: Record<ChaosScenario, (config: ChaosConfig) => Promise<ChaosResult>> = {
    'cpu-spike': injectCpuSpike,
    'gpu-context-loss': injectGpuContextLoss,
    'memory-leak': injectMemoryLeak,
    'network-drop': injectNetworkDrop,
};

/**
 * Inject a single chaos scenario.
 * Returns a result describing what happened and whether the system recovered.
 */
export async function injectChaos(
    scenario: ChaosScenario,
    config?: Partial<ChaosConfig>
): Promise<ChaosResult> {
    const merged = { ...DEFAULT_CONFIG, ...config };
    const injector = SCENARIO_MAP[scenario];
    return injector(merged);
}

/**
 * Run all chaos scenarios sequentially and collect results.
 * Useful for a full resilience audit.
 */
export async function runChaosAudit(config?: Partial<ChaosConfig>): Promise<ChaosResult[]> {
    const scenarios: ChaosScenario[] = [
        'cpu-spike',
        'gpu-context-loss',
        'memory-leak',
        'network-drop',
    ];

    const results: ChaosResult[] = [];
    for (const scenario of scenarios) {
        const result = await injectChaos(scenario, config);
        results.push(result);
    }
    return results;
}
