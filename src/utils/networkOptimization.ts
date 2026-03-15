import { logger } from '@/lib/client-logger';
type DebouncedFunction<T extends unknown[]> = (...args: T) => void;
type ThrottledFunction<T extends unknown[]> = (...args: T) => void;

interface RetryOptions {
    maxRetries?: number;
    delay?: number;
    backoff?: boolean;
    onRetry?: (attempt: number, error: Error) => void;
}

interface BatchOptions<T, R> {
    batchSize?: number;
    delay?: number;
    processBatch: (batch: T[]) => Promise<R[]>;
}

interface RequestQueue {
    add: <T>(request: () => Promise<T>) => Promise<T>;
    size: () => number;
    clear: () => void;
}

export const debounce = <T extends unknown[]>(
    func: (...args: T) => void,
    wait: number
): DebouncedFunction<T> => {
    let timeout: ReturnType<typeof setTimeout> | null = null;

    return (...args: T): void => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};

export const throttle = <T extends unknown[]>(
    func: (...args: T) => void,
    limit: number
): ThrottledFunction<T> => {
    let inThrottle: boolean = false;

    return (...args: T): void => {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
};

export const withRetry = async <T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> => {
    const { maxRetries = 3, delay = 1000, backoff = true, onRetry } = options;

    let lastError: Error | undefined;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error as Error;

            if (attempt < maxRetries) {
                const waitTime = backoff ? delay * Math.pow(2, attempt) : delay;
                onRetry?.(attempt + 1, lastError);
                await new Promise((resolve) => setTimeout(resolve, waitTime));
            }
        }
    }

    throw lastError;
};

export const batchRequests = async <T, R>(
    items: T[],
    options: BatchOptions<T, R>
): Promise<R[]> => {
    const { batchSize = 10, delay = 100, processBatch } = options;
    const results: R[] = [];

    for (let i = 0; i < items.length; i += batchSize) {
        const batch = items.slice(i, i + batchSize);
        const batchResults = await processBatch(batch);
        results.push(...batchResults);

        if (i + batchSize < items.length) {
            await new Promise((resolve) => setTimeout(resolve, delay));
        }
    }

    return results;
};

export const createRequestQueue = (): RequestQueue => {
    const queue: (() => Promise<void>)[] = [];
    let processing = false;

    const process = async (): Promise<void> => {
        if (processing || queue.length === 0) return;

        processing = true;
        while (queue.length > 0) {
            const request = queue.shift();
            if (request) {
                try {
                    await request();
                } catch (error) {
                    logger.error('Request queue error:', { error: error });
                }
            }
        }
        processing = false;
    };

    return {
        add: <T>(request: () => Promise<T>): Promise<T> => {
            return new Promise((resolve, reject) => {
                queue.push(async () => {
                    try {
                        const result = await request();
                        resolve(result);
                    } catch (error) {
                        reject(error);
                    }
                });
                process();
            });
        },
        size: (): number => queue.length,
        clear: (): void => {
            queue.length = 0;
        },
    };
};
