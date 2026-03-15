type ErrorWithMetadata = Error & {
    code?: unknown;
    statusCode?: unknown;
};

export type SafeErrorLogDetails = {
    errorName: string;
    errorMessage: string;
    errorCode?: string;
    statusCode?: number;
};

export function getSafeErrorLogDetails(error: unknown): SafeErrorLogDetails {
    if (error instanceof Error) {
        const details: SafeErrorLogDetails = {
            errorName: error.name,
            errorMessage: error.message,
        };

        const candidate = error as ErrorWithMetadata;

        if (typeof candidate.code === 'string' && candidate.code.length > 0) {
            details.errorCode = candidate.code;
        }

        if (typeof candidate.statusCode === 'number' && Number.isFinite(candidate.statusCode)) {
            details.statusCode = candidate.statusCode;
        }

        return details;
    }

    if (typeof error === 'string') {
        return {
            errorName: 'Error',
            errorMessage: error,
        };
    }

    return {
        errorName: 'UnknownError',
        errorMessage: 'Unknown error',
    };
}
