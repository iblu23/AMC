const NONCE_HEADER_KEYS = ['x-nonce', 'x-csp-nonce', 'x-middleware-request-x-csp-nonce'] as const;

export function resolveCspNonceFromHeaders(reqHeaders: Headers): string | undefined {
    for (const headerKey of NONCE_HEADER_KEYS) {
        const nonceCandidate = reqHeaders.get(headerKey);
        if (nonceCandidate && nonceCandidate.trim().length > 0) {
            return nonceCandidate;
        }
    }

    return undefined;
}

export function getCspNonceFromMeta(): string | undefined {
    if (typeof document === 'undefined') {
        return undefined;
    }

    const nonceCandidate = document
        .querySelector('meta[name="csp-nonce"]')
        ?.getAttribute('content');

    if (!nonceCandidate || nonceCandidate.trim().length === 0) {
        return undefined;
    }

    return nonceCandidate;
}
