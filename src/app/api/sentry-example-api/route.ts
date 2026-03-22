import * as Sentry from '@sentry/nextjs';
import { withErrorHandling } from '@/lib/withErrorHandling';
export const dynamic = 'force-dynamic';

class SentryExampleAPIError extends Error {
    constructor(message: string | undefined) {
        super(message);
        this.name = 'SentryExampleAPIError';
    }
}

// A faulty API route to test Sentry's error monitoring
async function GETHandler(): Promise<Response> {
    Sentry.logger.info('Sentry example API called');
    throw new SentryExampleAPIError(
        'This error is raised on the backend called by the example page.'
    );
}

export const GET = withErrorHandling(GETHandler, { route: '/api/sentry-example-api' });
