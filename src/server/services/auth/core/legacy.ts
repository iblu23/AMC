import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';
import { getJwtSecret as resolveJwtSecret } from '@/server/security/jwtSecret';

import type { NextRequest } from 'next/server';
import {
    generateAuthenticationOptions,
    generateRegistrationOptions,
    verifyAuthenticationResponse,
    verifyRegistrationResponse,
} from '@simplewebauthn/server';
import {
    countAdminUsers,
    createAdminEmailVerificationToken,
    consumeAdminEmailVerificationToken,
    deleteAdminUser,
    ensureHardcodedSuperadmin,
    findActiveAdminUserByEmailWithPassword,
    findAdminUserByEmail,
    findAdminUserById,
    findAdminUserPasswordById,
    findAdminUserVerificationStateByEmail,
    insertAdminUser,
    listAdminUsers,
    markAdminEmailVerified,
    updateAdminUserEmail,
    updateAdminUserPassword,
    updateAdminUserRole,
} from '@/server/repositories/user.repository';
import {
    clearFailedLoginAttemptsForUser,
    createAuthSession,
    disableTwoFactorForUser,
    getAuthSessionTerminationAuditForUser,
    getAuthSessionOverviewForUser,
    getAdminSecurityStateById,
    getAuthSessionByRefreshHash,
    hasKnownDeviceFingerprint,
    insertAuthAuditEvent,
    revokeActiveSessionsForUser,
    revokeAllSessionsForUser,
    revokeAuthSessionByRefreshHash,
    rotateAuthSessionRefreshToken,
    updateAdminLoginContext,
    upsertAdminTwoFactorSecrets,
    updateBackupCodesForUser,
    registerFailedLoginAttemptForUser,
    listAuthAuditLogs,
    countSuperadminUsers,
    getPasswordHistoryForUser,
    recordPasswordInHistory,
} from '@/server/repositories/authSecurity.repository';
import {
    consumeWebauthnChallenge,
    createWebauthnChallenge,
    getActiveWebauthnCredentialByCredentialId,
    insertWebauthnCredential,
    listActiveWebauthnCredentialsByUser,
    pruneExpiredWebauthnChallenges,
    revokeWebauthnCredentialById,
    updateWebauthnCredentialCounter,
} from '@/server/repositories/authWebauthn.repository';
import { decryptSensitiveValue, encryptSensitiveValue } from '@/server/security/encryption';
import { validateAdminEmailAddress } from '@/server/security/emailValidation';
import { hashAdminPassword, verifyAdminPassword } from '@/server/security/passwordHasher';
import { parseAuthPositiveIntEnv } from '@/server/security/authEnv';
import {
    buildOtpAuthUrl,
    deriveDeviceFingerprint,
    generateBackupRecoveryCodes,
    generateOtpQrCodeDataUrl,
    generateTotpSecret,
    sanitizeRecoveryCode,
    verifyTotpCode,
} from '@/server/security/totp';
import {
    enforcePasswordPolicy,
    validatePasswordPolicy,
    PASSWORD_HISTORY_DEPTH,
} from '@/server/security/passwordPolicy';
import { sanitizeAuditDetail } from '@/server/security/auditSanitizer';
import { getPermissionsForRole } from '@/server/security/rbac';
import { checkProgressiveRateLimit } from '@/server/utils/rateLimit';
import {
    buildSuperadminAuditContext,
    recordSuperadminAuditEntry,
    SUPERADMIN_AUDIT_ACTIONS,
} from '@/server/services/superadminAuditService';
import type {
    AuditLogQuery,
    ChangePasswordInput,
    LoginInput,
    RegisterInput,
    ResendVerificationInput,
    ResetAdminPasswordInput,
    UpdateAdminEmailInput,
    UpdateAdminRoleInput,
    VerifyEmailInput,
} from '@/server/validators/auth';

export type JwtPayload = {
    id: number;
    email: string;
    role: string;
    tokenType?: 'access';
    sessionVersion?: string;
    iat?: number;
    exp?: number;
};

export type LoginContext = {
    clientIp: string;
    userAgent: string;
    acceptLanguage: string;
    requestId: string;
    geoCountry?: string;
    geoCity?: string;
    geoRegion?: string;
    clientFingerprint?: string;
};

type StepUpTokenPayload = {
    tokenType: 'mfa_stepup';
    operation: string;
    adminUserId: number;
    authMethod: 'webauthn';
    iat?: number;
    exp?: number;
};

export class AuthDomainError extends Error {
    statusCode: number;
    code?: string;

    constructor(message: string, statusCode: number, code?: string) {
        super(message);
        this.name = 'AuthDomainError';
        this.statusCode = statusCode;
        this.code = code;
    }
}

function getErrorCode(error: unknown): string | undefined {
    if (!error || typeof error !== 'object') {
        return undefined;
    }

    if (typeof (error as { code?: unknown }).code === 'string') {
        return (error as { code: string }).code;
    }

    const cause = (error as { cause?: unknown }).cause;
    if (
        cause &&
        typeof cause === 'object' &&
        typeof (cause as { code?: unknown }).code === 'string'
    ) {
        return (cause as { code: string }).code;
    }

    return undefined;
}

function isRecoverableAuthStorageError(error: unknown): boolean {
    const code = getErrorCode(error);
    if (code === '42P01' || code === '42703') {
        return true;
    }

    if (
        code?.startsWith('08') ||
        code === '57P01' ||
        code === 'ETIMEDOUT' ||
        code === 'ECONNREFUSED' ||
        code === 'ECONNRESET' ||
        code === 'ENOTFOUND'
    ) {
        return true;
    }

    const message =
        typeof (error as { message?: unknown })?.message === 'string'
            ? ((error as { message: string }).message ?? '').toLowerCase()
            : '';

    return (
        message.includes('does not exist') ||
        message.includes('relation') ||
        message.includes('column')
    );
}

const ACCESS_TOKEN_TTL_SECONDS = parseAuthPositiveIntEnv('AUTH_ACCESS_TOKEN_TTL', 900);
const REFRESH_TOKEN_TTL_SECONDS = parseAuthPositiveIntEnv(
    'AUTH_REFRESH_TOKEN_TTL',
    60 * 60 * 24 * 7
);
const WEBAUTHN_CHALLENGE_TTL_SECONDS = parseAuthPositiveIntEnv('AUTH_WEBAUTHN_CHALLENGE_TTL', 300);
const STEP_UP_TOKEN_TTL_SECONDS = parseAuthPositiveIntEnv('AUTH_MFA_STEP_UP_TTL', 300);
const EMAIL_VERIFICATION_TTL_SECONDS = parseAuthPositiveIntEnv(
    'AUTH_EMAIL_VERIFICATION_TTL',
    60 * 60 * 24
);
const DEFAULT_SUPERADMIN_EMAIL = 'admin@artmedicalcenter.com';

function normalizeEmail(value: string): string {
    return value.trim().toLowerCase();
}

function resolveSuperadminBootstrapEmail(): string {
    const configured = process.env.SUPERADMIN_EMAIL?.trim();
    if (!configured) {
        return DEFAULT_SUPERADMIN_EMAIL;
    }

    if (!validateAdminEmailAddress(configured)) {
        throw new Error('SUPERADMIN_EMAIL must be a valid email address');
    }

    return normalizeEmail(configured);
}

const SUPERADMIN_EMAIL = resolveSuperadminBootstrapEmail();
function resolveSuperadminLoginEmails(): string[] {
    const configuredAliases = (process.env.SUPERADMIN_LOGIN_ALIASES ?? '')
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0)
        .map((entry) => normalizeEmail(entry));

    return Array.from(new Set([SUPERADMIN_EMAIL, DEFAULT_SUPERADMIN_EMAIL, ...configuredAliases]));
}

const SUPERADMIN_LOGIN_EMAILS = resolveSuperadminLoginEmails();
const SUPERADMIN_NAME = 'AMC Superadmin';
const SUPERADMIN_BOOTSTRAP_PASSWORD = process.env.SUPERADMIN_PASSWORD?.trim();

let superadminBootstrapPromise: Promise<void> | null = null;
let superadminBootstrapComplete = false;

function isSuperadminLoginAttempt(email: string): boolean {
    return SUPERADMIN_LOGIN_EMAILS.includes(normalizeEmail(email));
}

function toBase64Url(bytes: Uint8Array): string {
    return Buffer.from(bytes).toString('base64url');
}

function fromBase64Url(value: string): ReturnType<Uint8Array['slice']> {
    return new Uint8Array(Buffer.from(value, 'base64url')).slice();
}

function parseRpIdFromOrigin(origin: string): string {
    try {
        const url = new URL(origin);
        return url.hostname;
    } catch {
        return 'localhost';
    }
}

function getWebauthnOrigins(): string[] {
    const configured = process.env.AUTH_WEBAUTHN_ORIGIN?.trim();
    if (configured) {
        return configured
            .split(',')
            .map((entry) => entry.trim())
            .filter((entry) => entry.length > 0);
    }

    return [
        process.env.NEXT_PUBLIC_SITE_URL?.trim(),
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
        'http://localhost:3000',
    ].filter((entry): entry is string => Boolean(entry));
}

function getWebauthnRpId(): string {
    const configured = process.env.AUTH_WEBAUTHN_RP_ID?.trim();
    if (configured) {
        return configured;
    }

    const origins = getWebauthnOrigins();
    if (origins.length > 0) {
        return parseRpIdFromOrigin(origins[0]);
    }

    return 'localhost';
}

