import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

function getEncryptionKey(): Buffer {
    const source =
        process.env.AUTH_ENCRYPTION_KEY ??
        process.env.JWT_SECRET ??
        'dev-insecure-auth-encryption-key-change-me';

    return createHash('sha256').update(source).digest();
}

export function encryptSensitiveValue(value: string): string {
    const key = getEncryptionKey();
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', key, iv);

    const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();

    return `${iv.toString('base64')}.${authTag.toString('base64')}.${encrypted.toString('base64')}`;
}

export function decryptSensitiveValue(payload: string): string {
    const [ivPart, authTagPart, encryptedPart] = payload.split('.');
    if (!ivPart || !authTagPart || !encryptedPart) {
        throw new Error('Invalid encrypted payload format');
    }

    const key = getEncryptionKey();
    const iv = Buffer.from(ivPart, 'base64');
    const authTag = Buffer.from(authTagPart, 'base64');
    const encrypted = Buffer.from(encryptedPart, 'base64');

    const decipher = createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return decrypted.toString('utf8');
}
