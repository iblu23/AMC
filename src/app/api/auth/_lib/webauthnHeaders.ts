export function withWebauthnSecurityHeaders(response: Response): Response {
    const headers = new Headers(response.headers);
    headers.set('Cross-Origin-Opener-Policy', 'same-origin');
    headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
    headers.set('Cross-Origin-Resource-Policy', 'same-origin');
    headers.set(
        'Permissions-Policy',
        'publickey-credentials-get=(self), publickey-credentials-create=(self)'
    );

    return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
    });
}