function getWebauthnRpName(): string {
    return process.env.AUTH_WEBAUTHN_RP_NAME?.trim() || 'AMC Admin';
}

function createStepUpToken(input: {
    adminUserId: number;
    operation: string;
    jwtSecret: string;
}): string {
    const payload: StepUpTokenPayload = {
        tokenType: 'mfa_stepup',
        operation: input.operation,
        adminUserId: input.adminUserId,
        authMethod: 'webauthn',
    };

    return jwt.sign(payload, input.jwtSecret, { expiresIn: STEP_UP_TOKEN_TTL_SECONDS });
}

function verifyStepUpToken(input: {
    token: string;
    expectedOperation: string;
    adminUserId: number;
    jwtSecret: string;
}): void {
    try {
        const payload = jwt.verify(input.token, input.jwtSecret) as StepUpTokenPayload;
        if (
            payload.tokenType !== 'mfa_stepup' ||
            payload.operation !== input.expectedOperation ||
            payload.adminUserId !== input.adminUserId ||
            payload.authMethod !== 'webauthn'
        ) {
            throw new Error('invalid-step-up');
        }
    } catch {
        throw new AuthDomainError('Hardware key re-verification required', 401, 'STEP_UP_REQUIRED');
    }
}

function parseDateValue(value: string | null): Date | null {
    if (!value) {
        return null;
    }
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) {
        return null;
    }
    return parsed;
}

function hashRefreshToken(refreshToken: string): string {
    return createHash('sha256').update(refreshToken).digest('hex');
}

function generateRefreshToken(): string {
    return randomBytes(48).toString('base64url');
}

function getRefreshSessionExpiry(): Date {
    return new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000);
}

function getLockUntilForFailedAttempts(failedAttempts: number): Date | null {
    if (failedAttempts < 5) {
        return null;
    }

    const exponent = Math.min(6, failedAttempts - 4);
    const minutes = 2 ** exponent;
    return new Date(Date.now() + minutes * 60 * 1000);
}

function hashVerificationToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

function createEmailVerificationTokenValue(): string {
    return randomBytes(32).toString('base64url');
}

function getEmailVerificationExpiry(): Date {
    return new Date(Date.now() + EMAIL_VERIFICATION_TTL_SECONDS * 1000);
}

function getPublicSiteUrl(): string {
    const primary = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    if (primary) {
        return primary.replace(/\/$/, '');
    }

    const fallback = process.env.VERCEL_URL?.trim();
    if (fallback) {
        return `https://${fallback.replace(/\/$/, '')}`;
    }

    return 'http://localhost:3000';
}

function isEmailVerifiedUser(user: {
    role: string;
    is_email_verified?: number | null;
    email_verified_at?: string | null;
}): boolean {
    if (user.role === 'superadmin') {
        return true;
    }

    return user.is_email_verified === 1 || Boolean(user.email_verified_at);
}

async function ensureSuperadminBootstrapInService(): Promise<void> {
    if (superadminBootstrapComplete) {
        return;
    }

    if (!SUPERADMIN_BOOTSTRAP_PASSWORD) {
        const adminCount = await countAdminUsers();
        if (adminCount > 0) {
            superadminBootstrapComplete = true;
            return;
        }

        throw new AuthDomainError(
            'Server configuration error: SUPERADMIN_PASSWORD not set',
            500,
            'SUPERADMIN_PASSWORD_MISSING'
        );
    }

    if (!superadminBootstrapPromise) {
        superadminBootstrapPromise = (async () => {
            const passwordHash = await hashAdminPassword(SUPERADMIN_BOOTSTRAP_PASSWORD);
            await ensureHardcodedSuperadmin({
                email: SUPERADMIN_EMAIL,
                passwordHash,
                name: SUPERADMIN_NAME,
            });
        })();
    }

    try {
        await superadminBootstrapPromise;
        superadminBootstrapComplete = true;
    } catch (error) {
        const adminCount = await countAdminUsers();
        if (adminCount > 0) {
            superadminBootstrapComplete = true;
            return;
        }

        throw error;
    } finally {
        if (!superadminBootstrapComplete) {
            superadminBootstrapPromise = null;
        }
    }
}

async function findAdminUserForLogin(inputEmail: string) {
    const email = normalizeEmail(inputEmail);
    const directMatch = await findActiveAdminUserByEmailWithPassword(email);
    if (directMatch) {
        return directMatch;
    }

    if (!SUPERADMIN_LOGIN_EMAILS.includes(email)) {
        return null;
    }

    for (const candidateEmail of SUPERADMIN_LOGIN_EMAILS) {
        if (candidateEmail === email) {
            continue;
        }

        const candidate = await findActiveAdminUserByEmailWithPassword(candidateEmail);
        if (candidate?.role === 'superadmin') {
            return candidate;
        }
    }

    return null;
}

async function sendAdminEmailVerificationMessage(input: {
    recipientEmail: string;
    recipientName: string;
    verificationToken: string;
}): Promise<void> {
    const smtpHost = process.env.SMTP_HOST?.trim();
    const smtpPortRaw = process.env.SMTP_PORT?.trim();
    const smtpUser = process.env.SMTP_USER?.trim();
    const smtpPass = process.env.SMTP_PASS;
    const smtpFrom = process.env.SMTP_FROM?.trim() || smtpUser;

    const smtpPort = smtpPortRaw ? Number.parseInt(smtpPortRaw, 10) : 587;

    if (!smtpHost || !smtpUser || !smtpPass || !smtpFrom || Number.isNaN(smtpPort)) {
        throw new AuthDomainError('Email verification service is not configured', 503);
    }

    const verificationUrl = `${getPublicSiteUrl()}/api/auth/email-verification/verify?token=${encodeURIComponent(input.verificationToken)}`;
    const transport = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
            user: smtpUser,
            pass: smtpPass,
        },
    });

    await transport.sendMail({
        from: smtpFrom,
        to: input.recipientEmail,
        subject: 'Verify your AMC backend account email',
        text: [
            `Hello ${input.recipientName},`,
            '',
            'Please verify your email address to activate backend access.',
            `Verification link: ${verificationUrl}`,
            '',
            'If you did not request this account, please ignore this message.',
        ].join('\n'),
    });
}

async function issueAndSendEmailVerification(input: {
    adminUserId: number;
    email: string;
    name: string;
}): Promise<void> {
    const verificationToken = createEmailVerificationTokenValue();
    const tokenHash = hashVerificationToken(verificationToken);
    const expiresAt = getEmailVerificationExpiry();

    await createAdminEmailVerificationToken({
        adminUserId: input.adminUserId,
        tokenHash,
        expiresAt,
    });

    await sendAdminEmailVerificationMessage({
        recipientEmail: input.email,
        recipientName: input.name,
        verificationToken,
    });
}

async function emitAuditEvent(input: {
    adminUserId: number | null;
    eventType: string;
    status: 'success' | 'failure' | 'warning';
    requestId: string;
    ipAddress: string;
    userAgent: string;
    detail: Record<string, unknown>;
}): Promise<void> {
    try {
        await insertAuthAuditEvent({
            ...input,
            detail: sanitizeAuditDetail(input.detail),
        });
    } catch {
        // audit logging must never block authentication flow
    }
}

async function emitSuperadminActivityIfApplicable(input: {
    adminUserId: number | null;
    action: keyof typeof SUPERADMIN_AUDIT_ACTIONS;
    resourceType: string;
    resourceId: string | number;
    status?: 'success' | 'failure' | 'warning';
    beforeState?: Record<string, unknown> | null;
    afterState?: Record<string, unknown> | null;
    metadata?: Record<string, unknown> | null;
    context: Pick<LoginContext, 'requestId' | 'clientIp' | 'userAgent'>;
}): Promise<void> {
    if (!input.adminUserId) {
        return;
    }

    const actor = await findAdminUserById(input.adminUserId);
    if (!actor || actor.role !== 'superadmin') {
        return;
    }

    await recordSuperadminAuditEntry({
        userId: input.adminUserId,
        action: SUPERADMIN_AUDIT_ACTIONS[input.action],
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        status: input.status ?? 'success',
        beforeState: input.beforeState,
        afterState: input.afterState,
        metadata: input.metadata,
        ...buildSuperadminAuditContext({
            requestId: input.context.requestId,
            ipAddress: input.context.clientIp,
            userAgent: input.context.userAgent,
        }),
    });
}

function buildContextDetail(context: LoginContext): Record<string, unknown> {
    return {
        acceptLanguage: context.acceptLanguage,
        geoCountry: context.geoCountry ?? 'unknown',
        geoCity: context.geoCity ?? 'unknown',
        geoRegion: context.geoRegion ?? 'unknown',
    };
}

async function triggerSecurityNotification(input: {
    eventType: string;
    requestId: string;
    ipAddress: string;
    adminUserId: number | null;
    detail: Record<string, unknown>;
}): Promise<void> {
    const webhookUrl = process.env.SECURITY_ALERT_WEBHOOK_URL;
    if (!webhookUrl) {
        return;
    }

    try {
        await fetch(webhookUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                eventType: input.eventType,
                requestId: input.requestId,
                ipAddress: input.ipAddress,
                adminUserId: input.adminUserId,
                detail: input.detail,
                occurredAt: new Date().toISOString(),
            }),
        });
    } catch {
        // notification failure is non-critical
    }
}

