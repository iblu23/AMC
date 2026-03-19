/**
 * Micro-Frontend Isolation — System Boundaries (§11)
 *
 * Prevents cross-system interference and improves memory stability by
 * isolating heavy subsystems (3D, images, animations) into separate
 * execution contexts.
 *
 * | System     | Isolation                |
 * |------------|--------------------------|
 * | 3D         | Worker + OffscreenCanvas |
 * | Images     | Worker                   |
 * | Animations | Scheduler                |
 *
 * @see BROWSER_PERFORMANCE_STRATEGY.md §11
 */

import { getTaskScheduler, type TaskPriority } from './taskScheduler';

// ---------------------------------------------------------------------------
//  Types
// ---------------------------------------------------------------------------

export type IsolatedSystemType = '3d' | 'images' | 'animations';

export interface IsolatedSystemStatus {
    type: IsolatedSystemType;
    active: boolean;
    taskCount: number;
}

// ---------------------------------------------------------------------------
//  3D Isolation — Worker + OffscreenCanvas
// ---------------------------------------------------------------------------

/**
 * Checks whether OffscreenCanvas is supported in the current browser.
 */
export function supportsOffscreenCanvas(): boolean {
    if (typeof window === 'undefined') return false;
    return typeof OffscreenCanvas !== 'undefined';
}

interface Offscreen3DHandle {
    /** Send a command to the 3D worker */
    postCommand: (command: string, payload?: unknown) => void;
    /** Resize the offscreen canvas */
    resize: (width: number, height: number) => void;
    /** Terminate the worker and release the canvas */
    dispose: () => void;
}

/**
 * Transfer a canvas to a Web Worker for isolated 3D rendering.
 * The worker owns the OffscreenCanvas and renders independently of the
 * main thread — no GPU contention with DOM animations.
 *
 * Falls back gracefully: returns `null` if OffscreenCanvas is unsupported.
 *
 * @param canvas The canvas element to transfer
 * @param workerUrl URL of the 3D rendering worker script
 */
export function create3DIsolation(
    canvas: HTMLCanvasElement,
    workerUrl: string | URL
): Offscreen3DHandle | null {
    if (!supportsOffscreenCanvas()) return null;

    const offscreen = canvas.transferControlToOffscreen();
    const worker = new Worker(workerUrl, { type: 'module' });

    worker.postMessage({ type: 'init', canvas: offscreen }, [offscreen]);

    return {
        postCommand(command: string, payload?: unknown) {
            worker.postMessage({ type: 'command', command, payload });
        },

        resize(width: number, height: number) {
            worker.postMessage({ type: 'resize', width, height });
        },

        dispose() {
            worker.postMessage({ type: 'dispose' });
            worker.terminate();
        },
    };
}

// ---------------------------------------------------------------------------
//  Image Processing Isolation — Worker Pool
// ---------------------------------------------------------------------------

interface ImageWorkerHandle {
    /** Process an image buffer off the main thread */
    process: (data: ArrayBuffer, operation: string) => Promise<ArrayBuffer>;
    /** Number of queued tasks */
    readonly queueSize: number;
    /** Terminate all workers */
    dispose: () => void;
}

/**
 * Creates an isolated worker pool for image processing operations
 * (decode, resize, blur, format conversion) off the main thread.
 *
 * @param workerUrl URL of the image processing worker script
 * @param poolSize Number of workers. Defaults to half the available cores.
 */
