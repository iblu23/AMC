/**
 * Delight Layer — §16 (Luxury Experience Upgrade)
 *
 * Subtle micro-interactions that activate ONLY when performance headroom
 * exists. Adds progressive UI enhancements, soft motion feedback,
 * idle-time polish, and time-based refinements.
 *
 * Rule: Only when performance allows — all effects are gated by the
 * orchestrator's current quality mode + animation budget.
 */

import type { QualityMode, AnimationBudget } from './PerformanceOrchestrator';
import { scheduleIdleCallback } from './idleLoad';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type DelightTier = 'full' | 'subtle' | 'minimal' | 'none';

export interface DelightConfig {
    /** Micro-interactions on hover/focus (glow, lift, ripple) */
    microInteractions: boolean;
    /** Idle-time polish (soft particle drift, gentle pulsing highlights) */
    idlePolish: boolean;
    /** Progressive enhancement (reveal gradients, refine shadows on scroll) */
    progressiveEnhancement: boolean;
    /** Soft motion feedback on clicks/taps */
    motionFeedback: boolean;
    /** Time-based polish (eg. subtle color temperature shift after 30s) */
    timeBasedPolish: boolean;
    /** Global opacity multiplier for delight effects (0–1) */
    effectOpacity: number;
    /** Duration scale multiplier for delight transitions */
    durationScale: number;
}

export interface DelightState {
    tier: DelightTier;
    config: DelightConfig;
    /** Whether the user has been idle long enough to start polish effects */
    idleReady: boolean;
    /** Seconds the user has been on-page (for time-based polish) */
    sessionSeconds: number;
}

export type DelightListener = (state: DelightState) => void;

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

/** Seconds of idle before idle-polish effects engage */
const IDLE_THRESHOLD_S = 4;

/** Seconds on page before time-based polish activates */
const TIME_POLISH_THRESHOLD_S = 30;

/** FPS headroom required above the premium floor to enable delight */
const FPS_HEADROOM = 5;

/** Premium floor from the orchestrator */
const PREMIUM_FPS_FLOOR = 55;

// ---------------------------------------------------------------------------
//  Presets per tier
// ---------------------------------------------------------------------------

const DELIGHT_CONFIGS: Record<DelightTier, DelightConfig> = {
    full: {
        microInteractions: true,
        idlePolish: true,
        progressiveEnhancement: true,
        motionFeedback: true,
        timeBasedPolish: true,
        effectOpacity: 1.0,
        durationScale: 1.0,
    },
    subtle: {
        microInteractions: true,
        idlePolish: false,
        progressiveEnhancement: true,
        motionFeedback: true,
        timeBasedPolish: false,
        effectOpacity: 0.6,
        durationScale: 0.8,
    },
    minimal: {
        microInteractions: false,
        idlePolish: false,
        progressiveEnhancement: true,
        motionFeedback: false,
        timeBasedPolish: false,
        effectOpacity: 0.3,
        durationScale: 0.5,
    },
    none: {
        microInteractions: false,
        idlePolish: false,
        progressiveEnhancement: false,
        motionFeedback: false,
        timeBasedPolish: false,
        effectOpacity: 0,
        durationScale: 0,
    },
};

// ---------------------------------------------------------------------------
//  Resolve delight tier from orchestrator state
// ---------------------------------------------------------------------------

/**
 * Determines the delight tier based on the current quality mode,
 * animation budget, and available FPS headroom.
 */
export function resolveDelightTier(
    qualityMode: QualityMode,
    budget: AnimationBudget,
    currentFps: number,
    reducedMotion: boolean
): DelightTier {
    // Reduced motion → always disable delight effects
    if (reducedMotion) return 'none';

    // Survival/efficient mode → no room for delight
    if (qualityMode === 'survival') return 'none';
    if (qualityMode === 'efficient') return 'none';

    // Balanced mode → minimal delight only
    if (qualityMode === 'balanced') return 'minimal';

    // Premium mode — check FPS headroom above floor
    const headroom = currentFps - PREMIUM_FPS_FLOOR;
    if (headroom < 0) return 'minimal';
    if (headroom < FPS_HEADROOM) return 'subtle';

    // Check animation budget — glassmorphism + parallax needed for full delight
    if (!budget.glassmorphism || !budget.parallax) return 'subtle';

    return 'full';
}

/**
 * Get the delight config for a given tier.
 */
export function getDelightConfig(tier: DelightTier): DelightConfig {
    return { ...DELIGHT_CONFIGS[tier] };
}

// ---------------------------------------------------------------------------
//  Delight Layer Controller
// ---------------------------------------------------------------------------