export function getJwtSecret(): string | null {
    return resolveJwtSecret({
        context: 'auth-service',
        allowDevelopmentFallback: true,
        throwOnMissingInProduction: false,
    });
}

export function verifyAuthToken(token: string, jwtSecret: string): JwtPayload {
    try {
        const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
        if (decoded.tokenType && decoded.tokenType !== 'access') {
            throw new Error('Invalid token type');
        }
        return decoded;
    } catch {
        throw new AuthDomainError('Invalid or expired token', 401);
    }
}

export function verifyTokenFromRequest(request: NextRequest): JwtPayload | null {
    const header = request.headers.get('authorization');
    if (!header || !header.startsWith('Bearer ')) return null;

    const token = header.split(' ')[1];
    const jwtSecret = getJwtSecret();
    if (!jwtSecret) return null;

    try {
        return jwt.verify(token, jwtSecret) as JwtPayload;
    } catch {
        return null;
    }
}

export function signAuthToken(
    payload: { id: number; email: string; role: string },
    jwtSecret: string
) {
    return jwt.sign(
        {
            ...payload,
            tokenType: 'access',
            sessionVersion: 'v2',
        },
        jwtSecret,
        { expiresIn: ACCESS_TOKEN_TTL_SECONDS }
    );
}

/**
 * Synchronous password strength check (backward-compatible signature).
 * Uses the new password policy engine for offline checks.
 */
export function validatePasswordStrength(password: string): string | null {
    const result = validatePasswordPolicy(password);
    if (!result.valid) {
        return result.errors[0].message;
    }
    return null;
}

/**
 * Full async password validation including online breach check
 * and password history verification.
 */
async function enforceFullPasswordPolicy(
    password: string,
    userId?: number
): Promise<string | null> {
    // Offline checks first (fast)
    const policyError = await enforcePasswordPolicy(password);
    if (policyError) {
        return policyError;
    }

    // Password history check (if user exists)
    if (userId) {
        const previousHashes = await getPasswordHistoryForUser(userId, PASSWORD_HISTORY_DEPTH);
        for (const oldHash of previousHashes) {
            const { valid } = await verifyAdminPassword(password, oldHash);
            if (valid) {
                return 'Password was used recently and cannot be reused';
            }
        }
    }

    return null;
}

function getBackupCodesFromEncrypted(value: string | null): string[] {
    if (!value) {
        return [];
    }

    try {
        const decoded = decryptSensitiveValue(value);
        const parsed = JSON.parse(decoded) as string[];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

async function validateSecondFactorForUser(input: {
    userId: number;
    secretEncrypted: string;
    backupCodesEncrypted: string | null;
    totpCode?: string;
    backupCode?: string;
    context?: LoginContext;
    userRole?: 'superadmin' | 'admin' | 'staff';
}): Promise<{ usedBackupCode: boolean }> {
    if (input.totpCode) {
        const limiter = checkProgressiveRateLimit({
            key: `mfa-totp:${input.userId}:${input.context?.clientIp ?? 'unknown'}`,
            limit: 5,
            windowMs: 60_000,
            maxBackoffMs: 15 * 60 * 1000,
        });

        if (!limiter.allowed) {
            throw new AuthDomainError(
                'Too many TOTP validation attempts. Please retry later.',
                429,
                'MFA_TOTP_RATE_LIMIT'
            );
        }
    }

    let secret: string;
    try {
        secret = decryptSensitiveValue(input.secretEncrypted);
    } catch {
        throw new AuthDomainError(
            'Stored two-factor configuration is no longer valid. Reset 2FA for this account and sign in again.',
            409,
            'MFA_CONFIGURATION_INVALID'
        );
    }

    if (input.totpCode && verifyTotpCode(secret, input.totpCode)) {
        return { usedBackupCode: false };
    }

    if (input.backupCode) {
        const suppliedCode = sanitizeRecoveryCode(input.backupCode);
        const backupCodes = getBackupCodesFromEncrypted(input.backupCodesEncrypted);
        const index = backupCodes.findIndex((code) => sanitizeRecoveryCode(code) === suppliedCode);
        if (index >= 0) {
            backupCodes.splice(index, 1);
            await updateBackupCodesForUser(
                input.userId,
                encryptSensitiveValue(JSON.stringify(backupCodes))
            );
            return { usedBackupCode: true };
        }
    }

    throw new AuthDomainError('Invalid two-factor authentication code', 401, 'MFA_INVALID');
}

async function hasHardwareKeyMfa(userId: number): Promise<boolean> {
    const credentials = await listActiveWebauthnCredentialsByUser(userId);
    return credentials.length > 0;
}

async function ensurePrivilegedOperationAuthorized(input: {
    userId: number;
    privilegedMfaToken?: string;
    operation: string;
    jwtSecret: string;
}): Promise<void> {
    const hasHardwareKey = await hasHardwareKeyMfa(input.userId);
    if (!hasHardwareKey) {
        return;
    }

    if (!input.privilegedMfaToken) {
        throw new AuthDomainError(
            'Hardware key verification is required for this operation',
            401,
            'STEP_UP_REQUIRED'
        );
    }

    verifyStepUpToken({
        token: input.privilegedMfaToken,
        expectedOperation: input.operation,
        adminUserId: input.userId,
        jwtSecret: input.jwtSecret,
    });
}

function getNormalizedIp(ipAddress: string): string {
    if (!ipAddress || ipAddress === 'unknown') {
        return 'unknown';
    }

    if (ipAddress.includes(':')) {
        return ipAddress;
    }

    const octets = ipAddress.split('.');
    if (octets.length !== 4) {
        return ipAddress;
    }

    return `${octets[0]}.${octets[1]}.${octets[2]}.0/24`;
}

async function issueAuthArtifacts(input: {
    userId: number;
    email: string;
    role: string;
    jwtSecret: string;
    context: LoginContext;
    knownFingerprint: boolean;
    previousIp: string | null;
}): Promise<{ accessToken: string; refreshToken: string; suspiciousLogin: boolean }> {
    const accessToken = signAuthToken(
        { id: input.userId, email: input.email, role: input.role },
        input.jwtSecret
    );
    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const deviceFingerprint = deriveDeviceFingerprint({
        clientIp: input.context.clientIp,
        userAgent: input.context.userAgent,
        acceptLanguage: input.context.acceptLanguage,
        clientFingerprint: input.context.clientFingerprint,
    });

    try {
        await createAuthSession({
            userId: input.userId,
            refreshTokenHash,
            sessionExpiresAt: getRefreshSessionExpiry(),
            ipAddress: input.context.clientIp,
            userAgent: input.context.userAgent,
            deviceFingerprint,
        });
    } catch (error) {
        if (!isRecoverableAuthStorageError(error)) {
            throw error;
        }
    }

    try {
        await updateAdminLoginContext({
            userId: input.userId,
            ipAddress: input.context.clientIp,
            deviceFingerprint,
        });
    } catch {
        // best-effort in legacy schemas
    }

    const suspiciousLogin =
        !input.knownFingerprint ||
        (input.previousIp !== null &&
            getNormalizedIp(input.previousIp) !== getNormalizedIp(input.context.clientIp));

    return {
        accessToken,
        refreshToken,
        suspiciousLogin,
    };
}

export async function loginInService(input: LoginInput, jwtSecret: string, context: LoginContext) {
    try {
        await ensureSuperadminBootstrapInService();
    } catch {
        // bootstrap should not block established login flows
    }

    const user = await findAdminUserForLogin(input.email);
    if (!user) {
        await emitAuditEvent({
            adminUserId: null,
            eventType: 'auth.login.failed.user_not_found',
            status: 'failure',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            userAgent: context.userAgent,
            detail: {
                email: input.email,
            },
        });

        if (isSuperadminLoginAttempt(input.email)) {
            await recordSuperadminAuditEntry({
                userId: null,
                action: SUPERADMIN_AUDIT_ACTIONS.LOGIN_FAILURE,
                resourceType: 'auth_session',
                resourceId: normalizeEmail(input.email),
                status: 'failure',
                metadata: {
                    email: normalizeEmail(input.email),
                    failureReason: 'user_not_found',
                },
                ...buildSuperadminAuditContext({
                    requestId: context.requestId,
                    ipAddress: context.clientIp,
                    userAgent: context.userAgent,
                }),
            });
        }

        throw new AuthDomainError('Invalid credentials', 401);
    }

    const lockUntilDate = parseDateValue(user.locked_until);
    if (lockUntilDate && lockUntilDate.getTime() > Date.now()) {
        await emitAuditEvent({
            adminUserId: user.id,
            eventType: 'auth.login.blocked.locked',
            status: 'warning',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            userAgent: context.userAgent,
            detail: {
                lockedUntil: lockUntilDate.toISOString(),
            },
        });

        if (user.role === 'superadmin') {
            await recordSuperadminAuditEntry({
                userId: user.id,
                action: SUPERADMIN_AUDIT_ACTIONS.LOGIN_FAILURE,
                resourceType: 'auth_session',
                resourceId: user.id,
                status: 'warning',
                metadata: {
                    email: user.email,
                    failureReason: 'account_locked',
                    lockedUntil: lockUntilDate.toISOString(),
                },
                ...buildSuperadminAuditContext({
                    requestId: context.requestId,
                    ipAddress: context.clientIp,
                    userAgent: context.userAgent,
                }),
            });
        }

        throw new AuthDomainError('Account temporarily locked due to failed login attempts', 423);
    }

    const passwordCheck = await verifyAdminPassword(input.password, user.password_hash);
    if (!passwordCheck.valid) {
        const failedAttempts = (user.failed_login_attempts ?? 0) + 1;
        const lockUntil = getLockUntilForFailedAttempts(failedAttempts);
        try {
            await registerFailedLoginAttemptForUser(user.id, lockUntil);
        } catch {
            // best-effort in legacy schemas
        }

        await emitAuditEvent({
            adminUserId: user.id,
            eventType: 'auth.login.failed.invalid_password',
            status: 'failure',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            userAgent: context.userAgent,
            detail: {
                failedAttempts,
                lockUntil: lockUntil?.toISOString() ?? null,
            },
        });

        if (user.role === 'superadmin') {
            await recordSuperadminAuditEntry({
                userId: user.id,
                action: SUPERADMIN_AUDIT_ACTIONS.LOGIN_FAILURE,
                resourceType: 'auth_session',
                resourceId: user.id,
                status: 'failure',
                metadata: {
                    email: user.email,
                    failureReason: 'invalid_password',
                    failedAttempts,
                    lockUntil: lockUntil?.toISOString() ?? null,
                },
                ...buildSuperadminAuditContext({
                    requestId: context.requestId,
                    ipAddress: context.clientIp,
                    userAgent: context.userAgent,
                }),
            });
        }

        if (failedAttempts >= 8) {
            await triggerSecurityNotification({
                eventType: 'auth.bruteforce.threshold_reached',
                requestId: context.requestId,
                ipAddress: context.clientIp,
                adminUserId: user.id,
                detail: {
                    failedAttempts,
                    email: user.email,
                },
            });
        }

        throw new AuthDomainError('Invalid credentials', 401);
    }

    if (passwordCheck.requiresRehash) {
        try {
            const migratedHash = await hashAdminPassword(input.password);
            await updateAdminUserPassword(user.id, migratedHash);
        } catch {
            // best-effort migration — rehash failure must not block login
        }
    }

    if (!isEmailVerifiedUser(user)) {
        await emitAuditEvent({
            adminUserId: user.id,
            eventType: 'auth.login.blocked.email_unverified',
            status: 'warning',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            userAgent: context.userAgent,
            detail: {
                email: user.email,
            },
        });
        throw new AuthDomainError(
            'Email address is not verified. Please verify your account before logging in.',
            403,
            'EMAIL_NOT_VERIFIED'
        );
    }

    if (user.totp_enabled && user.totp_secret_encrypted) {
        if (!input.totpCode && !input.backupCode) {
            throw new AuthDomainError(
                'Two-factor authentication code required',
                401,
                'MFA_REQUIRED'
            );
        }

        const mfaResult = await validateSecondFactorForUser({
            userId: user.id,
            secretEncrypted: user.totp_secret_encrypted,
            backupCodesEncrypted: user.backup_codes_encrypted,
            totpCode: input.totpCode,
            backupCode: input.backupCode,
            context,
            userRole: user.role as 'superadmin' | 'admin' | 'staff',
        });

        await emitAuditEvent({
            adminUserId: user.id,
            eventType: mfaResult.usedBackupCode
                ? 'auth.mfa.backup_code.used'
                : 'auth.mfa.totp.validated',
            status: 'success',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            userAgent: context.userAgent,
            detail: {},
        });
    }

    const deviceFingerprint = deriveDeviceFingerprint({
        clientIp: context.clientIp,
        userAgent: context.userAgent,
        acceptLanguage: context.acceptLanguage,
        clientFingerprint: context.clientFingerprint,
    });
    let knownFingerprint = false;
    try {
        knownFingerprint = await hasKnownDeviceFingerprint(user.id, deviceFingerprint);
    } catch (error) {
        if (!isRecoverableAuthStorageError(error)) {
            throw error;
        }
    }

    const tokens = await issueAuthArtifacts({
        userId: user.id,
        email: user.email,
        role: user.role,
        jwtSecret,
        context,
        knownFingerprint,
        previousIp: user.last_login_ip,
    });

    try {
        await clearFailedLoginAttemptsForUser(user.id);
    } catch {
        // best-effort in legacy schemas
    }

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.login.success',
        status: tokens.suspiciousLogin ? 'warning' : 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            suspiciousLogin: tokens.suspiciousLogin,
            knownDeviceFingerprint: knownFingerprint,
            ...buildContextDetail(context),
        },
    });

    await emitSuperadminActivityIfApplicable({
        adminUserId: user.id,
        action: 'LOGIN_SUCCESS',
        resourceType: 'auth_session',
        resourceId: user.id,
        status: tokens.suspiciousLogin ? 'warning' : 'success',
        metadata: {
            email: user.email,
            suspiciousLogin: tokens.suspiciousLogin,
            knownDeviceFingerprint: knownFingerprint,
            ...buildContextDetail(context),
        },
        context,
    });

    if (tokens.suspiciousLogin) {
        await triggerSecurityNotification({
            eventType: 'auth.login.suspicious',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            adminUserId: user.id,
            detail: {
                email: user.email,
            },
        });
    }

    return {
        token: tokens.accessToken,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        accessTokenExpiresIn: ACCESS_TOKEN_TTL_SECONDS,
        suspiciousLogin: tokens.suspiciousLogin,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            isEmailVerified: isEmailVerifiedUser(user),
            emailVerifiedAt: user.email_verified_at,
        },
    };
}