export function createImageIsolation(
    workerUrl: string | URL,
    poolSize?: number
): ImageWorkerHandle {
    const size = poolSize ?? Math.max(1, Math.floor((navigator?.hardwareConcurrency ?? 4) / 2));
    const workers: Worker[] = [];
    const idleWorkers: Worker[] = [];
    const taskQueue: Array<{
        data: ArrayBuffer;
        operation: string;
        resolve: (result: ArrayBuffer) => void;
        reject: (err: Error) => void;
    }> = [];

    function spawnWorker(): Worker {
        const w = new Worker(workerUrl, { type: 'module' });
        workers.push(w);
        return w;
    }

    function dispatch(
        data: ArrayBuffer,
        operation: string,
        resolve: (result: ArrayBuffer) => void,
        reject: (err: Error) => void
    ): void {
        const worker = idleWorkers.pop();
        if (worker) {
            assignTask(worker, data, operation, resolve, reject);
        } else if (workers.length < size) {
            const w = spawnWorker();
            assignTask(w, data, operation, resolve, reject);
        } else {
            taskQueue.push({ data, operation, resolve, reject });
        }
    }

    function assignTask(
        worker: Worker,
        data: ArrayBuffer,
        operation: string,
        resolve: (result: ArrayBuffer) => void,
        reject: (err: Error) => void
    ): void {
        const handler = (e: MessageEvent<{ ok: boolean; data?: ArrayBuffer; error?: string }>) => {
            worker.removeEventListener('message', handler);

            if (e.data.ok && e.data.data) {
                resolve(e.data.data);
            } else {
                reject(new Error(e.data.error ?? 'Image worker failed'));
            }

            const next = taskQueue.shift();
            if (next) {
                assignTask(worker, next.data, next.operation, next.resolve, next.reject);
            } else {
                idleWorkers.push(worker);
            }
        };

        worker.addEventListener('message', handler);
        worker.postMessage({ operation, data }, [data]);
    }

    return {
        process(data: ArrayBuffer, operation: string): Promise<ArrayBuffer> {
            return new Promise<ArrayBuffer>((resolve, reject) => {
                dispatch(data, operation, resolve, reject);
            });
        },

        get queueSize() {
            return taskQueue.length;
        },

        dispose() {
            for (const w of workers) w.terminate();
            workers.length = 0;
            idleWorkers.length = 0;
            taskQueue.length = 0;
        },
    };
}

// ---------------------------------------------------------------------------
//  Animation Isolation — Scheduler Integration
// ---------------------------------------------------------------------------

interface AnimationIsolationHandle {
    /** Register an animation callback at the given priority */
    register: (callback: () => void, priority?: TaskPriority, label?: string) => number;
    /** Unregister an animation by its task id */
    unregister: (taskId: number) => void;
    /** Number of active registered animations */
    readonly activeCount: number;
    /** Dispose all tracked animations */
    dispose: () => void;
}

/**
 * Isolates animations through the TaskScheduler, ensuring they respect
 * CPU/GPU budgets and never interfere with input handling or other systems.
 *
 * Animations are registered with priorities — the scheduler ensures
 * high-priority tasks (input) always preempt medium-priority animations.
 */
export function createAnimationIsolation(): AnimationIsolationHandle {
    const scheduler = getTaskScheduler();
    const activeTaskIds = new Set<number>();

    return {
        register(callback: () => void, priority: TaskPriority = 'medium', label?: string): number {
            const taskId = scheduler.schedule(
                priority,
                () => {
                    callback();
                    activeTaskIds.delete(taskId);
                },
                label
            );
            activeTaskIds.add(taskId);
            return taskId;
        },

        unregister(taskId: number) {
            scheduler.cancel(taskId);
            activeTaskIds.delete(taskId);
        },

        get activeCount() {
            return activeTaskIds.size;
        },

        dispose() {
            for (const id of activeTaskIds) {
                scheduler.cancel(id);
            }
            activeTaskIds.clear();
        },
    };
}

// ---------------------------------------------------------------------------
//  Status reporting
// ---------------------------------------------------------------------------

/**
 * Aggregate status of all isolated systems for telemetry / debugging.
 */
export function getIsolationStatus(handles: {
    threeD?: Offscreen3DHandle | null;
    images?: ImageWorkerHandle;
    animations?: AnimationIsolationHandle;
}): IsolatedSystemStatus[] {
    const statuses: IsolatedSystemStatus[] = [];

    statuses.push({
        type: '3d',
        active: handles.threeD != null,
        taskCount: 0, // 3D worker is fire-and-forget command based
    });

    statuses.push({
        type: 'images',
        active: handles.images != null,
        taskCount: handles.images?.queueSize ?? 0,
    });

    statuses.push({
        type: 'animations',
        active: handles.animations != null,
        taskCount: handles.animations?.activeCount ?? 0,
    });

    return statuses;
}
