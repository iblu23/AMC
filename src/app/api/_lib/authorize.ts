import { NextRequest, NextResponse } from 'next/server';

export const AUTHORIZATION_ROLES = {
    SUPERADMIN: 'superadmin',
    ADMIN: 'admin',
    USER: 'user',
} as const;

export type AuthorizedRole = (typeof AUTHORIZATION_ROLES)[keyof typeof AUTHORIZATION_ROLES];

export type AuthorizedRequestUser = {
    id?: number | string;
    email?: string | null;
    role: string;
    permissions?: readonly string[];
};

export type RequestWithUser<TRequest extends NextRequest = NextRequest> = TRequest & {
    user?: unknown;
};

export type AuthorizedRequest<TRequest extends NextRequest = NextRequest> = TRequest & {
    user: AuthorizedRequestUser;
};

type AuthorizationStatus = 401 | 403;
type AuthorizationCode = 'AUTH_UNAUTHORIZED' | 'AUTH_FORBIDDEN';

type AuthorizationFailureBody = {
    success: false;
    error: {
        code: AuthorizationCode;
        message: string;
        statusCode: AuthorizationStatus;
    };
};

export type AuthorizationAllowed<TRequest extends NextRequest = NextRequest> = {
    allowed: true;
    request: AuthorizedRequest<TRequest>;
    user: AuthorizedRequestUser;
};

export type AuthorizationDenied = {
    allowed: false;
    response: NextResponse<AuthorizationFailureBody>;
};

export type AuthorizationResult<TRequest extends NextRequest = NextRequest> =
    | AuthorizationAllowed<TRequest>
    | AuthorizationDenied;

export type AuthorizedRouteHandler<
    TRequest extends NextRequest = NextRequest,
    TContext = unknown,
> = (request: AuthorizedRequest<TRequest>, context?: TContext) => Promise<Response> | Response;

export type HttpMethod = 'DELETE' | 'GET' | 'PATCH' | 'POST' | 'PUT';

export type AuthorizedRouteConfig<
    TRequest extends NextRequest = NextRequest,
    TContext = unknown,
> = {
    method: HttpMethod;
    roles: readonly AuthorizedRole[];
    handler: AuthorizedRouteHandler<TRequest, TContext>;
};

function authorizationError(
    statusCode: AuthorizationStatus,
    code: AuthorizationCode,
    message: string
): NextResponse<AuthorizationFailureBody> {
    return NextResponse.json(
        {
            success: false,
            error: {
                code,
                message,
                statusCode,
            },
        },
        { status: statusCode }
    );
}

function isRequestUserCandidate(value: unknown): value is Record<string, unknown> {
    return Boolean(value) && typeof value === 'object';
}

function extractRequestUser<TRequest extends NextRequest>(
    request: RequestWithUser<TRequest>
): AuthorizedRequestUser | null {
    if (!isRequestUserCandidate(request.user)) {
        return null;
    }

    const role = request.user.role;
    if (typeof role !== 'string' || role.trim().length === 0) {
        return null;
    }

    const id =
        typeof request.user.id === 'number' || typeof request.user.id === 'string'
            ? request.user.id
            : undefined;
    const email = typeof request.user.email === 'string' ? request.user.email : null;
    const permissions = Array.isArray(request.user.permissions)
        ? request.user.permissions.filter((entry): entry is string => typeof entry === 'string')
        : undefined;

    return {
        id,
        email,
        role,
        permissions,
    };
}

/**
 * Verifies that a previously-authenticated request exposes a user object and
 * that the user's role is included in the permitted role list.
 *
 * Expected upstream contract:
 *   req.user = { id, email, role, permissions? }
 */
export function authorize<TRequest extends NextRequest>(
    request: RequestWithUser<TRequest>,
    permittedRoles: readonly AuthorizedRole[]
): AuthorizationResult<TRequest> {
    const user = extractRequestUser(request);

    if (!user) {
        return {
            allowed: false,
            response: authorizationError(401, 'AUTH_UNAUTHORIZED', 'Authentication required'),
        };
    }

    if (!permittedRoles.includes(user.role as AuthorizedRole)) {
        return {
            allowed: false,
            response: authorizationError(403, 'AUTH_FORBIDDEN', 'Insufficient role privileges'),
        };
    }

    return {
        allowed: true,
        request: request as AuthorizedRequest<TRequest>,
        user,
    };
}

/**
 * Wraps a single route handler with role-based authorization.
 *
 * Example:
 *   export const GET = withAuthorization(
 *     [AUTHORIZATION_ROLES.SUPERADMIN, AUTHORIZATION_ROLES.ADMIN],
 *     async (request) => NextResponse.json({ success: true, userId: request.user.id })
 *   );
 */
export function withAuthorization<TRequest extends NextRequest = NextRequest, TContext = unknown>(
    permittedRoles: readonly AuthorizedRole[],
    handler: AuthorizedRouteHandler<TRequest, TContext>
) {
    return async function authorizedHandler(
        request: RequestWithUser<TRequest>,
        context?: TContext
    ): Promise<Response> {
        const result = authorize(request, permittedRoles);
        if (!result.allowed) {
            return result.response;
        }

        return handler(result.request, context);
    };
}

/**
 * Builds multiple protected handlers from one array config so route files do not
 * repeat the same authorization boilerplate for each HTTP method.
 *
 * Example:
 *   export const { GET, POST } = createAuthorizedRouteHandlers([
 *     {
 *       method: 'GET',
 *       roles: [AUTHORIZATION_ROLES.ADMIN, AUTHORIZATION_ROLES.SUPERADMIN],
 *       handler: async (request) => NextResponse.json({ success: true, role: request.user.role }),
 *     },
 *     {
 *       method: 'POST',
 *       roles: [AUTHORIZATION_ROLES.SUPERADMIN],
 *       handler: async () => NextResponse.json({ success: true }),
 *     },
 *   ]);
 */
export function createAuthorizedRouteHandlers<
    TRequest extends NextRequest = NextRequest,
    TContext = unknown,
>(configs: readonly AuthorizedRouteConfig<TRequest, TContext>[]) {
    return configs.reduce(
        (handlers, config) => {
            handlers[config.method] = withAuthorization(config.roles, config.handler);
            return handlers;
        },
        {} as Partial<
            Record<
                HttpMethod,
                (request: RequestWithUser<TRequest>, context?: TContext) => Promise<Response>
            >
        >
    );
}
