export function buildRequestHeaders(
    options: RequestInit = {},
    authToken?: string | null
): Record<string, string> {
    const method = (options.method ?? 'GET').toUpperCase();
    const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS'].includes(method);
    const headers: Record<string, string> = {
        ...(options.headers as Record<string, string>),
    };

    if (!headers['Accept']) {
        headers['Accept'] = 'application/json';
    }

    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }

    if (
        options.body !== undefined &&
        options.body !== null &&
        !(options.body instanceof FormData)
    ) {
        headers['Content-Type'] = 'application/json';
    }

    // Provide explicit same-origin proof for WAF CSRF heuristics on unsafe requests.
    if (isUnsafeMethod && !headers['x-csrf-token'] && !headers['X-CSRF-Token']) {
        headers['x-csrf-token'] = 'same-origin';
    }

    return headers;
}
