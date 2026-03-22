const ALL_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const;

type HttpMethod = (typeof ALL_METHODS)[number];

export function methodNotAllowed(method: HttpMethod) {
    return async function notAllowed(request: Request): Promise<Response> {
        const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

        return Response.json(
            {
                success: false,
                error: `Method ${method} not allowed`,
            },
            {
                status: 405,
                headers: {
                    Allow: ALL_METHODS.join(', '),
                    'x-request-id': requestId,
                },
            }
        );
    };
}
