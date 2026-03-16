import { log } from '@/lib/logger';

type JwtSecretSource = 'env' | 'development-fallback' | 'missing';

type JwtSecretOptions = {
    context: string;
    allowDevelopmentFallback?: boolean;
    throwOnMissingInProduction?: boolean;
};

export type JwtSecretResolution = {
    secret: string | null;
    source: JwtSecretSource;
    usedFallback: boolean;
};

type GlobalJwtState = typeof globalThis & {
    __amcJwtDevFallbackSecret?: string;
    __amcJwtWarnings?: Set<string>;
};

const MIN_JWT_SECRET_LENGTH = 32;

function getWarningStore(): Set<string> {
    const jwtGlobal = globalThis as GlobalJwtState;
    if (!jwtGlobal.__amcJwtWarnings) {
        jwtGlobal.__amcJwtWarnings = new Set<string>();
    }

    return jwtGlobal.__amcJwtWarnings;
}

function warnOnce(key: string, message: string, metadata?: Record<string, unknown>): void {
    const store = getWarningStore();
    if (store.has(key)) {
        return;
    }

    store.add(key);
    log.warn(message, metadata);
}

function createDevelopmentFallbackSecret(): string {
    const bytes = new Uint8Array(64);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
        .map((value) => value.toString(16).padStart(2, '0'))
        .join('');
}

function getDevelopmentFallbackSecret(): string {
    const jwtGlobal = globalThis as GlobalJwtState;

    if (!jwtGlobal.__amcJwtDevFallbackSecret) {
        jwtGlobal.__amcJwtDevFallbackSecret = createDevelopmentFallbackSecret();
    }

    return jwtGlobal.__amcJwtDevFallbackSecret;
}

export function resolveJwtSecret(options: JwtSecretOptions): JwtSecretResolution {
    const configuredSecret = process.env.JWT_SECRET?.trim();
    const isProduction = process.env.NODE_ENV === 'production';

    if (configuredSecret) {
        if (configuredSecret.length < MIN_JWT_SECRET_LENGTH) {
            warnOnce('jwt-secret-too-short', 'JWT_SECRET is shorter than recommended minimum', {
                route: options.context,
                configuredLength: configuredSecret.length,
                recommendedMinimum: MIN_JWT_SECRET_LENGTH,
            });
        }

        return {
            secret: configuredSecret,
            source: 'env',
            usedFallback: false,
        };
    }

    if (isProduction) {
        warnOnce('jwt-secret-missing-production', 'JWT_SECRET is missing in production', {
            route: options.context,
        });

        if (options.throwOnMissingInProduction !== false) {
            throw new Error('JWT_SECRET environment variable is required in production');
        }

        return {
            secret: null,
            source: 'missing',
            usedFallback: false,
        };
    }

    if (options.allowDevelopmentFallback === false) {
        warnOnce(
            'jwt-secret-missing-no-fallback',
            'JWT_SECRET is missing and fallback is disabled',
            {
                route: options.context,
            }
        );

        return {
            secret: null,
            source: 'missing',
            usedFallback: false,
        };
    }

    warnOnce('jwt-secret-dev-fallback', 'Using generated development JWT fallback secret', {
        route: options.context,
    });

    return {
        secret: getDevelopmentFallbackSecret(),
        source: 'development-fallback',
        usedFallback: true,
    };
}

export function getJwtSecret(options: JwtSecretOptions): string | null {
    return resolveJwtSecret(options).secret;
}
