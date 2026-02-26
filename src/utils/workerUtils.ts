/**
 * Web Worker utilities for offloading CPU-intensive work off the main thread.
 *
 * Usage:
 *   const result = await runInWorker(heavyFn, [arg1, arg2]);
 *
 * Constraints:
 *   - `fn` must be self-contained (no closures over external scope).
 *   - Arguments and return values must be serialisable (structured clone).
 */

type WorkerFn<A extends unknown[], R> = (...args: A) => R;

/**
 * Execute a pure function inside a disposable Web Worker.
 * The worker is created from a Blob URL and terminated after completion.
 */
export function runInWorker<A extends unknown[], R>(
    fn: WorkerFn<A, R>,
    args: A,
    timeout = 30_000
): Promise<R> {
    return new Promise<R>((resolve, reject) => {
        if (typeof Worker === 'undefined') {
            try {
                resolve(fn(...args));
            } catch (err) {
                reject(err);
            }
            return;
        }

        const fnBody = fn.toString();
        const workerScript = `
            self.onmessage = function(e) {
                try {
                    const fn = (${fnBody});
                    const result = fn(...e.data);
                    self.postMessage({ ok: true, value: result });
                } catch (err) {
                    self.postMessage({ ok: false, error: err?.message ?? String(err) });
                }
            };
        `;

        const blob = new Blob([workerScript], { type: 'application/javascript' });
        const url = URL.createObjectURL(blob);
        const worker = new Worker(url);

        const timer = setTimeout(() => {
            worker.terminate();
            URL.revokeObjectURL(url);
            reject(new Error(`Worker timed out after ${timeout}ms`));
        }, timeout);

        worker.onmessage = (e: MessageEvent<{ ok: boolean; value?: R; error?: string }>) => {
            clearTimeout(timer);
            worker.terminate();
            URL.revokeObjectURL(url);

            if (e.data.ok) {
                resolve(e.data.value as R);
            } else {
                reject(new Error(e.data.error));
            }
        };

        worker.onerror = (err) => {
            clearTimeout(timer);
            worker.terminate();
            URL.revokeObjectURL(url);
            reject(err);
        };

        worker.postMessage(args);
    });
}

/**
 * Create a reusable worker pool for repeated invocations of the same function.
 * Workers are lazily created and recycled.
 */
export function createWorkerPool<A extends unknown[], R>(
    fn: WorkerFn<A, R>,
    poolSize = navigator?.hardwareConcurrency ?? 4
) {
    const fnBody = fn.toString();
    const workerScript = `
        self.onmessage = function(e) {
            try {
                const fn = (${fnBody});
                const result = fn(...e.data.args);
                self.postMessage({ id: e.data.id, ok: true, value: result });
            } catch (err) {
                self.postMessage({ id: e.data.id, ok: false, error: err?.message ?? String(err) });
            }
        };
    `;

    const blob = new Blob([workerScript], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);

    type PendingTask = {
        resolve: (value: R) => void;
        reject: (reason: unknown) => void;
    };

    let nextId = 0;
    const pending = new Map<number, PendingTask>();
    const idleWorkers: Worker[] = [];
    const taskQueue: { id: number; args: A }[] = [];
    let totalWorkers = 0;

    function createWorker(): Worker {
        const worker = new Worker(url);
        totalWorkers++;

        worker.onmessage = (
            e: MessageEvent<{ id: number; ok: boolean; value?: R; error?: string }>
        ) => {
            const task = pending.get(e.data.id);
            pending.delete(e.data.id);

            if (task) {
                if (e.data.ok) {
                    task.resolve(e.data.value as R);
                } else {
                    task.reject(new Error(e.data.error));
                }
            }

            const next = taskQueue.shift();
            if (next) {
                worker.postMessage(next);
            } else {
                idleWorkers.push(worker);
            }
        };

        return worker;
    }

    function dispatch(id: number, args: A): void {
        const task = { id, args };
        const worker = idleWorkers.pop();

        if (worker) {
            worker.postMessage(task);
        } else if (totalWorkers < poolSize) {
            const newWorker = createWorker();
            newWorker.postMessage(task);
        } else {
            taskQueue.push(task);
        }
    }

    return {
        run(...args: A): Promise<R> {
            const id = nextId++;
            return new Promise<R>((resolve, reject) => {
                pending.set(id, { resolve, reject });
                dispatch(id, args);
            });
        },

        terminate(): void {
            idleWorkers.forEach((w) => w.terminate());
            idleWorkers.length = 0;
            URL.revokeObjectURL(url);
        },

        get queueSize() {
            return taskQueue.length;
        },

        get activeWorkers() {
            return totalWorkers - idleWorkers.length;
        },
    };
}
