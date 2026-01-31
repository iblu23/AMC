export const debounce = (func, wait) => {
    let timeout = null;

    return (...args) => {
        if (timeout) clearTimeout(timeout);
        timeout = setTimeout(() => func(...args), wait);
    };
};

export const throttle = (func, limit) => {
    let inThrottle;

    return (...args) => {
        if (!inThrottle) {
            func(...args);
            inThrottle = true;
            setTimeout(() => (inThrottle = false), limit);
        }
    };
};

export const withRetry = async (fn, options = {}) => {
    const { maxRetries = 3, delay = 1000, backoff = true, onRetry } = options;

    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error;

            if (attempt < maxRetries) {
                const waitTime = backoff ? delay * Math.pow(2, attempt) : delay;
                onRetry?.(attempt + 1, lastError);
                await new Promise((resolve) => setTimeout(resolve, waitTime));
            }
        }
    }

    throw lastError;
};

export const batchRequests = async (items, options) => {
    const { batchSize = 10, delay = 100, processBatch } = options;
    const results = [];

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
    const queue = [];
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
        add: (request) => {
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
