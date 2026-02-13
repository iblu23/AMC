/**
 * Retry wrapper for async functions.
 *
 * Handles Neon DB cold-start failures and transient network errors on Vercel
 * by retrying with exponential back-off.
 */
export async function fetchWithRetry<T>(
    fn: () => Promise<T>,
    options: { retries?: number; delay?: number; backoff?: number } = {}
): Promise<T> {
    const { retries = 2, delay = 800, backoff = 2 } = options;

    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            if (attempt === retries) throw error;

            const waitTime = delay * Math.pow(backoff, attempt);
            await new Promise((resolve) => setTimeout(resolve, waitTime));
        }
    }

    // Unreachable – keeps TypeScript happy
    throw new Error('fetchWithRetry: all retries exhausted');
}
