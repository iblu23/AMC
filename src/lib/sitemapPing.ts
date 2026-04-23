import 'server-only';

import { log } from '@/lib/logger';

export interface IndexNowResult {
    success: boolean;
    status: number;
    urlCount: number;
    message: string;
}

const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS_PER_REQUEST = 10_000;

export async function pingBingIndexNow(
    urls: string[],
    apiKey: string,
    host: string
): Promise<IndexNowResult> {
    if (!apiKey) {
        return {
            success: false,
            status: 0,
            urlCount: 0,
            message: 'IndexNow API key is not configured',
        };
    }

    if (urls.length === 0) {
        return {
            success: true,
            status: 200,
            urlCount: 0,
            message: 'No URLs to submit',
        };
    }

    const batch = urls.slice(0, MAX_URLS_PER_REQUEST);

    try {
        const response = await fetch(INDEXNOW_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json; charset=utf-8' },
            body: JSON.stringify({
                host,
                key: apiKey,
                keyLocation: `${host.startsWith('http') ? host : `https://${host}`}/${apiKey}.txt`,
                urlList: batch,
            }),
            signal: AbortSignal.timeout(15_000),
        });

        const status = response.status;
        const ok = status >= 200 && status < 300;

        if (ok) {
            log.info('IndexNow ping successful', {
                urlCount: batch.length,
                status,
            });
        } else {
            const text = await response.text().catch(() => '');
            log.warn('IndexNow ping returned non-2xx', {
                status,
                body: text.slice(0, 200),
            });
        }

        return {
            success: ok,
            status,
            urlCount: batch.length,
            message: ok
                ? `Successfully submitted ${batch.length} URL(s)`
                : `IndexNow returned HTTP ${status}`,
        };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        log.error('IndexNow ping failed', { error: message });
        return {
            success: false,
            status: 0,
            urlCount: batch.length,
            message: `Ping failed: ${message}`,
        };
    }
}