export async function registerInService(
    input: RegisterInput,
    jwtSecret: string,
    authToken?: string,
    context?: LoginContext,
    privilegedMfaToken?: string
) {
    await ensureSuperadminBootstrapInService();

    const emailValidation = await validateAdminEmailAddress(input.email);
    if (!emailValidation.valid) {
        if (emailValidation.reason === 'disposable_domain') {
            throw new AuthDomainError('Disposable email addresses are not allowed', 400);
        }
        if (emailValidation.reason === 'missing_mx') {
            throw new AuthDomainError('Email domain does not accept mail', 400);
        }
        throw new AuthDomainError('Email format is invalid', 400);
    }

    const passwordError = await enforceFullPasswordPolicy(input.password);
    if (passwordError) {
        throw new AuthDomainError(passwordError, 400);
    }

    const safeRole = input.role ?? 'staff';
    const adminCount = await countAdminUsers();

    if (adminCount > 0) {
        if (!authToken) {
            throw new AuthDomainError('Registration requires admin authentication', 403);
        }
        const decoded = verifyAuthToken(authToken, jwtSecret);
        if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
            throw new AuthDomainError('Only admins can register new users', 403);
        }

        if (safeRole === 'superadmin' && decoded.role !== 'superadmin') {
            throw new AuthDomainError(
                'Only superadmins can create superadmin accounts',
                403,
                'SUPERADMIN_REQUIRED'
            );
        }

        await ensurePrivilegedOperationAuthorized({
            userId: decoded.id,
            privilegedMfaToken,
            operation: 'admin.user.register',
            jwtSecret,
        });
    }

    const existingUser = await findAdminUserByEmail(emailValidation.normalizedEmail);
    if (existingUser) {
        throw new AuthDomainError('Email already registered', 400);
    }

    const passwordHash = await hashAdminPassword(input.password);
    const newUser = await insertAdminUser({
        email: emailValidation.normalizedEmail,
        passwordHash,
        name: input.name,
        role: safeRole,
        isEmailVerified: false,
        emailVerifiedAt: null,
    });

    const registrationContext: LoginContext =
        context ??
        ({
            clientIp: 'unknown',
            userAgent: 'unknown',
            acceptLanguage: 'unknown',
            requestId: 'unknown',
        } as LoginContext);

    await issueAndSendEmailVerification({
        adminUserId: newUser.id,
        email: newUser.email,
        name: newUser.name,
    });

    await emitAuditEvent({
        adminUserId: newUser.id,
        eventType: 'auth.register.success',
        status: 'success',
        requestId: registrationContext.requestId,
        ipAddress: registrationContext.clientIp,
        userAgent: registrationContext.userAgent,
        detail: {
            role: newUser.role,
        },
    });

    return {
        user: newUser,
        verificationRequired: true,
        verificationEmailSent: true,
    };
}

export async function getCurrentUserInService(token: string, jwtSecret: string) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const rolePermissions = getPermissionsForRole(user.role);
    const dbPermissions = Array.isArray(user.permissions) ? user.permissions : [];
    const permissions = [...new Set([...rolePermissions, ...dbPermissions])].sort();

    return {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions,
        lastLogin: user.last_login,
        isEmailVerified: isEmailVerifiedUser(user),
        emailVerifiedAt: user.email_verified_at,
    };
}

export async function resendAdminEmailVerificationInService(
    input: ResendVerificationInput,
    context: LoginContext
) {
    await ensureSuperadminBootstrapInService();

    const emailValidation = await validateAdminEmailAddress(input.email);
    if (!emailValidation.valid) {
        throw new AuthDomainError('Invalid email format', 400);
    }

    const user = await findAdminUserVerificationStateByEmail(emailValidation.normalizedEmail);
    if (!user || user.is_active !== 1) {
        return {
            sent: true,
            message: 'If the account exists, a verification email has been sent.',
        };
    }

    if (isEmailVerifiedUser(user)) {
        return {
            sent: false,
            alreadyVerified: true,
            message: 'Email is already verified.',
        };
    }

    await issueAndSendEmailVerification({
        adminUserId: user.id,
        email: user.email,
        name: user.name,
    });

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.email_verification.resent',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            email: user.email,
        },
    });

    return {
        sent: true,
        message: 'Verification email sent.',
    };
}

