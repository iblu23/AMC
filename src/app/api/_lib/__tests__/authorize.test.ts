import { describe, expect, it } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import {
    AUTHORIZATION_ROLES,
    authorize,
    createAuthorizedRouteHandlers,
    withAuthorization,
    type AuthorizedRequestUser,
    type RequestWithUser,
} from '@/app/api/_lib/authorize';

function createRequest(user?: AuthorizedRequestUser | null): RequestWithUser {
    const request = new NextRequest('http://localhost/api/test');
    if (user !== undefined) {
        Object.assign(request, { user });
    }
    return request as RequestWithUser;
}

describe('authorize', () => {
    it('returns 401 when req.user is missing', async () => {
        const result = authorize(createRequest(undefined), [AUTHORIZATION_ROLES.ADMIN]);

        expect(result.allowed).toBe(false);
        if (result.allowed) {
            throw new Error('Expected authorization to fail');
        }

        expect(result.response.status).toBe(401);
        await expect(result.response.json()).resolves.toEqual({
            success: false,
            error: {
                code: 'AUTH_UNAUTHORIZED',
                message: 'Authentication required',
                statusCode: 401,
            },
        });
    });

    it('returns 403 when the user role is not permitted', async () => {
        const result = authorize(
            createRequest({ id: 12, email: 'user@example.com', role: 'user' }),
            [AUTHORIZATION_ROLES.ADMIN, AUTHORIZATION_ROLES.SUPERADMIN]
        );

        expect(result.allowed).toBe(false);
        if (result.allowed) {
            throw new Error('Expected authorization to fail');
        }

        expect(result.response.status).toBe(403);
        await expect(result.response.json()).resolves.toEqual({
            success: false,
            error: {
                code: 'AUTH_FORBIDDEN',
                message: 'Insufficient role privileges',
                statusCode: 403,
            },
        });
    });

    it('returns the typed user when the role is permitted', () => {
        const result = authorize(
            createRequest({ id: 7, email: 'admin@example.com', role: 'admin' }),
            [AUTHORIZATION_ROLES.ADMIN, AUTHORIZATION_ROLES.SUPERADMIN]
        );

        expect(result.allowed).toBe(true);
        if (!result.allowed) {
            throw new Error('Expected authorization to succeed');
        }

        expect(result.user).toEqual({
            id: 7,
            email: 'admin@example.com',
            role: 'admin',
            permissions: undefined,
        });
        expect(result.request.user.role).toBe('admin');
    });
});

describe('withAuthorization', () => {
    it('wraps a single handler and exposes request.user to the handler', async () => {
        const GET = withAuthorization([AUTHORIZATION_ROLES.ADMIN], async (request) => {
            return NextResponse.json({
                success: true,
                userId: request.user.id,
                role: request.user.role,
            });
        });

        const response = await GET(
            createRequest({ id: 19, email: 'admin@example.com', role: 'admin' })
        );

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({
            success: true,
            userId: 19,
            role: 'admin',
        });
    });
});

describe('createAuthorizedRouteHandlers', () => {
    it('builds multiple protected handlers from one config array', async () => {
        const handlers = createAuthorizedRouteHandlers([
            {
                method: 'GET',
                roles: [AUTHORIZATION_ROLES.ADMIN, AUTHORIZATION_ROLES.SUPERADMIN],
                handler: async (request) =>
                    NextResponse.json({ method: 'GET', role: request.user.role }),
            },
            {
                method: 'POST',
                roles: [AUTHORIZATION_ROLES.SUPERADMIN],
                handler: async (request) =>
                    NextResponse.json({ method: 'POST', role: request.user.role }),
            },
        ]);

        const getResponse = await handlers.GET?.(
            createRequest({ id: 1, email: 'admin@example.com', role: 'admin' })
        );
        const postResponse = await handlers.POST?.(
            createRequest({ id: 2, email: 'root@example.com', role: 'superadmin' })
        );
        const deniedPostResponse = await handlers.POST?.(
            createRequest({ id: 3, email: 'admin@example.com', role: 'admin' })
        );

        expect(getResponse?.status).toBe(200);
        await expect(getResponse?.json()).resolves.toEqual({ method: 'GET', role: 'admin' });

        expect(postResponse?.status).toBe(200);
        await expect(postResponse?.json()).resolves.toEqual({ method: 'POST', role: 'superadmin' });

        expect(deniedPostResponse?.status).toBe(403);
    });
});
