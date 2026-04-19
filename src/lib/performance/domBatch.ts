/**
 * FastDOM-style read/write batching scheduler.
 *
 * Many components mix layout reads (offsetLeft, clientHeight, getBoundingClientRect,
 * getComputedStyle, scrollTop) with DOM mutations or React state commits in the same
 * synchronous path. Each interleaved read immediately after a write forces the browser
 * to flush pending style + layout work, producing the "forced synchronous reflow"
 * Lighthouse/DevTools warnings and long scripting tasks seen on /pl and /cennik.
 *
 * This module exposes a minimal FastDOM-inspired contract:
 *
 *   - `measure(fn)`   — schedule a DOM READ at the start of the next animation frame
 *   - `mutate(fn)`    — schedule a DOM WRITE at the end of the same animation frame
 *   - `clear(handle)` — cancel a pending task
 *
 * Within a single frame the scheduler runs ALL queued reads first, then ALL queued
 * writes. That guarantees the browser only recomputes style + layout once per frame
 * instead of once per interleaved read/write pair.
 *
 * The scheduler falls back to `setTimeout(fn, 0)` in non-browser environments so it is
 * safe to import from SSR modules and tests.
 */

type Task = () => void;

type Phase = 'measure' | 'mutate';

export type DomBatchHandle = {
    readonly phase: Phase;
    cancel: () => void;
};

const NOOP: Task = () => {};

function now(): number {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now();
    }
    return Date.now();
}

function isBrowser(): boolean {
    return typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function';
}

class DomBatchScheduler {
    private readonly reads: Task[] = [];
    private readonly writes: Task[] = [];
    private scheduled = false;
    private frameId: number | null = null;

    measure(task: Task): DomBatchHandle {
        if (!isBrowser()) {
            const timeoutId = globalThis.setTimeout(task, 0);
            return {
                phase: 'measure',
                cancel: () => globalThis.clearTimeout(timeoutId),
            };
        }

        this.reads.push(task);
        this.scheduleFlush();
        return {
            phase: 'measure',
            cancel: () => this.removeTask('measure', task),
        };
    }

    mutate(task: Task): DomBatchHandle {
        if (!isBrowser()) {
            const timeoutId = globalThis.setTimeout(task, 0);
            return {
                phase: 'mutate',
                cancel: () => globalThis.clearTimeout(timeoutId),
            };
        }

        this.writes.push(task);
        this.scheduleFlush();
        return {
            phase: 'mutate',
            cancel: () => this.removeTask('mutate', task),
        };
    }

    /**
     * Convenience: run a measure + mutate pair sharing captured state.
     * The result of the measure callback is forwarded to the mutate callback
     * during the same frame. If the component unmounts between phases the
     * returned handle cancels the mutate.
     */
    measureThenMutate<T>(
        measure: () => T,
        mutate: (measured: T) => void
    ): DomBatchHandle {
        let measured: T | undefined;
        let cancelled = false;

        const measureHandle = this.measure(() => {
            if (cancelled) return;
            measured = measure();
        });

        const mutateHandle = this.mutate(() => {
            if (cancelled || measured === undefined) return;
            mutate(measured);
        });

        return {
            phase: 'mutate',
            cancel: () => {
                cancelled = true;
                measureHandle.cancel();
                mutateHandle.cancel();
            },
        };
    }

    clear(handle: DomBatchHandle | null | undefined): void {
        if (!handle) return;
        handle.cancel();
    }

    /**
     * Internals — exposed only for tests.
     */
    _debugState() {
        return {
            reads: this.reads.length,
            writes: this.writes.length,
            scheduled: this.scheduled,
        };
    }

    private scheduleFlush(): void {
        if (this.scheduled || !isBrowser()) return;
        this.scheduled = true;
        this.frameId = window.requestAnimationFrame(() => this.flush());
    }

    private removeTask(phase: Phase, task: Task): void {
        const queue = phase === 'measure' ? this.reads : this.writes;
        const index = queue.indexOf(task);
        if (index !== -1) {
            queue.splice(index, 1, NOOP);
        }
    }

    private flush(): void {
        this.scheduled = false;
        this.frameId = null;

        const startedAt = now();
        const frameBudgetMs = 12;

        // Reads first — the browser produces a single style recalc + layout pass.
        const reads = this.reads.splice(0);
        for (const read of reads) {
            try {
                read();
            } catch {
                // Scheduler must never break the frame for a buggy task.
            }
        }

        // Then writes. Any mutation here will dirty style for the next frame, not this one.
        const writes = this.writes.splice(0);
        for (const write of writes) {
            try {
                write();
            } catch {
                // No-op — see above.
            }
        }

        // If a scheduled task queued more work and we are still within budget,
        // flush again; otherwise defer to the next frame to avoid jank.
        if (
            isBrowser() &&
            (this.reads.length > 0 || this.writes.length > 0) &&
            now() - startedAt < frameBudgetMs
        ) {
            this.flush();
            return;
        }

        if (this.reads.length > 0 || this.writes.length > 0) {
            this.scheduleFlush();
        }
    }
}

const globalScheduler = new DomBatchScheduler();

export function measure(task: Task): DomBatchHandle {
    return globalScheduler.measure(task);
}

export function mutate(task: Task): DomBatchHandle {
    return globalScheduler.mutate(task);
}

export function measureThenMutate<T>(
    read: () => T,
    write: (measured: T) => void
): DomBatchHandle {
    return globalScheduler.measureThenMutate(read, write);
}

export function clear(handle: DomBatchHandle | null | undefined): void {
    globalScheduler.clear(handle);
}

export const domBatch = {
    measure,
    mutate,
    measureThenMutate,
    clear,
};

export default domBatch;