export async function verifyAdminEmailInService(input: VerifyEmailInput, context: LoginContext) {
    await ensureSuperadminBootstrapInService();

    const tokenHash = hashVerificationToken(input.token);
    const tokenRecord = await consumeAdminEmailVerificationToken(tokenHash);

    if (!tokenRecord) {
        await emitAuditEvent({
            adminUserId: null,
            eventType: 'auth.email_verification.failed.invalid_token',
            status: 'failure',
            requestId: context.requestId,
            ipAddress: context.clientIp,
            userAgent: context.userAgent,
            detail: {},
        });

        throw new AuthDomainError('Invalid or expired verification token', 400);
    }

    await markAdminEmailVerified(tokenRecord.admin_user_id);

    const verifiedUser = await findAdminUserById(tokenRecord.admin_user_id);

    await emitAuditEvent({
        adminUserId: tokenRecord.admin_user_id,
        eventType: 'auth.email_verification.completed',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {},
    });

    return {
        verified: true,
        user: verifiedUser
            ? {
                  id: verifiedUser.id,
                  email: verifiedUser.email,
                  role: verifiedUser.role,
                  isEmailVerified: true,
                  emailVerifiedAt: verifiedUser.email_verified_at,
              }
            : null,
    };
}

export async function listAdminUsersInService(token: string, jwtSecret: string) {
    const decoded = verifyAuthToken(token, jwtSecret);

    if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
        throw new AuthDomainError('Only admins can view user accounts', 403);
    }

    const users = await listAdminUsers();

    return users.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        isActive: user.is_active === 1,
        twoFactorEnabled: user.totp_enabled === 1,
        isEmailVerified: isEmailVerifiedUser(user),
        emailVerifiedAt: user.email_verified_at,
        lastLogin: user.last_login,
        createdAt: user.created_at,
    }));
}

export async function deleteAdminUserInService(
    token: string,
    userIdToDelete: number,
    jwtSecret: string
) {
    const decoded = verifyAuthToken(token, jwtSecret);

    if (decoded.role !== 'admin' && decoded.role !== 'superadmin') {
        throw new AuthDomainError('Only admins can delete user accounts', 403);
    }

    if (decoded.id === userIdToDelete) {
        throw new AuthDomainError('Cannot delete your own account', 400);
    }

    const targetUser = await findAdminUserById(userIdToDelete);
    if (!targetUser) {
        throw new AuthDomainError('User not found', 404);
    }

    if (targetUser.role === 'superadmin' && decoded.role !== 'superadmin') {
        throw new AuthDomainError('Only superadmins can delete superadmin accounts', 403);
    }

    if (targetUser.role === 'superadmin') {
        const superadminCount = await countSuperadminUsers();
        if (superadminCount <= 1) {
            throw new AuthDomainError(
                'Cannot delete the last superadmin account',
                400,
                'LAST_SUPERADMIN_PROTECTION'
            );
        }
    }

    if (decoded.role === 'admin' && targetUser.role === 'admin') {
        throw new AuthDomainError(
            'Only superadmins can delete other admin accounts',
            403,
            'SUPERADMIN_REQUIRED'
        );
    }

    const beforeState = {
        id: targetUser.id,
        email: targetUser.email,
        role: targetUser.role,
        isActive: targetUser.is_active === 1,
        lastLogin: targetUser.last_login,
    };

    await revokeAllSessionsForUser(userIdToDelete);
    await deleteAdminUser(userIdToDelete);

    await recordSuperadminAuditEntry({
        userId: decoded.id,
        action: SUPERADMIN_AUDIT_ACTIONS.DELETE_USER,
        resourceType: 'admin_user',
        resourceId: targetUser.id,
        beforeState,
        afterState: null,
        metadata: {
            targetEmail: targetUser.email,
            targetRole: targetUser.role,
        },
    });
}

function canManageTargetUserSessions(input: {
    actorRole: string;
    actorId: number;
    targetRole: string;
    targetId: number;
}): boolean {
    if (input.actorRole === 'superadmin') {
        return true;
    }

    if (input.actorRole !== 'admin') {
        return false;
    }

    if (input.actorId === input.targetId) {
        return false;
    }

    return input.targetRole === 'staff';
}

async function getSessionOverviewWithAudit(userId: number, auditLimit = 8) {
    const safeAuditLimit = Math.max(1, Math.min(50, auditLimit));
    const [overview, recentTerminationEvents] = await Promise.all([
        getAuthSessionOverviewForUser(userId),
        getAuthSessionTerminationAuditForUser(userId, safeAuditLimit),
    ]);

    return {
        ...overview,
        recentTerminationEvents,
    };
}

export async function getAdminUserSessionOverviewInService(
    token: string,
    targetUserId: number,
    jwtSecret: string,
    auditLimit?: number
) {
    const decoded = verifyAuthToken(token, jwtSecret);

    const targetUser = await findAdminUserById(targetUserId);
    if (!targetUser) {
        throw new AuthDomainError('User not found', 404);
    }

    if (
        !canManageTargetUserSessions({
            actorRole: decoded.role,
            actorId: decoded.id,
            targetRole: targetUser.role,
            targetId: targetUser.id,
        })
    ) {
        throw new AuthDomainError(
            'Only super admins or authorized administrators can inspect this user sessions',
            403
        );
    }

    return getSessionOverviewWithAudit(targetUser.id, auditLimit ?? 8);
}

export async function terminateAdminUserSessionsInService(input: {
    token: string;
    targetUserId: number;
    jwtSecret: string;
    privilegedMfaToken?: string;
    context: LoginContext;
}) {
    const decoded = verifyAuthToken(input.token, input.jwtSecret);
    const targetUser = await findAdminUserById(input.targetUserId);

    if (!targetUser) {
        throw new AuthDomainError('User not found', 404);
    }

    if (
        !canManageTargetUserSessions({
            actorRole: decoded.role,
            actorId: decoded.id,
            targetRole: targetUser.role,
            targetId: targetUser.id,
        })
    ) {
        throw new AuthDomainError(
            'Only super admins or authorized administrators can terminate this user sessions',
            403
        );
    }

    await ensurePrivilegedOperationAuthorized({
        userId: decoded.id,
        privilegedMfaToken: input.privilegedMfaToken,
        operation: 'admin.user.sessions.terminate',
        jwtSecret: input.jwtSecret,
    });

    const overviewBefore = await getAuthSessionOverviewForUser(targetUser.id);
    const terminatedSessions = await revokeActiveSessionsForUser(targetUser.id);
    const overviewAfter = await getSessionOverviewWithAudit(targetUser.id);

    await emitAuditEvent({
        adminUserId: decoded.id,
        eventType:
            terminatedSessions > 0
                ? 'auth.session.remote_termination'
                : 'auth.session.remote_termination.noop',
        status: terminatedSessions > 0 ? 'success' : 'warning',
        requestId: input.context.requestId,
        ipAddress: input.context.clientIp,
        userAgent: input.context.userAgent,
        detail: {
            targetUserId: targetUser.id,
            targetEmail: targetUser.email,
            targetRole: targetUser.role,
            activeSessionsBefore: overviewBefore.activeSessions,
            revokedSessionsBefore: overviewBefore.revokedSessions,
            expiredSessionsBefore: overviewBefore.expiredSessions,
            totalSessionsBefore: overviewBefore.totalSessions,
            terminatedSessions,
            activeSessionsAfter: overviewAfter.activeSessions,
            revokedSessionsAfter: overviewAfter.revokedSessions,
            expiredSessionsAfter: overviewAfter.expiredSessions,
            totalSessionsAfter: overviewAfter.totalSessions,
            terminatedAt: new Date().toISOString(),
        },
    });

    return {
        targetUserId: targetUser.id,
        terminatedSessions,
        alreadyTerminated: terminatedSessions === 0,
        overview: overviewAfter,
    };
}

export async function changePasswordInService(
    token: string,
    input: ChangePasswordInput,
    jwtSecret: string
) {
    const decoded = verifyAuthToken(token, jwtSecret);

    if (!input.currentPassword || !input.newPassword) {
        throw new AuthDomainError('Current and new password are required', 400);
    }

    const passwordError = await enforceFullPasswordPolicy(input.newPassword, decoded.id);
    if (passwordError) {
        throw new AuthDomainError(passwordError, 400);
    }

    const user = await findAdminUserPasswordById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const passwordCheck = await verifyAdminPassword(input.currentPassword, user.password_hash);
    if (!passwordCheck.valid) {
        throw new AuthDomainError('Current password is incorrect', 401);
    }

    const newHash = await hashAdminPassword(input.newPassword);
    await recordPasswordInHistory(user.id, user.password_hash, PASSWORD_HISTORY_DEPTH);
    await updateAdminUserPassword(user.id, newHash);
    await revokeAllSessionsForUser(user.id);

    return { message: 'Password updated successfully' };
}