export class DelightLayer {
    private tier: DelightTier = 'none';
    private config: DelightConfig = { ...DELIGHT_CONFIGS.none };
    private idleSeconds = 0;
    private sessionStart = 0;
    private idleReady = false;
    private tickId: ReturnType<typeof setInterval> | null = null;
    private listeners = new Set<DelightListener>();
    private idleCleanup: (() => void) | null = null;

    /** Start the delight layer. Call once on mount. */
    start(): void {
        if (typeof window === 'undefined') return;
        this.sessionStart = performance.now();

        // Tick every second to update idle + session timing
        this.tickId = setInterval(() => {
            this.idleSeconds++;
            this.checkIdleReady();
            this.notifyListeners();
        }, 1000);

        // Reset idle counter on user activity
        this.bindActivityReset();
    }

    /** Dispose all timers and listeners. */
    dispose(): void {
        if (this.tickId !== null) clearInterval(this.tickId);
        if (this.idleCleanup !== null) this.idleCleanup();
        this.unbindActivityReset();
        this.listeners.clear();
    }

    /**
     * Update the delight tier based on current orchestrator output.
     * Call this from the orchestrator's evaluation cycle.
     */
    update(
        qualityMode: QualityMode,
        budget: AnimationBudget,
        currentFps: number,
        reducedMotion: boolean
    ): DelightState {
        this.tier = resolveDelightTier(qualityMode, budget, currentFps, reducedMotion);
        this.config = getDelightConfig(this.tier);
        return this.getState();
    }

    /** Subscribe to state changes. */
    onStateChange(listener: DelightListener): () => void {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }

    /** Get current state. */
    getState(): DelightState {
        return {
            tier: this.tier,
            config: { ...this.config },
            idleReady: this.idleReady,
            sessionSeconds: this.getSessionSeconds(),
        };
    }

    // -----------------------------------------------------------------------
    //  Private
    // -----------------------------------------------------------------------

    private getSessionSeconds(): number {
        if (this.sessionStart === 0) return 0;
        return Math.floor((performance.now() - this.sessionStart) / 1000);
    }

    private checkIdleReady(): void {
        const wasReady = this.idleReady;
        this.idleReady = this.idleSeconds >= IDLE_THRESHOLD_S;

        // Schedule idle polish effects when transitioning to idle
        if (!wasReady && this.idleReady && this.config.idlePolish) {
            this.scheduleIdlePolish();
        }
    }

    private scheduleIdlePolish(): void {
        this.idleCleanup = scheduleIdleCallback(() => {
            // Idle polish is now active — listeners can enable subtle effects
            this.notifyListeners();
        });
    }

    private notifyListeners(): void {
        const state = this.getState();
        this.listeners.forEach((l) => l(state));
    }

    // Activity tracking — reset idle counter on interaction
    private onActivity = (): void => {
        this.idleSeconds = 0;
        this.idleReady = false;
    };

    private bindActivityReset(): void {
        if (typeof window === 'undefined') return;
        window.addEventListener('scroll', this.onActivity, { passive: true });
        window.addEventListener('pointerdown', this.onActivity, { passive: true });
        window.addEventListener('keydown', this.onActivity, { passive: true });
        window.addEventListener('pointermove', this.onActivity, { passive: true });
    }

    private unbindActivityReset(): void {
        if (typeof window === 'undefined') return;
        window.removeEventListener('scroll', this.onActivity);
        window.removeEventListener('pointerdown', this.onActivity);
        window.removeEventListener('keydown', this.onActivity);
        window.removeEventListener('pointermove', this.onActivity);
    }
}

// ---------------------------------------------------------------------------
//  CSS class helpers — for components to apply delight styles
// ---------------------------------------------------------------------------

/**
 * Returns CSS class names for delight micro-interactions on a given element.
 * Components can merge these into their className.
 */
export function getDelightClasses(state: DelightState): string {
    const classes: string[] = [];

    if (state.config.microInteractions) {
        classes.push('delight-hover');
    }
    if (state.config.motionFeedback) {
        classes.push('delight-tap');
    }
    if (state.idleReady && state.config.idlePolish) {
        classes.push('delight-idle-glow');
    }
    if (state.sessionSeconds >= TIME_POLISH_THRESHOLD_S && state.config.timeBasedPolish) {
        classes.push('delight-time-warm');
    }
    if (state.config.progressiveEnhancement) {
        classes.push('delight-progressive');
    }

    return classes.join(' ');
}

/**
 * Returns inline CSS variables for delight effect tuning.
 */
export function getDelightCSSVars(state: DelightState): Record<string, string> {
    return {
        '--delight-opacity': String(state.config.effectOpacity),
        '--delight-duration-scale': String(state.config.durationScale),
    };
}
