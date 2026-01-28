export const debounce = <T extends (...args: unknown[]) => unknown>(
    func: T,
    wait: number
): ((...args: Parameters<T>) => void) => {
    let timeout: NodeJS.Timeout | null = null;

    return (...args: Parameters<T>) => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};

export const throttle = <T extends (...args: unknown[]) => unknown>(
    func: T,
    limit: number
): ((...args: Parameters<T>) => void) => {
    let inThrottle: boolean;

    return (...args: Parameters<T>) => {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
};

interface RetryOptions {
    maxRetries?: number;
    delay?: number;
    backoff?: boolean;
    onRetry?: (attempt: number, error: Error) => void;
}

export const withRetry = async <T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> => {
    const { maxRetries = 3, delay = 1000, backoff = true, onRetry } = options;

    let lastError: Error;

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

    throw lastError!;
};

interface BatchRequestOptions<T, R> {
    batchSize?: number;
    delay?: number;
    processBatch: (items: T[]) => Promise<R[]>;
}

export const batchRequests = async <T, R>(
    items: T[],
    options: BatchRequestOptions<T, R>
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

export const createRequestQueue = () => {
    const queue: (() => Promise<unknown>)[] = [];
    let processing = false;

    const process = async () => {
        if (processing || queue.length === 0) return;

        processing = true;
        while (queue.length > 0) {
            const request = queue.shift();
            if (request) {
                try {
                    await request();
                } catch (error) {
                    console.error('Request queue error:', error);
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
        size: () => queue.length,
        clear: () => {
            queue.length = 0;
        },
    };
};