export async function refreshSessionInService(
    refreshToken: string,
    jwtSecret: string,
    context: LoginContext
) {
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const session = await getAuthSessionByRefreshHash(refreshTokenHash);

    if (!session) {
        throw new AuthDomainError('Invalid refresh token', 401);
    }

    if (session.revoked_at) {
        throw new AuthDomainError('Refresh token revoked', 401);
    }

    const expiresAt = parseDateValue(session.expires_at);
    if (!expiresAt || expiresAt.getTime() <= Date.now()) {
        await revokeAuthSessionByRefreshHash(refreshTokenHash);
        throw new AuthDomainError('Refresh token expired', 401);
    }

    const user = await findAdminUserById(session.admin_user_id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const newRefreshToken = generateRefreshToken();
    const newRefreshTokenHash = hashRefreshToken(newRefreshToken);

    const nextFingerprint = deriveDeviceFingerprint({
        clientIp: context.clientIp,
        userAgent: context.userAgent,
        acceptLanguage: context.acceptLanguage,
        clientFingerprint: context.clientFingerprint,
    });

    await rotateAuthSessionRefreshToken({
        sessionId: session.id,
        refreshTokenHash: newRefreshTokenHash,
        sessionExpiresAt: getRefreshSessionExpiry(),
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        deviceFingerprint: nextFingerprint,
    });

    const accessToken = signAuthToken(
        { id: user.id, email: user.email, role: user.role },
        jwtSecret
    );

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.session.refresh',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            sessionId: session.id,
        },
    });

    return {
        token: accessToken,
        accessToken,
        refreshToken: newRefreshToken,
        accessTokenExpiresIn: ACCESS_TOKEN_TTL_SECONDS,
        user,
    };
}

export async function logoutSessionInService(
    refreshToken: string,
    context?: Pick<LoginContext, 'requestId' | 'clientIp' | 'userAgent'>
): Promise<void> {
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const session = await getAuthSessionByRefreshHash(refreshTokenHash);

    await revokeAuthSessionByRefreshHash(refreshTokenHash);

    if (session?.admin_user_id) {
        const actor = await findAdminUserById(session.admin_user_id);
        if (actor?.role === 'superadmin') {
            await recordSuperadminAuditEntry({
                userId: actor.id,
                action: SUPERADMIN_AUDIT_ACTIONS.LOGOUT,
                resourceType: 'auth_session',
                resourceId: session.id,
                metadata: {
                    sessionId: session.id,
                    refreshTokenRevoked: true,
                },
                ...buildSuperadminAuditContext({
                    requestId: context?.requestId ?? 'unknown',
                    ipAddress: context?.clientIp ?? session.ip_address,
                    userAgent: context?.userAgent ?? session.user_agent,
                }),
            });
        }
    }
}

export async function initializeTwoFactorSetupInService(
    token: string,
    jwtSecret: string
): Promise<{ otpAuthUrl: string; qrCodeDataUrl: string; backupCodes: string[] }> {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const secret = generateTotpSecret();
    const backupCodes = generateBackupRecoveryCodes();

    await upsertAdminTwoFactorSecrets({
        userId: user.id,
        totpSecretEncrypted: encryptSensitiveValue(secret),
        backupCodesEncrypted: encryptSensitiveValue(JSON.stringify(backupCodes)),
        enableTotp: false,
    });

    const otpAuthUrl = buildOtpAuthUrl(user.email, secret);
    const qrCodeDataUrl = await generateOtpQrCodeDataUrl(otpAuthUrl);

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.setup.initialized',
        status: 'success',
        requestId: 'unknown',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        detail: {},
    });

    return {
        otpAuthUrl,
        qrCodeDataUrl,
        backupCodes,
    };
}

export async function verifyTwoFactorSetupInService(
    token: string,
    code: string,
    jwtSecret: string
): Promise<{ enabled: true }> {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findActiveAdminUserByEmailWithPassword(decoded.email);
    if (!user || !user.totp_secret_encrypted) {
        throw new AuthDomainError('Two-factor setup not initialized', 400);
    }

    const secret = decryptSensitiveValue(user.totp_secret_encrypted);
    if (!verifyTotpCode(secret, code)) {
        throw new AuthDomainError('Invalid two-factor authentication code', 400);
    }

    await upsertAdminTwoFactorSecrets({
        userId: user.id,
        totpSecretEncrypted: user.totp_secret_encrypted,
        backupCodesEncrypted: user.backup_codes_encrypted ?? encryptSensitiveValue('[]'),
        enableTotp: true,
    });

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.enabled',
        status: 'success',
        requestId: 'unknown',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        detail: {},
    });

    return { enabled: true };
}

export async function regenerateTwoFactorRecoveryCodesInService(
    token: string,
    input: { code?: string; backupCode?: string; privilegedMfaToken?: string },
    jwtSecret: string
): Promise<{ backupCodes: string[] }> {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findActiveAdminUserByEmailWithPassword(decoded.email);
    if (!user || !user.totp_secret_encrypted || !user.totp_enabled) {
        throw new AuthDomainError('Two-factor authentication is not enabled', 400);
    }

    await ensurePrivilegedOperationAuthorized({
        userId: user.id,
        privilegedMfaToken: input.privilegedMfaToken,
        operation: 'admin.mfa.recovery_codes.regenerate',
        jwtSecret,
    });

    await validateSecondFactorForUser({
        userId: user.id,
        secretEncrypted: user.totp_secret_encrypted,
        backupCodesEncrypted: user.backup_codes_encrypted,
        totpCode: input.code,
        backupCode: input.backupCode,
        userRole: user.role as 'superadmin' | 'admin' | 'staff',
    });

    const backupCodes = generateBackupRecoveryCodes();
    await updateBackupCodesForUser(user.id, encryptSensitiveValue(JSON.stringify(backupCodes)));

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.recovery_codes.regenerated',
        status: 'success',
        requestId: 'unknown',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        detail: {},
    });

    return { backupCodes };
}

export async function disableTwoFactorInService(
    token: string,
    input: { code?: string; backupCode?: string; privilegedMfaToken?: string },
    jwtSecret: string
): Promise<{ disabled: true }> {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findActiveAdminUserByEmailWithPassword(decoded.email);
    if (!user || !user.totp_secret_encrypted || !user.totp_enabled) {
        throw new AuthDomainError('Two-factor authentication is not enabled', 400);
    }

    await ensurePrivilegedOperationAuthorized({
        userId: user.id,
        privilegedMfaToken: input.privilegedMfaToken,
        operation: 'admin.mfa.disable',
        jwtSecret,
    });

    await validateSecondFactorForUser({
        userId: user.id,
        secretEncrypted: user.totp_secret_encrypted,
        backupCodesEncrypted: user.backup_codes_encrypted,
        totpCode: input.code,
        backupCode: input.backupCode,
        userRole: user.role as 'superadmin' | 'admin' | 'staff',
    });

    await disableTwoFactorForUser(user.id);

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.disabled',
        status: 'warning',
        requestId: 'unknown',
        ipAddress: 'unknown',
        userAgent: 'unknown',
        detail: {},
    });

    return { disabled: true };
}

export async function beginWebauthnRegistrationInService(
    token: string,
    input: { nickname?: string },
    jwtSecret: string,
    context: LoginContext
) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    await pruneExpiredWebauthnChallenges();
    const existingCredentials = await listActiveWebauthnCredentialsByUser(user.id);
    const rpID = getWebauthnRpId();
    const options = await generateRegistrationOptions({
        rpID,
        rpName: getWebauthnRpName(),
        userID: new Uint8Array(Buffer.from(`admin:${user.id}`, 'utf8')),
        userName: user.email,
        userDisplayName: user.name,
        timeout: WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
        attestationType: 'direct',
        supportedAlgorithmIDs: [-7, -257],
        authenticatorSelection: {
            authenticatorAttachment: 'cross-platform',
            residentKey: 'preferred',
            userVerification: 'required',
        },
        excludeCredentials: existingCredentials.map((credential) => ({
            id: credential.credential_id,
            transports: credential.transports
                ? (credential.transports
                      .split(',')
                      .map((entry) => entry.trim())
                      .filter(Boolean) as Array<
                      'ble' | 'cable' | 'hybrid' | 'internal' | 'nfc' | 'smart-card' | 'usb'
                  >)
                : undefined,
        })),
    });

    const challengeId = await createWebauthnChallenge({
        adminUserId: user.id,
        challengeType: 'registration',
        operation: input.nickname?.trim() || null,
        challenge: options.challenge,
        expiresAt: new Date(Date.now() + WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000),
    });

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.webauthn.registration.challenge.created',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            credentialsOnFile: existingCredentials.length,
            ...buildContextDetail(context),
        },
    });

    return { challengeId, options };
}

