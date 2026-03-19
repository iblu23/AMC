/**
 * Business-Aware Performance Metrics — §15
 *
 * Correlates runtime performance signals (FPS, INP, load time) with
 * business engagement metrics (scroll depth, time on page, conversion
 * intent). When low FPS correlates with user drop-off, the system can
 * signal the orchestrator to reduce animation globally.
 *
 * Privacy: no PII is stored — only aggregate numeric counters.
 */

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export interface BusinessSnapshot {
    /** Current scroll depth as a fraction 0–1 */
    scrollDepth: number;
    /** Seconds the user has spent on the current page */
    timeOnPageSeconds: number;
    /** Whether the user has triggered a conversion intent (e.g. CTA click) */
    conversionIntent: boolean;
    /** Number of meaningful interactions (clicks, form focuses, etc.) */
    engagementInteractions: number;
}

export interface PerformanceBusinessCorrelation {
    /** Rolling average FPS during observation window */
    avgFps: number;
    /** Rolling average INP (ms) during observation window */
    avgInpMs: number;
    /** Page load time (ms) at navigation start */
    loadTimeMs: number;
    /** Maximum scroll depth reached (0–1) */
    maxScrollDepth: number;
    /** Total engagement interactions */
    totalInteractions: number;
    /** Whether conversion intent was triggered */
    converted: boolean;
    /** Time on page (seconds) */
    timeOnPage: number;
}

export interface CorrelationInsight {
    /** True when low FPS appears to correlate with reduced engagement */
    fpsDropOffDetected: boolean;
    /** True when high INP correlates with low interaction count */
    inpEngagementIssue: boolean;
    /** True when slow load correlates with shallow scroll depth */
    loadDepthIssue: boolean;
    /** Recommended action for the orchestrator */
    recommendation: 'reduce-animations' | 'reduce-inp-load' | 'optimize-lcp' | 'none';
}

export type CorrelationListener = (insight: CorrelationInsight) => void;

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

/** FPS below which we consider the experience degraded */
const LOW_FPS_THRESHOLD = 40;

/** INP above which interaction quality is poor */
const HIGH_INP_THRESHOLD_MS = 300;

/** Load time above which early bounce is expected */
const SLOW_LOAD_THRESHOLD_MS = 3000;

/** Minimum scroll depth expected for a "full page" visit */
const EXPECTED_MIN_SCROLL_DEPTH = 0.5;

/** Minimum time on page (s) before evaluation is meaningful */
const MIN_EVALUATION_TIME_S = 5;

/** Minimum interactions expected if engagement is healthy */
const MIN_HEALTHY_INTERACTIONS = 3;

const STORAGE_KEY = 'amc_biz_perf_corr' as const;
const MAX_STORED_SESSIONS = 20;

// ---------------------------------------------------------------------------
//  Business Metrics Tracker
// ---------------------------------------------------------------------------

export class BusinessMetricsTracker {
    private scrollDepth = 0;
    private maxScrollDepth = 0;
    private timeOnPageStart = 0;
    private interactions = 0;
    private conversionIntent = false;
    private fpsSamples: number[] = [];
    private inpSamples: number[] = [];
    private loadTimeMs = 0;
    private evaluationTimer: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<CorrelationListener>();
    private lastInsight: CorrelationInsight = {
        fpsDropOffDetected: false,
        inpEngagementIssue: false,
        loadDepthIssue: false,
        recommendation: 'none',
    };

    // DOM event handlers (bound for cleanup)
    private onScroll = (): void => {
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (docHeight > 0) {
            this.scrollDepth = Math.min(1, window.scrollY / docHeight);
            this.maxScrollDepth = Math.max(this.maxScrollDepth, this.scrollDepth);
        }
    };

    private onInteraction = (): void => {
        this.interactions++;
    };

    private onConversionClick = (e: Event): void => {
        const target = e.target as HTMLElement;
        if (target.closest('[data-conversion]') || target.closest('a[href*="contact"]')) {
            this.conversionIntent = true;
        }
    };

    /** Start tracking. Call once on mount. */
    start(): void {
        if (typeof window === 'undefined') return;

        this.timeOnPageStart = performance.now();
        this.loadTimeMs = this.measureLoadTime();

        window.addEventListener('scroll', this.onScroll, { passive: true });
        window.addEventListener('click', this.onInteraction, { passive: true });
        window.addEventListener('click', this.onConversionClick, { passive: true });
        window.addEventListener('focusin', this.onInteraction, { passive: true });

        // Evaluate correlations every 5 seconds
        this.evaluationTimer = setInterval(() => this.evaluate(), 5000);
    }

    /** Stop tracking and persist session data. */
    dispose(): void {
        if (typeof window === 'undefined') return;

        this.persistSession();

        window.removeEventListener('scroll', this.onScroll);
        window.removeEventListener('click', this.onInteraction);
        window.removeEventListener('click', this.onConversionClick);
        window.removeEventListener('focusin', this.onInteraction);

        if (this.evaluationTimer !== null) {
            clearInterval(this.evaluationTimer);
            this.evaluationTimer = null;
        }
        this.listeners.clear();
    }

    /** Feed an FPS sample from the orchestrator. */
    recordFps(fps: number): void {
        this.fpsSamples.push(fps);
        if (this.fpsSamples.length > 120) this.fpsSamples.shift();
    }

