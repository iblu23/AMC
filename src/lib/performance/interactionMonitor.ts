/**
 * INP Optimization Layer — Interaction Monitor
 *
 * Tracks Interaction to Next Paint (INP) metrics using the Event Timing API.
 * Monitors click→paint, scroll→paint, and input delay. When INP degrades
 * past configurable thresholds, emits degradation recommendations:
 *   - disable heavy hover effects
 *   - remove parallax
 *   - reduce shadow complexity
 *
 * @see BROWSER_PERFORMANCE_STRATEGY.md §6
 */

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export interface InteractionSample {
    /** Event type that initiated the interaction (pointerdown, keydown, etc.) */
    eventType: string;
    /** Total interaction duration: input delay + processing + presentation */
    durationMs: number;
    /** Input delay portion only (event timestamp → handler start) */
    inputDelayMs: number;
    /** Processing time (handler start → handler end) */
    processingMs: number;
    /** Presentation delay (handler end → next paint) */
    presentationDelayMs: number;
    /** Wall-clock timestamp */
    timestamp: number;
}

export type INPRating = 'good' | 'needs-improvement' | 'poor';

export interface INPSnapshot {
    /** Current estimated INP value (ms) — p98 of interactions */
    inpMs: number;
    /** Human-readable rating */
    rating: INPRating;
    /** Total interactions tracked this session */
    interactionCount: number;
    /** Degradation recommendations currently active */
    degradations: INPDegradations;
}

export interface INPDegradations {
    /** Disable heavy :hover effects (box-shadow transitions, transforms) */
    disableHoverEffects: boolean;
    /** Remove parallax scrolling layers */
    removeParallax: boolean;
    /** Reduce shadow complexity (fewer/simpler box-shadows) */
    reduceShadows: boolean;
}

export interface InteractionMonitorOptions {
    /** INP threshold for "needs-improvement" in ms. Default: 200 */
    thresholdNeedsImprovementMs?: number;
    /** INP threshold for "poor" in ms. Default: 500 */
    thresholdPoorMs?: number;
    /** Maximum number of interaction samples to keep. Default: 300 */
    maxSamples?: number;
    /** How often (ms) to re-evaluate and notify. Default: 2000 */
    evaluationIntervalMs?: number;
    /** Called when degradation recommendations change. */
    onDegradationChange?: (snapshot: INPSnapshot) => void;
}

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const DEFAULT_THRESHOLD_NEEDS_IMPROVEMENT_MS = 200;
const DEFAULT_THRESHOLD_POOR_MS = 500;
const DEFAULT_MAX_SAMPLES = 300;
const DEFAULT_EVALUATION_INTERVAL_MS = 2000;

/** Interactions that trigger INP tracking (matches Chrome's INP definition) */
const INP_EVENT_TYPES = new Set(['pointerdown', 'pointerup', 'click', 'keydown', 'keyup']);

// ---------------------------------------------------------------------------
//  Helpers
// ---------------------------------------------------------------------------

function computeP98(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const idx = Math.min(Math.ceil(sorted.length * 0.98) - 1, sorted.length - 1);
    return sorted[idx];
}

function rateINP(inpMs: number, thresholdNI: number, thresholdPoor: number): INPRating {
    if (inpMs <= thresholdNI) return 'good';
    if (inpMs <= thresholdPoor) return 'needs-improvement';
    return 'poor';
}

function computeDegradations(
    rating: INPRating,
    inpMs: number,
    thresholdPoor: number
): INPDegradations {
    if (rating === 'good') {
        return { disableHoverEffects: false, removeParallax: false, reduceShadows: false };
    }

    if (rating === 'poor') {
        return { disableHoverEffects: true, removeParallax: true, reduceShadows: true };
    }

    // needs-improvement — progressive degradation based on severity
    const severity = inpMs / thresholdPoor; // 0.4–1.0 in this band
    return {
        disableHoverEffects: severity > 0.7,
        removeParallax: severity > 0.5,
        reduceShadows: severity > 0.6,
    };
}

// ---------------------------------------------------------------------------
//  Event Timing API types (not yet in all TS libs)
// ---------------------------------------------------------------------------

