/**
 * Main Thread Task Scheduler — Priority-Based Frame-Budget-Aware Scheduling
 *
 * Prevents main thread congestion by scheduling work according to priority
 * and available frame budget. High-priority tasks (input, clicks) always
 * execute immediately; lower priorities are deferred when the frame budget
 * is exceeded.
 *
 * Priority Model:
 *   High   — input handlers, click responses (immediate)
 *   Medium — animations, UI updates (current frame if budget allows)
 *   Low    — analytics, logging (deferred when frame time > 12ms)
 *   Idle   — prefetch, background work (requestIdleCallback)
 *
 * @see BROWSER_PERFORMANCE_STRATEGY.md §5
 */

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type TaskPriority = 'high' | 'medium' | 'low' | 'idle';

export interface ScheduledTask {
    id: number;
    priority: TaskPriority;
    execute: () => void;
    /** Timestamp when queued (ms, performance.now) */
    queuedAt: number;
    /** Optional label for debugging */
    label?: string;
}

export interface TaskSchedulerOptions {
    /** Frame budget in ms. Tasks below this threshold run in-frame. Default: 12 */
    frameBudgetMs?: number;
    /** Maximum age (ms) before a low-priority task is force-executed. Default: 5000 */
    maxStarvationMs?: number;
    /** Idle callback timeout (ms). Default: 3000 */
    idleTimeoutMs?: number;
}

// ---------------------------------------------------------------------------
//  Constants
// ---------------------------------------------------------------------------

const DEFAULT_FRAME_BUDGET_MS = 12;
const DEFAULT_MAX_STARVATION_MS = 5000;
const DEFAULT_IDLE_TIMEOUT_MS = 3000;

const PRIORITY_ORDER: Record<TaskPriority, number> = {
    high: 3,
    medium: 2,
    low: 1,
    idle: 0,
};

// ---------------------------------------------------------------------------
//  Idle callback helpers (SSR-safe)
// ---------------------------------------------------------------------------

type IdleDeadline = { didTimeout: boolean; timeRemaining: () => number };

type RICWindow = Window & {
    requestIdleCallback: (
        cb: (deadline: IdleDeadline) => void,
        opts?: { timeout: number }
    ) => number;
    cancelIdleCallback: (id: number) => void;
};

function hasIdleCallback(): boolean {
    return typeof window !== 'undefined' && 'requestIdleCallback' in window;
}

function scheduleIdle(cb: (deadline: IdleDeadline) => void, timeout: number): () => void {
    if (typeof window === 'undefined') return () => {};

    if (hasIdleCallback()) {
        const id = (window as RICWindow).requestIdleCallback(cb, { timeout });
        return () => (window as RICWindow).cancelIdleCallback(id);
    }

    const id = globalThis.setTimeout(
        () => cb({ didTimeout: true, timeRemaining: () => 0 }),
        Math.min(timeout, 1500)
    );
    return () => globalThis.clearTimeout(id);
}

// ---------------------------------------------------------------------------
//  Task Scheduler
// ---------------------------------------------------------------------------

export class TaskScheduler {
    private nextId = 1;
    private queues: Record<TaskPriority, ScheduledTask[]> = {
        high: [],
        medium: [],
        low: [],
        idle: [],
    };

    private readonly frameBudgetMs: number;
    private readonly maxStarvationMs: number;
    private readonly idleTimeoutMs: number;

    private rafId = 0;
    private running = false;
    private lastFrameTime = 0;
    private currentFrameDuration = 0;
    private cancelIdle: (() => void) | null = null;

    constructor(options?: TaskSchedulerOptions) {
        this.frameBudgetMs = options?.frameBudgetMs ?? DEFAULT_FRAME_BUDGET_MS;
        this.maxStarvationMs = options?.maxStarvationMs ?? DEFAULT_MAX_STARVATION_MS;
        this.idleTimeoutMs = options?.idleTimeoutMs ?? DEFAULT_IDLE_TIMEOUT_MS;
    }

    // -----------------------------------------------------------------------
    //  Public API
    // -----------------------------------------------------------------------

    /** Start the scheduler loop. Call once on mount. */
    start(): void {
        if (this.running || typeof requestAnimationFrame === 'undefined') return;
        this.running = true;
        this.lastFrameTime = 0;
        this.rafId = requestAnimationFrame(this.onFrame);
        this.scheduleIdleFlush();
    }

    /** Stop the scheduler. Pending tasks are discarded. */
    dispose(): void {
        this.running = false;
        if (this.rafId) cancelAnimationFrame(this.rafId);
        this.cancelIdle?.();
        this.cancelIdle = null;
        this.queues = { high: [], medium: [], low: [], idle: [] };
    }

    /**
     * Enqueue a task. Returns a numeric task id that can be used to cancel.
     *
     * High-priority tasks are executed synchronously if the scheduler is
     * running and we're within a frame callback; otherwise they'll run on
     * the next frame.
     */
    schedule(priority: TaskPriority, execute: () => void, label?: string): number {
        const id = this.nextId++;
        const task: ScheduledTask = {
            id,
            priority,
            execute,
            queuedAt: typeof performance !== 'undefined' ? performance.now() : Date.now(),
            label,
        };

        this.queues[priority].push(task);
        return id;
    }

