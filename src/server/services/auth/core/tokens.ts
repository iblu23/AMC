import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';
import { parseAuthPositiveIntEnv } from '@/server/security/authEnv';
import { getJwtSecret as resolveJwtSecret } from '@/server/security/jwtSecret';
import { AuthDomainError } from './legacy';

export type { JwtPayload } from './legacy';
export { AuthDomainError };

type TokenJwtPayload = {
    id: number;
    email: string;
    role: string;
    tokenType?: 'access';
    sessionVersion?: string;
    iat?: number;
    exp?: number;
};

const ACCESS_TOKEN_TTL_SECONDS = parseAuthPositiveIntEnv('AUTH_ACCESS_TOKEN_TTL', 900);

type TokenCapabilityDeps = {
    getJwtSecret: () => string | null;
    verifyAuthToken: (token: string, jwtSecret: string) => TokenJwtPayload;
    verifyTokenFromRequest: (request: NextRequest) => TokenJwtPayload | null;
    signAuthToken: (
        payload: { id: number; email: string; role: string },
        jwtSecret: string
    ) => string;
};

export function createTokenCapability(deps: TokenCapabilityDeps) {
    return {
        getJwtSecret: () => deps.getJwtSecret(),
        verifyAuthToken: (token: string, jwtSecret: string) =>
            deps.verifyAuthToken(token, jwtSecret),
        verifyTokenFromRequest: (request: NextRequest) => deps.verifyTokenFromRequest(request),
        signAuthToken: (payload: { id: number; email: string; role: string }, jwtSecret: string) =>
            deps.signAuthToken(payload, jwtSecret),
    };
}

const tokenCapability = createTokenCapability({
    getJwtSecret: () =>
        resolveJwtSecret({
            context: 'auth-service',
            allowDevelopmentFallback: true,
            throwOnMissingInProduction: false,
        }),
    verifyAuthToken: (token: string, jwtSecret: string) => {
        try {
            const decoded = jwt.verify(token, jwtSecret) as TokenJwtPayload;
            if (decoded.tokenType && decoded.tokenType !== 'access') {
                throw new Error('Invalid token type');
            }
            return decoded;
        } catch {
            throw new AuthDomainError('Invalid or expired token', 401);
        }
    },
    verifyTokenFromRequest: (request: NextRequest) => {
        const header = request.headers.get('authorization');
        if (!header || !header.startsWith('Bearer ')) {
            return null;
        }

        const token = header.split(' ')[1];
        const jwtSecret = resolveJwtSecret({
            context: 'auth-service',
            allowDevelopmentFallback: true,
            throwOnMissingInProduction: false,
        });

        if (!jwtSecret) {
            return null;
        }

        try {
            return jwt.verify(token, jwtSecret) as TokenJwtPayload;
        } catch {
            return null;
        }
    },
    signAuthToken: (payload: { id: number; email: string; role: string }, jwtSecret: string) =>
        jwt.sign(
            {
                ...payload,
                tokenType: 'access',
                sessionVersion: 'v2',
            },
            jwtSecret,
            { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
        ),
});

export function getJwtSecret() {
    return tokenCapability.getJwtSecret();
}

export function verifyAuthToken(token: string, jwtSecret: string) {
    return tokenCapability.verifyAuthToken(token, jwtSecret);
}

export function verifyTokenFromRequest(request: NextRequest) {
    return tokenCapability.verifyTokenFromRequest(request);
}

export function signAuthToken(
    payload: { id: number; email: string; role: string },
    jwtSecret: string
) {
    return tokenCapability.signAuthToken(payload, jwtSecret);
}
