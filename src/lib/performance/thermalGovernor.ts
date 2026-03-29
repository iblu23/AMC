export interface ThermalState {
    downshiftMicroMotions: boolean;
    avgFps: number;
    interactionsInWindow: number;
}

export type ThermalListener = (state: ThermalState) => void;

const WINDOW_MS = 5000;
const IDLE_RESET_MS = 8000;
const HIGH_INTERACTION_COUNT = 24;
const FPS_FLOOR = 55;

export class ThermalGovernor {
    private running = false;
    private rafId = 0;
    private listeners = new Set<ThermalListener>();

    private frameTimes: number[] = [];
    private interactionTimes: number[] = [];
    private lastActivity = 0;

    private state: ThermalState = {
        downshiftMicroMotions: false,
        avgFps: 60,
        interactionsInWindow: 0,
    };

    start(): void {
        if (this.running || typeof window === 'undefined') return;
        this.running = true;
        this.lastActivity = performance.now();

        this.handleInteraction = this.handleInteraction.bind(this);
        this.tick = this.tick.bind(this);

        window.addEventListener('pointerdown', this.handleInteraction, { passive: true });
        window.addEventListener('touchstart', this.handleInteraction, { passive: true });
        window.addEventListener('keydown', this.handleInteraction, { passive: true });
        window.addEventListener('wheel', this.handleInteraction, { passive: true });

        this.rafId = window.requestAnimationFrame(this.tick);
    }

    stop(): void {
        if (!this.running || typeof window === 'undefined') return;
        this.running = false;

        window.removeEventListener('pointerdown', this.handleInteraction);
        window.removeEventListener('touchstart', this.handleInteraction);
        window.removeEventListener('keydown', this.handleInteraction);
        window.removeEventListener('wheel', this.handleInteraction);

        if (this.rafId) {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = 0;
        }

        this.frameTimes = [];
        this.interactionTimes = [];
    }

    subscribe(listener: ThermalListener): () => void {
        this.listeners.add(listener);
        listener(this.state);
        return () => {
            this.listeners.delete(listener);
        };
    }

    private handleInteraction(): void {
        const now = performance.now();
        this.lastActivity = now;
        this.interactionTimes.push(now);
        this.pruneOld(now);
    }

    private tick(now: number): void {
        if (!this.running || typeof window === 'undefined') return;

        this.frameTimes.push(now);
        this.pruneOld(now);

        const avgFps = this.computeAverageFps();
        const interactionsInWindow = this.interactionTimes.length;
        const activelyInteracting = now - this.lastActivity <= WINDOW_MS;

        const shouldDownshift =
            activelyInteracting &&
            interactionsInWindow >= HIGH_INTERACTION_COUNT &&
            avgFps < FPS_FLOOR;

        const shouldReset = !activelyInteracting && now - this.lastActivity > IDLE_RESET_MS;

        const nextDownshift = shouldReset ? false : shouldDownshift;
        if (
            this.state.downshiftMicroMotions !== nextDownshift ||
            this.state.avgFps !== avgFps ||
            this.state.interactionsInWindow !== interactionsInWindow
        ) {
            this.state = {
                downshiftMicroMotions: nextDownshift,
                avgFps,
                interactionsInWindow,
            };
            this.listeners.forEach((listener) => listener(this.state));
        }

        this.rafId = window.requestAnimationFrame(this.tick);
    }

    private pruneOld(now: number): void {
        const cutoff = now - WINDOW_MS;
        while (this.interactionTimes.length > 0 && this.interactionTimes[0] < cutoff) {
            this.interactionTimes.shift();
        }
        while (this.frameTimes.length > 0 && this.frameTimes[0] < cutoff) {
            this.frameTimes.shift();
        }
    }

    private computeAverageFps(): number {
        if (this.frameTimes.length < 2) return 60;

        let totalDelta = 0;
        let samples = 0;
        for (let i = 1; i < this.frameTimes.length; i++) {
            const delta = this.frameTimes[i] - this.frameTimes[i - 1];
            if (delta > 0) {
                totalDelta += delta;
                samples += 1;
            }
        }

        if (samples === 0) return 60;
        const avgDelta = totalDelta / samples;
        return Math.max(1, Math.min(120, Math.round(1000 / avgDelta)));
    }
}
