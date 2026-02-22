export function buildRequestHeaders(
    options: RequestInit = {},
    authToken?: string | null
): Record<string, string> {
    const headers: Record<string, string> = {
        ...(options.headers as Record<string, string>),
    };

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

    return headers;
}