    /** Feed an INP sample from the interaction monitor. */
    recordInp(inpMs: number): void {
        this.inpSamples.push(inpMs);
        if (this.inpSamples.length > 60) this.inpSamples.shift();
    }

    /** Subscribe to correlation insights. */
    onInsight(listener: CorrelationListener): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Get the latest insight without subscribing. */
    getLatestInsight(): CorrelationInsight {
        return { ...this.lastInsight };
    }

    /** Get the current business snapshot. */
    getSnapshot(): BusinessSnapshot {
        return {
            scrollDepth: this.scrollDepth,
            timeOnPageSeconds: this.getTimeOnPage(),
            conversionIntent: this.conversionIntent,
            engagementInteractions: this.interactions,
        };
    }

    // -----------------------------------------------------------------------
    //  Private
    // -----------------------------------------------------------------------

    private getTimeOnPage(): number {
        if (this.timeOnPageStart === 0) return 0;
        return (performance.now() - this.timeOnPageStart) / 1000;
    }

    private measureLoadTime(): number {
        if (typeof performance === 'undefined') return 0;
        const nav = performance.getEntriesByType('navigation')[0] as
            | PerformanceNavigationTiming
            | undefined;
        if (!nav) return 0;
        return Math.round(nav.loadEventEnd - nav.startTime);
    }

    private average(samples: number[]): number {
        if (samples.length === 0) return 0;
        return samples.reduce((a, b) => a + b, 0) / samples.length;
    }

    private evaluate(): void {
        const timeOnPage = this.getTimeOnPage();
        if (timeOnPage < MIN_EVALUATION_TIME_S) return;

        const avgFps = this.average(this.fpsSamples);
        const avgInp = this.average(this.inpSamples);

        const fpsDropOff =
            avgFps > 0 &&
            avgFps < LOW_FPS_THRESHOLD &&
            this.maxScrollDepth < EXPECTED_MIN_SCROLL_DEPTH;

        const inpIssue =
            avgInp > HIGH_INP_THRESHOLD_MS && this.interactions < MIN_HEALTHY_INTERACTIONS;

        const loadIssue =
            this.loadTimeMs > SLOW_LOAD_THRESHOLD_MS &&
            this.maxScrollDepth < EXPECTED_MIN_SCROLL_DEPTH;

        let recommendation: CorrelationInsight['recommendation'] = 'none';
        if (fpsDropOff) recommendation = 'reduce-animations';
        else if (inpIssue) recommendation = 'reduce-inp-load';
        else if (loadIssue) recommendation = 'optimize-lcp';

        const insight: CorrelationInsight = {
            fpsDropOffDetected: fpsDropOff,
            inpEngagementIssue: inpIssue,
            loadDepthIssue: loadIssue,
            recommendation,
        };

        // Only notify if something changed
        if (
            insight.fpsDropOffDetected !== this.lastInsight.fpsDropOffDetected ||
            insight.inpEngagementIssue !== this.lastInsight.inpEngagementIssue ||
            insight.loadDepthIssue !== this.lastInsight.loadDepthIssue
        ) {
            this.lastInsight = insight;
            this.listeners.forEach((l) => l(insight));
        }
    }

    private persistSession(): void {
        if (typeof localStorage === 'undefined') return;
        try {
            const correlation: PerformanceBusinessCorrelation = {
                avgFps: Math.round(this.average(this.fpsSamples)),
                avgInpMs: Math.round(this.average(this.inpSamples)),
                loadTimeMs: this.loadTimeMs,
                maxScrollDepth: Math.round(this.maxScrollDepth * 100) / 100,
                totalInteractions: this.interactions,
                converted: this.conversionIntent,
                timeOnPage: Math.round(this.getTimeOnPage()),
            };

            const stored: PerformanceBusinessCorrelation[] = JSON.parse(
                localStorage.getItem(STORAGE_KEY) ?? '[]'
            );
            stored.push(correlation);
            if (stored.length > MAX_STORED_SESSIONS) {
                stored.splice(0, stored.length - MAX_STORED_SESSIONS);
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
        } catch {
            // localStorage may be unavailable or full — silently ignore
        }
    }
}

// ---------------------------------------------------------------------------
//  Historical analysis — read past sessions for trend detection
// ---------------------------------------------------------------------------

/**
 * Retrieves stored session correlations for trend analysis.
 * Returns empty array if no data is available.
 */
export function getStoredCorrelations(): PerformanceBusinessCorrelation[] {
    if (typeof localStorage === 'undefined') return [];
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    } catch {
        return [];
    }
}

/**
 * Analyzes stored sessions to detect systemic performance→engagement issues.
 * Returns true if low FPS consistently correlates with poor engagement
 * across multiple sessions.
 */
export function detectSystemicFpsDropOff(): boolean {
    const sessions = getStoredCorrelations();
    if (sessions.length < 3) return false;

    const recentSessions = sessions.slice(-10);
    const lowFpsSessions = recentSessions.filter(
        (s) => s.avgFps > 0 && s.avgFps < LOW_FPS_THRESHOLD
    );
    const lowFpsLowEngagement = lowFpsSessions.filter(
        (s) =>
            s.maxScrollDepth < EXPECTED_MIN_SCROLL_DEPTH &&
            s.totalInteractions < MIN_HEALTHY_INTERACTIONS
    );

    // If >50% of low-FPS sessions also have low engagement, it's systemic
    return lowFpsSessions.length >= 2 && lowFpsLowEngagement.length / lowFpsSessions.length > 0.5;
}
