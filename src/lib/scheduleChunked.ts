declare const scheduler: { yield(): Promise<void> } | undefined;

/**
 * Processes an array in fixed-size chunks, yielding to the browser between
 * each chunk via scheduler.yield() (Chrome 115+) or a zero-delay setTimeout
 * fallback. Prevents long tasks when iterating large datasets on the main thread.
 */
export async function processInChunks<T>(
    items: T[],
    processor: (item: T, index: number) => void,
    chunkSize = 50
): Promise<void> {
    for (let i = 0; i < items.length; i += chunkSize) {
        const end = Math.min(i + chunkSize, items.length);
        for (let j = i; j < end; j++) {
            processor(items[j], j);
        }

        if (i + chunkSize < items.length) {
            if (typeof scheduler !== 'undefined' && typeof scheduler.yield === 'function') {
                await scheduler.yield();
            } else {
                await new Promise<void>((resolve) => setTimeout(resolve, 0));
            }
        }
    }
}

/**
 * Yields control back to the browser event loop once.
 * Use inside async functions to break up synchronous work.
 */
export async function yieldToMain(): Promise<void> {
    if (typeof scheduler !== 'undefined' && typeof scheduler.yield === 'function') {
        await scheduler.yield();
    } else {
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
    }
}