interface PerformanceEventTimingEntry extends PerformanceEntry {
    readonly processingStart: number;
    readonly processingEnd: number;
    readonly interactionId: number;
    readonly cancelable: boolean;
}

// ---------------------------------------------------------------------------
//  Interaction Monitor
// ---------------------------------------------------------------------------

export class InteractionMonitor {
    private samples: InteractionSample[] = [];
    private interactionDurations = new Map<number, number>();

    private readonly thresholdNI: number;
    private readonly thresholdPoor: number;
    private readonly maxSamples: number;
    private readonly evaluationIntervalMs: number;

    private observer: PerformanceObserver | null = null;
    private evaluationTimer: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<(snapshot: INPSnapshot) => void>();
    private lastDegradations: INPDegradations = {
        disableHoverEffects: false,
        removeParallax: false,
        reduceShadows: false,
    };
    private running = false;

    constructor(options?: InteractionMonitorOptions) {
        this.thresholdNI =
            options?.thresholdNeedsImprovementMs ?? DEFAULT_THRESHOLD_NEEDS_IMPROVEMENT_MS;
        this.thresholdPoor = options?.thresholdPoorMs ?? DEFAULT_THRESHOLD_POOR_MS;
        this.maxSamples = options?.maxSamples ?? DEFAULT_MAX_SAMPLES;
        this.evaluationIntervalMs = options?.evaluationIntervalMs ?? DEFAULT_EVALUATION_INTERVAL_MS;

        if (options?.onDegradationChange) {
            this.listeners.add(options.onDegradationChange);
        }
    }

    // -----------------------------------------------------------------------
    //  Public API
    // -----------------------------------------------------------------------

    /** Start observing interactions. Call once on mount. */
    start(): void {
        if (this.running) return;
        if (typeof window === 'undefined' || typeof PerformanceObserver === 'undefined') return;

        // Check for Event Timing API support
        const supported = PerformanceObserver.supportedEntryTypes;
        if (!supported?.includes('event')) return;

        this.running = true;

        this.observer = new PerformanceObserver((list) => {
            const entries = list.getEntries() as PerformanceEventTimingEntry[];
            for (const entry of entries) {
                this.processEntry(entry);
            }
        });

        // Check if buffered option is supported (it may not be in all browsers)
        const observeOptions = { type: 'event' } as PerformanceObserverInit;
        // Try to use buffered if supported, otherwise fall back to unbuffered
        try {
            this.observer.observe({ ...observeOptions, buffered: true });
        } catch (e) {
            // Buffered not supported, observe without it
            this.observer.observe(observeOptions);
        }

        this.evaluationTimer = setInterval(() => {
            this.evaluateAndNotify();
        }, this.evaluationIntervalMs);
    }

    /** Stop monitoring and clean up. */
    dispose(): void {
        this.running = false;
        this.observer?.disconnect();
        this.observer = null;
        if (this.evaluationTimer !== null) clearInterval(this.evaluationTimer);
        this.evaluationTimer = null;
        this.listeners.clear();
        this.samples = [];
        this.interactionDurations.clear();
    }

    /** Subscribe to INP snapshot changes. Returns unsubscribe function. */
    subscribe(listener: (snapshot: INPSnapshot) => void): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Get current INP snapshot without triggering a notification cycle. */
    getSnapshot(): INPSnapshot {
        return this.buildSnapshot();
    }

    /** Get raw interaction samples (for telemetry). */
    getSamples(): ReadonlyArray<InteractionSample> {
        return this.samples;
    }

    /** Get current degradation recommendations. */
    getDegradations(): Readonly<INPDegradations> {
        return { ...this.lastDegradations };
    }

    // -----------------------------------------------------------------------
    //  Entry processing
    // -----------------------------------------------------------------------

