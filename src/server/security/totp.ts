import { createHash, createHmac, randomBytes } from 'node:crypto';
import QRCode from 'qrcode';

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

function base32Encode(buffer: Buffer): string {
    let bits = 0;
    let value = 0;
    let output = '';

    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;

        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }

    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }

    return output;
}

function base32Decode(value: string): Buffer {
    const normalized = value.toUpperCase().replace(/=+$/g, '');
    let bits = 0;
    let current = 0;
    const output: number[] = [];

    for (const char of normalized) {
        const charIndex = BASE32_ALPHABET.indexOf(char);
        if (charIndex < 0) {
            continue;
        }

        current = (current << 5) | charIndex;
        bits += 5;

        if (bits >= 8) {
            output.push((current >>> (bits - 8)) & 0xff);
            bits -= 8;
        }
    }

    return Buffer.from(output);
}

function generateTotp(secretBase32: string, unixSeconds: number): string {
    const secret = base32Decode(secretBase32);
    const counter = Math.floor(unixSeconds / TOTP_STEP_SECONDS);
    const counterBuffer = Buffer.alloc(8);
    counterBuffer.writeBigUInt64BE(BigInt(counter));

    const hmac = createHmac('sha1', secret).update(counterBuffer).digest();
    const offset = hmac[hmac.length - 1] & 0xf;
    const binaryCode =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);
    const code = (binaryCode % 10 ** TOTP_DIGITS).toString().padStart(TOTP_DIGITS, '0');
    return code;
}

export function generateTotpSecret(): string {
    return base32Encode(randomBytes(20));
}

export function buildOtpAuthUrl(email: string, secretBase32: string): string {
    const issuer = encodeURIComponent(process.env.AUTH_TOTP_ISSUER ?? 'AMC Admin');
    const account = encodeURIComponent(email);
    return `otpauth://totp/${issuer}:${account}?secret=${secretBase32}&issuer=${issuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}

export async function generateOtpQrCodeDataUrl(otpAuthUrl: string): Promise<string> {
    return QRCode.toDataURL(otpAuthUrl, {
        errorCorrectionLevel: 'M',
        margin: 1,
        scale: 6,
    });
}

export function verifyTotpCode(secretBase32: string, code: string, skew = 1): boolean {
    const normalizedCode = code.trim().replace(/\s+/g, '');
    if (!/^\d{6}$/.test(normalizedCode)) {
        return false;
    }

    const now = Math.floor(Date.now() / 1000);

    for (let windowOffset = -skew; windowOffset <= skew; windowOffset += 1) {
        const generatedCode = generateTotp(secretBase32, now + windowOffset * TOTP_STEP_SECONDS);
        if (generatedCode === normalizedCode) {
            return true;
        }
    }

    return false;
}

export function generateBackupRecoveryCodes(count = 10): string[] {
    return Array.from({ length: count }, () => {
        const code = randomBytes(5).toString('hex').toUpperCase();
        return `${code.slice(0, 5)}-${code.slice(5, 10)}`;
    });
}

export function sanitizeRecoveryCode(input: string): string {
    return input.trim().toUpperCase();
}

export function deriveDeviceFingerprint(input: {
    clientIp: string;
    userAgent: string;
    acceptLanguage: string;
    clientFingerprint?: string;
}): string {
    const payload = [
        input.clientIp,
        input.userAgent,
        input.acceptLanguage,
        input.clientFingerprint ?? '',
    ].join('|');

    return createHash('sha256').update(payload).digest('hex');
}
