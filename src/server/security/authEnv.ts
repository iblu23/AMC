import { log } from '@/lib/logger';

function handleInvalidAuthEnv(input: {
    envVarName: string;
    rawValue: string;
    fallback: number;
}): number {
    if (process.env.NODE_ENV === 'production') {
        throw new Error(
            `${input.envVarName} must be a positive integer (seconds). Received "${input.rawValue}".`
        );
    }

    log.warn('Invalid auth TTL env detected; using fallback in non-production', {
        route: 'auth-env',
        envVarName: input.envVarName,
        configuredValue: input.rawValue,
        fallbackSeconds: input.fallback,
    });

    return input.fallback;
}

export function parseAuthPositiveIntEnv(envVarName: string, fallback: number): number {
    const raw = process.env[envVarName];
    if (!raw) {
        return fallback;
    }

    const normalized = raw.trim();
    if (!/^\d+$/.test(normalized)) {
        return handleInvalidAuthEnv({
            envVarName,
            rawValue: normalized,
            fallback,
        });
    }

    const parsed = Number.parseInt(normalized, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        return handleInvalidAuthEnv({
            envVarName,
            rawValue: normalized,
            fallback,
        });
    }

    return parsed;
}
