import { NextResponse } from 'next/server';
import { validateEncryptionSetup } from '@/lib/encryption';
import { isRateLimitConfigured } from '@/lib/rate-limit';

interface CheckResult {
    name: string;
    status: 'pass' | 'fail' | 'warn';
    detail: string;
}

export async function GET() {
    const checks: CheckResult[] = [];

    // 1. Encryption key
    const enc = validateEncryptionSetup();
    checks.push({
        name: 'encryption_key',
        status: enc.valid ? 'pass' : 'fail',
        detail: enc.valid
            ? 'AES-256-GCM encryption key configured and validated'
            : enc.errors.join('; '),
    });

    // 2. Clerk auth
    const clerkKey = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
    const clerkSecret = !!process.env.CLERK_SECRET_KEY;
    checks.push({
        name: 'clerk_auth',
        status: clerkKey && clerkSecret ? 'pass' : 'fail',
        detail:
            clerkKey && clerkSecret
                ? 'Clerk authentication configured'
                : `Missing: ${!clerkKey ? 'NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ' : ''}${!clerkSecret ? 'CLERK_SECRET_KEY' : ''}`.trim(),
    });

    // 3. Rate limiting (Upstash)
    checks.push({
        name: 'rate_limiting',
        status: isRateLimitConfigured() ? 'pass' : 'warn',
        detail: isRateLimitConfigured()
            ? 'Upstash Redis rate limiting configured'
            : 'Rate limiting not configured — UPSTASH_REDIS_REST_URL/TOKEN missing',
    });

    // 4. Database
    const dbUrl = !!process.env.DATABASE_URL;
    checks.push({
        name: 'database',
        status: dbUrl ? 'pass' : 'fail',
        detail: dbUrl ? 'Database URL configured' : 'DATABASE_URL not set',
    });

    // 5. Sentry
    const sentryDsn = !!process.env.SENTRY_DSN;
    checks.push({
        name: 'error_monitoring',
        status: sentryDsn ? 'pass' : 'warn',
        detail: sentryDsn
            ? 'Sentry DSN configured'
            : 'SENTRY_DSN not set — error monitoring disabled',
    });

    // 6. Search hash salt
    const searchSalt = !!(process.env.SEARCH_HASH_SALT || process.env.ENCRYPTION_KEY);
    checks.push({
        name: 'search_hash_salt',
        status: searchSalt ? 'pass' : 'warn',
        detail: searchSalt ? 'Search hash salt available' : 'No SEARCH_HASH_SALT configured',
    });

    // 7. Audit retention
    const retentionDays = parseInt(process.env.AUDIT_RETENTION_DAYS || '730', 10);
    checks.push({
        name: 'audit_retention',
        status: retentionDays >= 730 ? 'pass' : 'warn',
        detail: `Audit log retention: ${retentionDays} days (minimum 730 recommended for HIPAA)`,
    });

    // 8. Node environment
    checks.push({
        name: 'node_env',
        status: process.env.NODE_ENV === 'production' ? 'pass' : 'warn',
        detail: `NODE_ENV=${process.env.NODE_ENV || 'undefined'}`,
    });

    const passCount = checks.filter((c) => c.status === 'pass').length;
    const failCount = checks.filter((c) => c.status === 'fail').length;
    const warnCount = checks.filter((c) => c.status === 'warn').length;

    return NextResponse.json({
        status: failCount === 0 ? 'healthy' : 'unhealthy',
        score: `${passCount}/${checks.length}`,
        summary: { pass: passCount, fail: failCount, warn: warnCount },
        checks,
        timestamp: new Date().toISOString(),
    });
}
