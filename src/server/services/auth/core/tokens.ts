import type { NextRequest } from 'next/server';
import {
    AuthDomainError,
    getJwtSecret as getJwtSecretLegacy,
    signAuthToken as signAuthTokenLegacy,
    verifyAuthToken as verifyAuthTokenLegacy,
    verifyTokenFromRequest as verifyTokenFromRequestLegacy,
} from './legacy';

export type { JwtPayload } from './legacy';
export { AuthDomainError };

type TokenCapabilityDeps = {
    getJwtSecret: typeof getJwtSecretLegacy;
    verifyAuthToken: typeof verifyAuthTokenLegacy;
    verifyTokenFromRequest: typeof verifyTokenFromRequestLegacy;
    signAuthToken: typeof signAuthTokenLegacy;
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
    getJwtSecret: getJwtSecretLegacy,
    verifyAuthToken: verifyAuthTokenLegacy,
    verifyTokenFromRequest: verifyTokenFromRequestLegacy,
    signAuthToken: signAuthTokenLegacy,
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