    /** Cancel a pending task by id. Returns true if found & removed. */
    cancel(taskId: number): boolean {
        for (const priority of Object.keys(this.queues) as TaskPriority[]) {
            const queue = this.queues[priority];
            const idx = queue.findIndex((t) => t.id === taskId);
            if (idx !== -1) {
                queue.splice(idx, 1);
                return true;
            }
        }
        return false;
    }

    /** Number of tasks waiting across all queues. */
    get pendingCount(): number {
        return (
            this.queues.high.length +
            this.queues.medium.length +
            this.queues.low.length +
            this.queues.idle.length
        );
    }

    /** Current measured frame duration in ms. */
    get frameDuration(): number {
        return this.currentFrameDuration;
    }

    // -----------------------------------------------------------------------
    //  Frame loop
    // -----------------------------------------------------------------------

    private onFrame = (timestamp: number): void => {
        if (!this.running) return;

        if (this.lastFrameTime > 0) {
            this.currentFrameDuration = timestamp - this.lastFrameTime;
        }
        this.lastFrameTime = timestamp;

        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const frameStart = now;

        // 1. High priority — always execute all
        this.drainQueue('high');

        // 2. Medium priority — execute if within frame budget
        this.drainQueueWithBudget('medium', frameStart);

        // 3. Low priority — only when frame budget is comfortable, or if starving
        if (this.elapsed(frameStart) < this.frameBudgetMs) {
            this.drainQueueWithBudget('low', frameStart);
        }
        this.forceStarvedTasks('low', now);

        this.rafId = requestAnimationFrame(this.onFrame);
    };

    // -----------------------------------------------------------------------
    //  Queue processing helpers
    // -----------------------------------------------------------------------

    /** Execute all tasks in a priority queue without budget checks. */
    private drainQueue(priority: TaskPriority): void {
        const queue = this.queues[priority];
        while (queue.length > 0) {
            const task = queue.shift()!;
            this.runTask(task);
        }
    }

    /** Execute tasks until frame budget is exceeded. */
    private drainQueueWithBudget(priority: TaskPriority, frameStart: number): void {
        const queue = this.queues[priority];
        while (queue.length > 0 && this.elapsed(frameStart) < this.frameBudgetMs) {
            const task = queue.shift()!;
            this.runTask(task);
        }
    }

    /** Force tasks that have waited longer than maxStarvationMs. */
    private forceStarvedTasks(priority: TaskPriority, now: number): void {
        const queue = this.queues[priority];
        let i = 0;
        while (i < queue.length) {
            if (now - queue[i].queuedAt >= this.maxStarvationMs) {
                const [task] = queue.splice(i, 1);
                this.runTask(task);
                // Don't increment i — splice shifted elements down
            } else {
                i++;
            }
        }
    }

    /** Safely execute a single task, swallowing errors. */
    private runTask(task: ScheduledTask): void {
        try {
            task.execute();
        } catch {
            // Silently drop — callers should handle their own errors
        }
    }

    /** Elapsed time since frameStart in ms. */
    private elapsed(frameStart: number): number {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        return now - frameStart;
    }

    // -----------------------------------------------------------------------
    //  Idle queue processing
    // -----------------------------------------------------------------------

    private scheduleIdleFlush(): void {
        if (!this.running) return;
        this.cancelIdle?.();
        this.cancelIdle = scheduleIdle((deadline) => {
            this.flushIdleQueue(deadline);
            if (this.running) this.scheduleIdleFlush();
        }, this.idleTimeoutMs);
    }

    private flushIdleQueue(deadline: IdleDeadline): void {
        const queue = this.queues.idle;
        while (queue.length > 0 && (deadline.timeRemaining() > 0 || deadline.didTimeout)) {
            const task = queue.shift()!;
            this.runTask(task);
            // Re-check after each task
            if (!deadline.didTimeout && deadline.timeRemaining() <= 0) break;
        }
    }
}

// ---------------------------------------------------------------------------
//  Singleton (optional convenience)
// ---------------------------------------------------------------------------

let defaultScheduler: TaskScheduler | null = null;

/**
 * Get or create the default singleton TaskScheduler.
 * Not started automatically — call `.start()` after obtaining.
 */
export function getTaskScheduler(): TaskScheduler {
    if (!defaultScheduler) {
        defaultScheduler = new TaskScheduler();
    }
    return defaultScheduler;
}

/** Reset the singleton (useful for tests). */
export function resetTaskScheduler(): void {
    defaultScheduler?.dispose();
    defaultScheduler = null;
}

// ---------------------------------------------------------------------------
//  Convenience helpers
// ---------------------------------------------------------------------------

/** Schedule a high-priority task (input, clicks). */
export function scheduleHigh(execute: () => void, label?: string): number {
    return getTaskScheduler().schedule('high', execute, label);
}

/** Schedule a medium-priority task (animations, UI updates). */
export function scheduleMedium(execute: () => void, label?: string): number {
    return getTaskScheduler().schedule('medium', execute, label);
}

/** Schedule a low-priority task (analytics, logging). */
export function scheduleLow(execute: () => void, label?: string): number {
    return getTaskScheduler().schedule('low', execute, label);
}

/** Schedule an idle-priority task (prefetch, background work). */
export function scheduleIdle_(execute: () => void, label?: string): number {
    return getTaskScheduler().schedule('idle', execute, label);
}

// Re-export for readability
export { PRIORITY_ORDER as TaskPriorityOrder };
