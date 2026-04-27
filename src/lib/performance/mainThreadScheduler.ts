type TaskPriority = 'user-blocking' | 'user-visible' | 'background';

type PostTaskScheduler = {
    postTask?: (
        callback: () => void | Promise<void>,
        options?: { priority?: TaskPriority }
    ) => Promise<void>;
};

const DEFAULT_SLICE_BUDGET_MS = 7;

function currentTime(): number {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
        return performance.now();
    }
    return Date.now();
}

export function yieldToMain(priority: TaskPriority = 'background'): Promise<void> {
    const scope = globalThis as typeof globalThis & {
        scheduler?: PostTaskScheduler;
        requestIdleCallback?: (
            callback: () => void,
            options?: { timeout?: number }
        ) => number;
    };
    if (typeof window === 'undefined') {
        return Promise.resolve();
    }

    const scheduler = scope.scheduler;
    if (scheduler?.postTask) {
        return scheduler.postTask(() => undefined, { priority });
    }

    return new Promise((resolve) => {
        if (typeof scope.requestIdleCallback === 'function') {
            scope.requestIdleCallback(() => resolve(), { timeout: 1200 });
            return;
        }

        setTimeout(resolve, 0);
    });
}

export function scheduleBackgroundTask(task: () => void, timeoutMs = 1200): () => void {
    const scope = globalThis as typeof globalThis & {
        requestIdleCallback?: (
            callback: () => void,
            options?: { timeout?: number }
        ) => number;
        cancelIdleCallback?: (id: number) => void;
    };
    if (typeof window === 'undefined') {
        task();
        return () => {};
    }

    if (
        typeof scope.requestIdleCallback === 'function' &&
        typeof scope.cancelIdleCallback === 'function'
    ) {
        const idleId = scope.requestIdleCallback(task, { timeout: timeoutMs });
        return () => scope.cancelIdleCallback?.(idleId);
    }

    const timeoutId = setTimeout(task, 180);
    return () => clearTimeout(timeoutId);
}

export async function runChunked<T>({
    items,
    processItem,
    shouldCancel,
    sliceBudgetMs = DEFAULT_SLICE_BUDGET_MS,
    priority = 'background',
}: {
    items: readonly T[];
    processItem: (item: T, index: number) => void;
    shouldCancel?: () => boolean;
    sliceBudgetMs?: number;
    priority?: TaskPriority;
}): Promise<void> {
    let sliceStartedAt = 0;
    for (let index = 0; index < items.length; index += 1) {
        if (shouldCancel?.()) {
            return;
        }

        if (sliceStartedAt === 0) {
            sliceStartedAt = currentTime();
        }

        processItem(items[index], index);

        const elapsed = currentTime() - sliceStartedAt;
        if (elapsed >= sliceBudgetMs && index < items.length - 1) {
            sliceStartedAt = 0;
            await yieldToMain(priority);
        }
    }
}