export async function finishWebauthnRegistrationInService(
    token: string,
    input: { challengeId: number; credential: unknown },
    jwtSecret: string,
    context: LoginContext
) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const challengeRecord = await consumeWebauthnChallenge({
        challengeId: input.challengeId,
        adminUserId: user.id,
        challengeType: 'registration',
    });

    if (!challengeRecord) {
        throw new AuthDomainError('Registration challenge not found or already used', 400);
    }

    const expiresAt = parseDateValue(challengeRecord.expires_at);
    if (!expiresAt || expiresAt.getTime() <= Date.now()) {
        throw new AuthDomainError('Registration challenge expired', 400);
    }

    const verification = await verifyRegistrationResponse({
        response: input.credential as Parameters<typeof verifyRegistrationResponse>[0]['response'],
        expectedChallenge: challengeRecord.challenge,
        expectedOrigin: getWebauthnOrigins(),
        expectedRPID: getWebauthnRpId(),
        requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
        throw new AuthDomainError('Hardware key attestation verification failed', 400);
    }

    const registrationInfo = verification.registrationInfo;
    if (registrationInfo.fmt === 'none') {
        throw new AuthDomainError(
            'Attestation is mandatory for hardware key registration',
            400,
            'WEBAUTHN_ATTESTATION_REQUIRED'
        );
    }

    if (registrationInfo.credentialDeviceType !== 'singleDevice') {
        throw new AuthDomainError(
            'Device-bound credentials are required for administrative hardware keys',
            400,
            'WEBAUTHN_DEVICE_BOUND_REQUIRED'
        );
    }

    const transports =
        input.credential && typeof input.credential === 'object' && 'response' in input.credential
            ? ((input.credential as { response?: { transports?: string[] } }).response
                  ?.transports ?? [])
            : [];

    const credentialId = registrationInfo.credential.id;
    await insertWebauthnCredential({
        adminUserId: user.id,
        credentialId,
        credentialPublicKeyEncrypted: encryptSensitiveValue(
            toBase64Url(registrationInfo.credential.publicKey)
        ),
        counter: registrationInfo.credential.counter,
        transports: transports.length > 0 ? transports.join(',') : null,
        aaguid: registrationInfo.aaguid || null,
        attestationFormat: registrationInfo.fmt,
        deviceType: registrationInfo.credentialDeviceType,
        backedUp: registrationInfo.credentialBackedUp,
        nickname: challengeRecord.operation,
    });

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.webauthn.registration.completed',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            credentialId,
            aaguid: registrationInfo.aaguid,
            attestationFormat: registrationInfo.fmt,
            deviceType: registrationInfo.credentialDeviceType,
            transports,
            ...buildContextDetail(context),
        },
    });

    return {
        credentialId,
        aaguid: registrationInfo.aaguid,
        attestationFormat: registrationInfo.fmt,
        deviceType: registrationInfo.credentialDeviceType,
        transports,
    };
}

export async function beginWebauthnAuthenticationInService(
    token: string,
    input: { operation: string },
    jwtSecret: string,
    context: LoginContext
) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    await pruneExpiredWebauthnChallenges();
    const credentials = await listActiveWebauthnCredentialsByUser(user.id);
    if (credentials.length === 0) {
        throw new AuthDomainError('No registered hardware keys found', 400);
    }

    const options = await generateAuthenticationOptions({
        rpID: getWebauthnRpId(),
        timeout: WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000,
        userVerification: 'required',
        allowCredentials: credentials.map((credential) => ({
            id: credential.credential_id,
            transports: credential.transports
                ? (credential.transports
                      .split(',')
                      .map((entry) => entry.trim())
                      .filter(Boolean) as Array<
                      'ble' | 'cable' | 'hybrid' | 'internal' | 'nfc' | 'smart-card' | 'usb'
                  >)
                : undefined,
        })),
    });

    const challengeId = await createWebauthnChallenge({
        adminUserId: user.id,
        challengeType: 'authentication',
        operation: input.operation,
        challenge: options.challenge,
        expiresAt: new Date(Date.now() + WEBAUTHN_CHALLENGE_TTL_SECONDS * 1000),
    });

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.webauthn.authentication.challenge.created',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            operation: input.operation,
            ...buildContextDetail(context),
        },
    });

    return { challengeId, options };
}

export async function finishWebauthnAuthenticationInService(
    token: string,
    input: { challengeId: number; credential: unknown },
    jwtSecret: string,
    context: LoginContext
) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findAdminUserById(decoded.id);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    const challengeRecord = await consumeWebauthnChallenge({
        challengeId: input.challengeId,
        adminUserId: user.id,
        challengeType: 'authentication',
    });

    if (!challengeRecord) {
        throw new AuthDomainError('Authentication challenge not found or already used', 400);
    }

    const expiresAt = parseDateValue(challengeRecord.expires_at);
    if (!expiresAt || expiresAt.getTime() <= Date.now()) {
        throw new AuthDomainError('Authentication challenge expired', 400);
    }

    const credentialId =
        input.credential && typeof input.credential === 'object' && 'id' in input.credential
            ? String((input.credential as { id: unknown }).id)
            : null;

    if (!credentialId) {
        throw new AuthDomainError('Invalid WebAuthn credential payload', 400);
    }

    const storedCredential = await getActiveWebauthnCredentialByCredentialId(credentialId);
    if (!storedCredential || storedCredential.admin_user_id !== user.id) {
        throw new AuthDomainError('Hardware key is not registered for this account', 401);
    }

    const verification = await verifyAuthenticationResponse({
        response: input.credential as Parameters<
            typeof verifyAuthenticationResponse
        >[0]['response'],
        expectedChallenge: challengeRecord.challenge,
        expectedOrigin: getWebauthnOrigins(),
        expectedRPID: getWebauthnRpId(),
        requireUserVerification: true,
        credential: {
            id: storedCredential.credential_id,
            publicKey: fromBase64Url(
                decryptSensitiveValue(storedCredential.credential_public_key_encrypted)
            ),
            counter: storedCredential.counter,
            transports: storedCredential.transports
                ? (storedCredential.transports
                      .split(',')
                      .map((entry) => entry.trim())
                      .filter(Boolean) as Array<
                      'ble' | 'cable' | 'hybrid' | 'internal' | 'nfc' | 'smart-card' | 'usb'
                  >)
                : undefined,
        },
    });

    if (!verification.verified) {
        throw new AuthDomainError('Hardware key verification failed', 401);
    }

    await updateWebauthnCredentialCounter({
        credentialId: storedCredential.credential_id,
        counter: verification.authenticationInfo.newCounter,
    });

    const privilegedMfaToken = createStepUpToken({
        adminUserId: user.id,
        operation: challengeRecord.operation ?? 'admin.unknown',
        jwtSecret,
    });

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.webauthn.authentication.completed',
        status: 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            operation: challengeRecord.operation,
            credentialId: storedCredential.credential_id,
            ...buildContextDetail(context),
        },
    });

    return {
        privilegedMfaToken,
        expiresIn: STEP_UP_TOKEN_TTL_SECONDS,
        operation: challengeRecord.operation,
    };
}

export async function listWebauthnCredentialsInService(token: string, jwtSecret: string) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const credentials = await listActiveWebauthnCredentialsByUser(decoded.id);

    return credentials.map((credential) => ({
        id: credential.id,
        credentialId: credential.credential_id,
        nickname: credential.nickname,
        aaguid: credential.aaguid,
        attestationFormat: credential.attestation_format,
        deviceType: credential.device_type,
        backedUp: credential.backed_up === 1,
        transports: credential.transports
            ? credential.transports
                  .split(',')
                  .map((entry) => entry.trim())
                  .filter(Boolean)
            : [],
        createdAt: credential.created_at,
        lastUsedAt: credential.last_used_at,
    }));
}

export async function revokeWebauthnCredentialInService(
    token: string,
    input: {
        credentialId: number;
        privilegedMfaToken: string;
        replacementCode?: string;
        replacementBackupCode?: string;
    },
    jwtSecret: string,
    context: LoginContext
) {
    const decoded = verifyAuthToken(token, jwtSecret);
    const user = await findActiveAdminUserByEmailWithPassword(decoded.email);
    if (!user) {
        throw new AuthDomainError('User not found', 404);
    }

    verifyStepUpToken({
        token: input.privilegedMfaToken,
        expectedOperation: 'admin.webauthn.credential.revoke',
        adminUserId: user.id,
        jwtSecret,
    });

    const credentials = await listActiveWebauthnCredentialsByUser(user.id);
    const targetCredential = credentials.find((credential) => credential.id === input.credentialId);
    if (!targetCredential) {
        throw new AuthDomainError('Hardware key not found', 404);
    }

    if (credentials.length <= 1) {
        if (!user.totp_enabled || !user.totp_secret_encrypted) {
            throw new AuthDomainError(
                'Cannot remove the last hardware key without active TOTP backup',
                400,
                'WEBAUTHN_LAST_KEY_PROTECTION'
            );
        }

        await validateSecondFactorForUser({
            userId: user.id,
            secretEncrypted: user.totp_secret_encrypted,
            backupCodesEncrypted: user.backup_codes_encrypted,
            totpCode: input.replacementCode,
            backupCode: input.replacementBackupCode,
            context,
            userRole: user.role as 'superadmin' | 'admin' | 'staff',
        });
    }

    const revoked = await revokeWebauthnCredentialById({
        credentialId: input.credentialId,
        adminUserId: user.id,
    });

    if (!revoked) {
        throw new AuthDomainError('Hardware key revocation failed', 400);
    }

    await emitAuditEvent({
        adminUserId: user.id,
        eventType: 'auth.mfa.webauthn.credential.revoked',
        status: credentials.length <= 1 ? 'warning' : 'success',
        requestId: context.requestId,
        ipAddress: context.clientIp,
        userAgent: context.userAgent,
        detail: {
            revokedCredentialId: targetCredential.credential_id,
            requiredBackupIdentityProof: credentials.length <= 1,
            ...buildContextDetail(context),
        },
    });

    return { revoked: true };
}

