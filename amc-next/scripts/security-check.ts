#!/usr/bin/env tsx
/**
 * AMC Security Validation Script
 * Run: npx tsx scripts/security-check.ts
 *
 * Validates all security configurations are properly set up
 * before deployment. Exit code 1 = critical failures found.
 */

import { readFileSync, existsSync } from 'fs';
import { join } from 'path';

const ROOT = join(__dirname, '..');
let failures = 0;
let warnings = 0;
let passes = 0;

function pass(msg: string) {
    console.log(`  ✅ ${msg}`);
    passes++;
}
function warn(msg: string) {
    console.log(`  ⚠️  ${msg}`);
    warnings++;
}
function fail(msg: string) {
    console.log(`  ❌ ${msg}`);
    failures++;
}

function fileExists(path: string): boolean {
    return existsSync(join(ROOT, path));
}

function fileContains(path: string, needle: string): boolean {
    if (!fileExists(path)) return false;
    return readFileSync(join(ROOT, path), 'utf8').includes(needle);
}

console.log('\n🛡️  AMC Security Validation — 2026 Medical Grade\n');

// ── 1. Required Files ──
console.log('📁 Required Security Files:');
const requiredFiles = [
    'src/lib/encryption.ts',
    'src/lib/audit.ts',
    'src/lib/rate-limit.ts',
    'src/lib/secure-api.ts',
    'src/lib/security-headers.ts',
    'src/lib/geo-block.ts',
    'src/middleware.ts',
    'src/components/consent-banner.tsx',
    'src/app/api/consent/route.ts',
    'src/app/api/patient-data/route.ts',
    'src/app/api/audit-logs/route.ts',
    'src/app/api/data-erasure/route.ts',
    'src/app/api/security-check/route.ts',
    'vercel.json',
    'prisma/schema.prisma',
];

for (const f of requiredFiles) {
    fileExists(f) ? pass(f) : fail(`Missing: ${f}`);
}

// ── 2. Prisma Schema Security Models ──
console.log('\n🗄️  Prisma Schema Security Models:');
const schemaModels = [
    'AuditLog',
    'PatientEncryptedData',
    'ConsentRecord',
    'SecurityEvent',
    'DataErasureRequest',
];
for (const model of schemaModels) {
    fileContains('prisma/schema.prisma', `model ${model}`)
        ? pass(`Model ${model} defined`)
        : fail(`Model ${model} missing from schema`);
}

// ── 3. Security Headers ──
console.log('\n🔒 Security Headers:');
const headerChecks = [
    'X-Content-Type-Options',
    'X-Frame-Options',
    'Strict-Transport-Security',
    'Content-Security-Policy',
    'Referrer-Policy',
    'Permissions-Policy',
    'X-XSS-Protection',
];
for (const header of headerChecks) {
    fileContains('vercel.json', header)
        ? pass(`${header} in vercel.json`)
        : fail(`${header} missing from vercel.json`);
}

// ── 4. Middleware Security ──
console.log('\n🛡️  Middleware:');
fileContains('src/middleware.ts', 'clerkMiddleware')
    ? pass('Clerk auth middleware')
    : fail('Clerk middleware not found');
fileContains('src/middleware.ts', 'x-vercel-ip-country')
    ? pass('EU geo-blocking')
    : fail('Geo-blocking not implemented');
fileContains('src/middleware.ts', 'isProtectedRoute')
    ? pass('Protected route matcher')
    : fail('Protected routes not defined');

// ── 5. Encryption ──
console.log('\n🔐 Encryption:');
fileContains('src/lib/encryption.ts', 'aes-256-gcm')
    ? pass('AES-256-GCM algorithm')
    : fail('AES-256-GCM not found');
fileContains('src/lib/encryption.ts', 'ENCRYPTION_KEY')
    ? pass('Encryption key env var')
    : fail('ENCRYPTION_KEY reference missing');
fileContains('src/lib/encryption.ts', 'keyVersion')
    ? pass('Key rotation support')
    : warn('Key rotation not found');

// ── 6. Rate Limiting ──
console.log('\n⚡ Rate Limiting:');
fileContains('src/lib/rate-limit.ts', 'Ratelimit')
    ? pass('Upstash Ratelimit')
    : fail('Rate limiting not implemented');
fileContains('src/lib/rate-limit.ts', 'slidingWindow')
    ? pass('Sliding window algorithm')
    : warn('Sliding window not found');

// ── 7. Audit Logging ──
console.log('\n📋 Audit Logging:');
fileContains('src/lib/audit.ts', 'stripPHI')
    ? pass('PHI stripping in audit logs')
    : fail('PHI not stripped from audit logs');
fileContains('src/lib/audit.ts', 'purgeExpiredAuditLogs')
    ? pass('Audit log retention/purge')
    : warn('Audit log purge not found');

// ── 8. GDPR Compliance ──
console.log('\n🇪🇺 GDPR Compliance:');
fileContains('src/components/consent-banner.tsx', 'CONSENT_VERSION')
    ? pass('Versioned consent banner')
    : fail('Consent banner not versioned');
fileContains('src/app/api/data-erasure/route.ts', 'GDPR Art. 17')
    ? pass('Right to erasure (Art. 17)')
    : fail('Data erasure not implemented');
fileContains('prisma/schema.prisma', 'ConsentRecord')
    ? pass('Consent records stored')
    : fail('Consent records not in schema');

// ── 9. API Security ──
console.log('\n🔌 API Security:');
fileContains('src/lib/secure-api.ts', 'ZodSchema')
    ? pass('Zod validation in API wrapper')
    : fail('Zod validation missing');
fileContains('src/lib/secure-api.ts', 'checkRateLimit')
    ? pass('Rate limiting in API wrapper')
    : fail('Rate limiting missing from API wrapper');
fileContains('src/lib/secure-api.ts', 'auditLog')
    ? pass('Audit logging in API wrapper')
    : fail('Audit logging missing from API wrapper');

// ── 10. No Secrets Exposed ──
console.log('\n🚫 Secret Leak Check:');
const clientFiles = ['src/app/layout.tsx', 'src/components/consent-banner.tsx'];
const secrets = [
    'JWT_SECRET',
    'DATABASE_URL',
    'BLOB_READ_WRITE_TOKEN',
    'ENCRYPTION_KEY',
    'CLERK_SECRET_KEY',
];
let secretLeak = false;
for (const file of clientFiles) {
    for (const secret of secrets) {
        if (fileContains(file, `process.env.${secret}`)) {
            fail(`Secret ${secret} exposed in client file ${file}`);
            secretLeak = true;
        }
    }
}
if (!secretLeak) pass('No server secrets in client files');

// ── Summary ──
console.log('\n' + '═'.repeat(50));
console.log(`\n📊 Results: ${passes} passed, ${warnings} warnings, ${failures} failures`);
if (failures > 0) {
    console.log('\n❌ SECURITY CHECK FAILED — Fix critical issues before deployment.\n');
    process.exit(1);
} else if (warnings > 0) {
    console.log('\n⚠️  PASSED WITH WARNINGS — Review before production deployment.\n');
    process.exit(0);
} else {
    console.log('\n✅ ALL SECURITY CHECKS PASSED — Ready for deployment.\n');
    process.exit(0);
}
