import { randomBytes, createCipheriv, createDecipheriv } from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const AUTH_TAG_LENGTH = 16;
const KEY_LENGTH = 32; // 256 bits

function getEncryptionKey(version: number = 1): Buffer {
    const envKey =
        version === 1 ? process.env.ENCRYPTION_KEY : process.env[`ENCRYPTION_KEY_V${version}`];

    if (!envKey) {
        throw new Error(
            `ENCRYPTION_KEY${version > 1 ? `_V${version}` : ''} is not configured. ` +
                'Generate with: openssl rand -hex 32'
        );
    }

    if (envKey.length !== 64) {
        throw new Error('ENCRYPTION_KEY must be a 64-character hex string (256 bits)');
    }

    return Buffer.from(envKey, 'hex');
}

export interface EncryptedPayload {
    ciphertext: string; // base64
    iv: string; // base64
    authTag: string; // base64
    keyVersion: number;
}

export function encryptField(plaintext: string, keyVersion: number = 1): EncryptedPayload {
    const key = getEncryptionKey(keyVersion);
    const iv = randomBytes(IV_LENGTH);

    const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
    let encrypted = cipher.update(plaintext, 'utf8', 'base64');
    encrypted += cipher.final('base64');

    const authTag = cipher.getAuthTag();

    return {
        ciphertext: encrypted,
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64'),
        keyVersion,
    };
}

export function decryptField(payload: EncryptedPayload): string {
    const key = getEncryptionKey(payload.keyVersion);
    const iv = Buffer.from(payload.iv, 'base64');
    const authTag = Buffer.from(payload.authTag, 'base64');

    const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(payload.ciphertext, 'base64', 'utf8');
    decrypted += decipher.final('utf8');

    return decrypted;
}

export function encryptJson(
    data: Record<string, unknown>,
    keyVersion: number = 1
): EncryptedPayload {
    return encryptField(JSON.stringify(data), keyVersion);
}

export function decryptJson<T = Record<string, unknown>>(payload: EncryptedPayload): T {
    const plaintext = decryptField(payload);
    return JSON.parse(plaintext) as T;
}

export function reEncryptField(payload: EncryptedPayload, newKeyVersion: number): EncryptedPayload {
    const plaintext = decryptField(payload);
    return encryptField(plaintext, newKeyVersion);
}

export function hashForSearch(value: string): string {
    const { createHash } = require('crypto');
    const salt = process.env.SEARCH_HASH_SALT || process.env.ENCRYPTION_KEY?.slice(0, 16);
    if (!salt) throw new Error('No salt available for search hashing');
    return createHash('sha256').update(`${salt}:${value}`).digest('hex');
}

export function generateEncryptionKey(): string {
    return randomBytes(KEY_LENGTH).toString('hex');
}

export function validateEncryptionSetup(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!process.env.ENCRYPTION_KEY) {
        errors.push('ENCRYPTION_KEY is not set');
    } else if (process.env.ENCRYPTION_KEY.length !== 64) {
        errors.push('ENCRYPTION_KEY must be 64 hex characters');
    } else {
        try {
            const testPayload = encryptField('validation-test');
            const decrypted = decryptField(testPayload);
            if (decrypted !== 'validation-test') {
                errors.push('Encryption round-trip validation failed');
            }
        } catch (e) {
            errors.push(`Encryption test failed: ${(e as Error).message}`);
        }
    }

    return { valid: errors.length === 0, errors };
}