export async function getTwoFactorStatusInService(
    token: string,
    jwtSecret: string
): Promise<{
    enabled: boolean;
    setupPending: boolean;
    webauthnEnabled: boolean;
    hardwareKeys: number;
}> {
    const decoded = verifyAuthToken(token, jwtSecret);
    const securityState = await getAdminSecurityStateById(decoded.id);

    if (!securityState) {
        throw new AuthDomainError('User not found', 404);
    }

    const enabled = securityState.totp_enabled === 1;
    const setupPending = Boolean(securityState.totp_secret_encrypted) && !enabled;
    const hardwareCredentials = await listActiveWebauthnCredentialsByUser(decoded.id);

    return {
        enabled,
        setupPending,
        webauthnEnabled: hardwareCredentials.length > 0,
        hardwareKeys: hardwareCredentials.length,
    };
}

// ── Superadmin-only operations ─────────────────────────────────────────────

function requireSuperadmin(decoded: JwtPayload): void {
    if (decoded.role !== 'superadmin') {
        throw new AuthDomainError('Superadmin access required', 403, 'SUPERADMIN_REQUIRED');
    }
}

export async function updateAdminUserEmailInService(input: {
    token: string;
    targetUserId: number;
    payload: UpdateAdminEmailInput;
    jwtSecret: string;
    context: LoginContext;
}) {
    const decoded = verifyAuthToken(input.token, input.jwtSecret);
    requireSuperadmin(decoded);

    const targetUser = await findAdminUserById(input.targetUserId);
    if (!targetUser) {
        throw new AuthDomainError('User not found', 404);
    }

    const emailValidation = await validateAdminEmailAddress(input.payload.email);
    if (!emailValidation.valid) {
        if (emailValidation.reason === 'disposable_domain') {
            throw new AuthDomainError('Disposable email addresses are not allowed', 400);
        }
        if (emailValidation.reason === 'missing_mx') {
            throw new AuthDomainError('Email domain does not accept mail', 400);
        }
        throw new AuthDomainError('Email format is invalid', 400);
    }

    if (emailValidation.normalizedEmail === targetUser.email.toLowerCase()) {
        throw new AuthDomainError('New email is the same as the current email', 400);
    }

    const existingUser = await findAdminUserByEmail(emailValidation.normalizedEmail);
    if (existingUser && existingUser.id !== input.targetUserId) {
        throw new AuthDomainError('Email already in use by another account', 409);
    }

    const previousEmail = targetUser.email;
    await updateAdminUserEmail(input.targetUserId, emailValidation.normalizedEmail);

    await revokeAllSessionsForUser(input.targetUserId);

    await emitAuditEvent({
        adminUserId: decoded.id,
        eventType: 'superadmin.user.email_changed',
        status: 'success',
        requestId: input.context.requestId,
        ipAddress: input.context.clientIp,
        userAgent: input.context.userAgent,
        detail: {
            targetUserId: input.targetUserId,
            previousEmail,
            newEmail: emailValidation.normalizedEmail,
            targetRole: targetUser.role,
        },
    });

    await recordSuperadminAuditEntry({
        userId: decoded.id,
        action: SUPERADMIN_AUDIT_ACTIONS.UPDATE_USER_EMAIL,
        resourceType: 'admin_user',
        resourceId: input.targetUserId,
        beforeState: {
            email: previousEmail,
            role: targetUser.role,
        },
        afterState: {
            email: emailValidation.normalizedEmail,
            role: targetUser.role,
        },
        metadata: {
            targetEmail: targetUser.email,
        },
        ...buildSuperadminAuditContext({
            requestId: input.context.requestId,
            ipAddress: input.context.clientIp,
            userAgent: input.context.userAgent,
        }),
    });

    return {
        userId: input.targetUserId,
        previousEmail,
        newEmail: emailValidation.normalizedEmail,
        sessionsRevoked: true,
    };
}

export async function resetAdminUserPasswordInService(input: {
    token: string;
    targetUserId: number;
    payload: ResetAdminPasswordInput;
    jwtSecret: string;
    context: LoginContext;
}) {
    const decoded = verifyAuthToken(input.token, input.jwtSecret);
    requireSuperadmin(decoded);

    if (decoded.id === input.targetUserId) {
        throw new AuthDomainError(
            'Use the standard password change endpoint for your own account',
            400
        );
    }

    const targetUser = await findAdminUserById(input.targetUserId);
    if (!targetUser) {
        throw new AuthDomainError('User not found', 404);
    }

    const passwordError = await enforceFullPasswordPolicy(
        input.payload.newPassword,
        input.targetUserId
    );
    if (passwordError) {
        throw new AuthDomainError(passwordError, 400);
    }

    const newHash = await hashAdminPassword(input.payload.newPassword);
    await recordPasswordInHistory(input.targetUserId, newHash, PASSWORD_HISTORY_DEPTH);
    await updateAdminUserPassword(input.targetUserId, newHash);

    await revokeAllSessionsForUser(input.targetUserId);

    await emitAuditEvent({
        adminUserId: decoded.id,
        eventType: 'superadmin.user.password_reset',
        status: 'success',
        requestId: input.context.requestId,
        ipAddress: input.context.clientIp,
        userAgent: input.context.userAgent,
        detail: {
            targetUserId: input.targetUserId,
            targetEmail: targetUser.email,
            targetRole: targetUser.role,
        },
    });

    await recordSuperadminAuditEntry({
        userId: decoded.id,
        action: SUPERADMIN_AUDIT_ACTIONS.RESET_USER_PASSWORD,
        resourceType: 'admin_user',
        resourceId: input.targetUserId,
        beforeState: {
            role: targetUser.role,
            email: targetUser.email,
        },
        afterState: {
            role: targetUser.role,
            email: targetUser.email,
            passwordReset: true,
        },
        metadata: {
            sessionsRevoked: true,
        },
        ...buildSuperadminAuditContext({
            requestId: input.context.requestId,
            ipAddress: input.context.clientIp,
            userAgent: input.context.userAgent,
        }),
    });

    await triggerSecurityNotification({
        eventType: 'superadmin.user.password_reset',
        requestId: input.context.requestId,
        ipAddress: input.context.clientIp,
        adminUserId: decoded.id,
        detail: {
            targetUserId: input.targetUserId,
            targetEmail: targetUser.email,
        },
    });

    return {
        userId: input.targetUserId,
        passwordReset: true,
        sessionsRevoked: true,
    };
}

export async function updateAdminUserRoleInService(input: {
    token: string;
    targetUserId: number;
    payload: UpdateAdminRoleInput;
    jwtSecret: string;
    context: LoginContext;
}) {
    const decoded = verifyAuthToken(input.token, input.jwtSecret);
    requireSuperadmin(decoded);

    const targetUser = await findAdminUserById(input.targetUserId);
    if (!targetUser) {
        throw new AuthDomainError('User not found', 404);
    }

    if (targetUser.role === input.payload.role) {
        throw new AuthDomainError('User already has this role', 400);
    }

    if (decoded.id === input.targetUserId && input.payload.role !== 'superadmin') {
        const superadminCount = await countSuperadminUsers();
        if (superadminCount <= 1) {
            throw new AuthDomainError(
                'Cannot demote the last superadmin account',
                400,
                'LAST_SUPERADMIN_PROTECTION'
            );
        }
    }

    const previousRole = targetUser.role;
    await updateAdminUserRole(input.targetUserId, input.payload.role);

    if (previousRole === 'superadmin' || input.payload.role === 'superadmin') {
        await revokeAllSessionsForUser(input.targetUserId);
    }

    await emitAuditEvent({
        adminUserId: decoded.id,
        eventType: 'superadmin.user.role_changed',
        status: 'success',
        requestId: input.context.requestId,
        ipAddress: input.context.clientIp,
        userAgent: input.context.userAgent,
        detail: {
            targetUserId: input.targetUserId,
            targetEmail: targetUser.email,
            previousRole,
            newRole: input.payload.role,
        },
    });

    await recordSuperadminAuditEntry({
        userId: decoded.id,
        action: SUPERADMIN_AUDIT_ACTIONS.UPDATE_USER_ROLE,
        resourceType: 'admin_user',
        resourceId: input.targetUserId,
        beforeState: {
            role: previousRole,
            email: targetUser.email,
        },
        afterState: {
            role: input.payload.role,
            email: targetUser.email,
        },
        metadata: {
            sessionsRevoked: previousRole === 'superadmin' || input.payload.role === 'superadmin',
        },
        ...buildSuperadminAuditContext({
            requestId: input.context.requestId,
            ipAddress: input.context.clientIp,
            userAgent: input.context.userAgent,
        }),
    });

    await triggerSecurityNotification({
        eventType: 'superadmin.user.role_changed',
        requestId: input.context.requestId,
        ipAddress: input.context.clientIp,
        adminUserId: decoded.id,
        detail: {
            targetUserId: input.targetUserId,
            targetEmail: targetUser.email,
            previousRole,
            newRole: input.payload.role,
        },
    });

    return {
        userId: input.targetUserId,
        previousRole,
        newRole: input.payload.role,
        sessionsRevoked: previousRole === 'superadmin' || input.payload.role === 'superadmin',
    };
}

export async function getAuditLogsInService(input: {
    token: string;
    jwtSecret: string;
    query: AuditLogQuery;
}) {
    const decoded = verifyAuthToken(input.token, input.jwtSecret);
    requireSuperadmin(decoded);

    const result = await listAuthAuditLogs({
        page: input.query.page,
        limit: input.query.limit,
        eventType: input.query.eventType,
        userId: input.query.userId,
        status: input.query.status,
    });

    return {
        items: result.items,
        total: result.total,
        page: input.query.page,
        limit: input.query.limit,
        totalPages: Math.ceil(result.total / input.query.limit),
    };
}