    private processEntry(entry: PerformanceEventTimingEntry): void {
        if (!INP_EVENT_TYPES.has(entry.name)) return;

        // Deduplicate by interactionId — keep the longest duration per interaction
        if (entry.interactionId) {
            const existing = this.interactionDurations.get(entry.interactionId);
            if (existing !== undefined && existing >= entry.duration) return;
            this.interactionDurations.set(entry.interactionId, entry.duration);
        }

        const inputDelay = Math.max(0, entry.processingStart - entry.startTime);
        const processing = Math.max(0, entry.processingEnd - entry.processingStart);
        const presentationDelay = Math.max(0, entry.duration - inputDelay - processing);

        const sample: InteractionSample = {
            eventType: entry.name,
            durationMs: entry.duration,
            inputDelayMs: inputDelay,
            processingMs: processing,
            presentationDelayMs: presentationDelay,
            timestamp: Date.now(),
        };

        this.samples.push(sample);

        // Bound memory
        if (this.samples.length > this.maxSamples) {
            this.samples.splice(0, this.samples.length - this.maxSamples);
        }

        // Cap interaction map similarly
        if (this.interactionDurations.size > this.maxSamples * 2) {
            const keys = Array.from(this.interactionDurations.keys());
            for (let i = 0; i < keys.length - this.maxSamples; i++) {
                this.interactionDurations.delete(keys[i]);
            }
        }
    }

    // -----------------------------------------------------------------------
    //  Evaluation
    // -----------------------------------------------------------------------

    private evaluateAndNotify(): void {
        const snapshot = this.buildSnapshot();
        const changed = this.hasDegradationsChanged(snapshot.degradations);

        if (changed) {
            this.lastDegradations = { ...snapshot.degradations };
        }

        // Always notify listeners so they have fresh metrics
        this.listeners.forEach((listener) => listener(snapshot));
    }

    private buildSnapshot(): INPSnapshot {
        const durations = this.samples.map((s) => s.durationMs);
        const inpMs = computeP98(durations);
        const rating = rateINP(inpMs, this.thresholdNI, this.thresholdPoor);
        const degradations = computeDegradations(rating, inpMs, this.thresholdPoor);

        return {
            inpMs: Math.round(inpMs),
            rating,
            interactionCount: this.samples.length,
            degradations,
        };
    }

    private hasDegradationsChanged(next: INPDegradations): boolean {
        return (
            next.disableHoverEffects !== this.lastDegradations.disableHoverEffects ||
            next.removeParallax !== this.lastDegradations.removeParallax ||
            next.reduceShadows !== this.lastDegradations.reduceShadows
        );
    }
}

// ---------------------------------------------------------------------------
//  Singleton (optional convenience)
// ---------------------------------------------------------------------------

let defaultMonitor: InteractionMonitor | null = null;

/** Get or create the default singleton InteractionMonitor. */
export function getInteractionMonitor(): InteractionMonitor {
    if (!defaultMonitor) {
        defaultMonitor = new InteractionMonitor();
    }
    return defaultMonitor;
}

/** Reset the singleton (useful for tests). */
export function resetInteractionMonitor(): void {
    defaultMonitor?.dispose();
    defaultMonitor = null;
}

// ---------------------------------------------------------------------------
//  CSS class utility — apply degradation classes to document root
// ---------------------------------------------------------------------------

const DEGRADATION_CLASS_MAP: Record<keyof INPDegradations, string> = {
    disableHoverEffects: 'inp-degrade-hover',
    removeParallax: 'inp-degrade-parallax',
    reduceShadows: 'inp-degrade-shadows',
};

/**
 * Apply or remove CSS degradation classes on `<html>` based on the
 * current INP degradation state.
 *
 * Components can use these classes via Tailwind arbitrary selectors:
 * ```css
 * .inp-degrade-hover .hover-effect { pointer-events: none; }
 * .inp-degrade-parallax .parallax-layer { transform: none !important; }
 * .inp-degrade-shadows .shadow-heavy { box-shadow: var(--shadow-light); }
 * ```
 */
export function applyDegradationClasses(degradations: INPDegradations): void {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    for (const [key, className] of Object.entries(DEGRADATION_CLASS_MAP)) {
        const active = degradations[key as keyof INPDegradations];
        if (active) {
            root.classList.add(className);
        } else {
            root.classList.remove(className);
        }
    }
}
