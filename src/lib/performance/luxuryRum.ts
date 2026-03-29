import { ThermalGovernor, type ThermalState } from './thermalGovernor';

export interface LuxuryRumSnapshot {
    fps: number;
    scrollFps: number;
    thermalDownshift: boolean;
    interactionsInWindow: number;
    luxuryScore: number;
    timestamp: number;
}

export type LuxuryRumListener = (snapshot: LuxuryRumSnapshot) => void;

function clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
}

function scoreFromFps(fps: number): number {
    return clamp((fps / 60) * 100, 0, 100);
}

function scoreFromScrollFps(scrollFps: number): number {
    return clamp((scrollFps / 60) * 100, 0, 100);
}

export class LuxuryRumMonitor {
    private running = false;
    private rafId = 0;
    private listeners = new Set<LuxuryRumListener>();
    private frameTimes: number[] = [];
    private scrollFrameTimes: number[] = [];
    private lastScrollAt = 0;
    private thermal: ThermalState = {
        downshiftMicroMotions: false,
        avgFps: 60,
        interactionsInWindow: 0,
    };
    private readonly thermalGovernor = new ThermalGovernor();

    start(): void {
        if (this.running || typeof window === 'undefined') return;
        this.running = true;

        this.tick = this.tick.bind(this);
        this.onScroll = this.onScroll.bind(this);

        this.thermalGovernor.start();
        this.thermalGovernor.subscribe((state) => {
            this.thermal = state;
        });

        window.addEventListener('scroll', this.onScroll, { passive: true });
        this.rafId = window.requestAnimationFrame(this.tick);
    }

    stop(): void {
        if (!this.running || typeof window === 'undefined') return;
        this.running = false;

        window.removeEventListener('scroll', this.onScroll);
        if (this.rafId) {
            window.cancelAnimationFrame(this.rafId);
            this.rafId = 0;
        }

        this.thermalGovernor.stop();
        this.frameTimes = [];
        this.scrollFrameTimes = [];
    }

    subscribe(listener: LuxuryRumListener): () => void {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    }

    private onScroll(): void {
        this.lastScrollAt = performance.now();
    }

    private tick(now: number): void {
        if (!this.running || typeof window === 'undefined') return;

        this.frameTimes.push(now);
        this.prune(this.frameTimes, now, 5000);

        if (now - this.lastScrollAt < 1200) {
            this.scrollFrameTimes.push(now);
            this.prune(this.scrollFrameTimes, now, 3000);
        }

        const snapshot = this.buildSnapshot(now);
        this.listeners.forEach((listener) => listener(snapshot));

        this.rafId = window.requestAnimationFrame(this.tick);
    }

    private buildSnapshot(now: number): LuxuryRumSnapshot {
        const fps = this.averageFps(this.frameTimes);
        const scrollFps = this.averageFps(this.scrollFrameTimes);
        const fpsScore = scoreFromFps(fps);
        const scrollScore = scoreFromScrollFps(scrollFps || fps);
        const thermalPenalty = this.thermal.downshiftMicroMotions ? 14 : 0;

        const luxuryScore = Math.round(
            clamp(fpsScore * 0.55 + scrollScore * 0.45 - thermalPenalty, 0, 100)
        );

        return {
            fps,
            scrollFps: scrollFps || fps,
            thermalDownshift: this.thermal.downshiftMicroMotions,
            interactionsInWindow: this.thermal.interactionsInWindow,
            luxuryScore,
            timestamp: Math.round(now),
        };
    }

    private averageFps(samples: number[]): number {
        if (samples.length < 2) return 60;

        let totalDelta = 0;
        let count = 0;
        for (let i = 1; i < samples.length; i++) {
            const delta = samples[i] - samples[i - 1];
            if (delta > 0) {
                totalDelta += delta;
                count += 1;
            }
        }

        if (count === 0) return 60;
        return Math.round(1000 / (totalDelta / count));
    }

    private prune(samples: number[], now: number, windowMs: number): void {
        const cutoff = now - windowMs;
        while (samples.length > 0 && samples[0] < cutoff) {
            samples.shift();
        }
    }
}
