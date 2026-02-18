/**
 * Cloudflare R2 Storage Client
 * Uses the S3-compatible API via native fetch (no AWS SDK needed)
 */

export interface R2UploadResult {
    url: string;
    key: string;
    size: number;
    contentType: string;
}

function getR2Config() {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET;
    const publicUrl = process.env.R2_PUBLIC_URL;

    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
        throw new Error(
            'R2 storage not configured. Required: R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET'
        );
    }

    return {
        accountId,
        accessKeyId,
        secretAccessKey,
        bucket,
        endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
        publicUrl: publicUrl || `https://${bucket}.${accountId}.r2.cloudflarestorage.com`,
    };
}

/**
 * Sign an AWS Signature V4 request for R2 (S3-compatible)
 */
async function signRequest(
    method: string,
    url: URL,
    headers: Record<string, string>,
    body: ArrayBuffer | null,
    accessKeyId: string,
    secretAccessKey: string
): Promise<Record<string, string>> {
    const now = new Date();
    const dateStamp = now.toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 8);
    const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '').slice(0, 15) + 'Z';

    const region = 'auto';
    const service = 's3';

    const signedHeaders: Record<string, string> = { ...headers, 'x-amz-date': amzDate };

    const payloadHash = body
        ? await sha256Hex(body)
        : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

    signedHeaders['x-amz-content-sha256'] = payloadHash;

    const canonicalHeaders = Object.entries(signedHeaders)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k.toLowerCase()}:${v.trim()}`)
        .join('\n') + '\n';

    const signedHeaderNames = Object.keys(signedHeaders)
        .sort()
        .map((k) => k.toLowerCase())
        .join(';');

    const canonicalRequest = [
        method,
        url.pathname,
        url.searchParams.toString(),
        canonicalHeaders,
        signedHeaderNames,
        payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
        'AWS4-HMAC-SHA256',
        amzDate,
        credentialScope,
        await sha256Hex(canonicalRequest),
    ].join('\n');

    const signingKey = await deriveSigningKey(secretAccessKey, dateStamp, region, service);
    const signature = await hmacHex(signingKey, stringToSign);

    const authorization = [
        `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}`,
        `SignedHeaders=${signedHeaderNames}`,
        `Signature=${signature}`,
    ].join(', ');

    return { ...signedHeaders, Authorization: authorization };
}

async function sha256Hex(data: ArrayBuffer | string): Promise<string> {
    const buf =
        typeof data === 'string' ? new TextEncoder().encode(data).buffer : data;
    const hash = await crypto.subtle.digest('SHA-256', buf as ArrayBuffer);
    return Array.from(new Uint8Array(hash))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

async function hmac(key: ArrayBuffer, data: string): Promise<ArrayBuffer> {
    const cryptoKey = await crypto.subtle.importKey(
        'raw',
        key,
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const encoded = new TextEncoder().encode(data);
    return crypto.subtle.sign('HMAC', cryptoKey, encoded.buffer as ArrayBuffer);
}

async function hmacHex(key: ArrayBuffer, data: string): Promise<string> {
    const result = await hmac(key, data);
    return Array.from(new Uint8Array(result))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
}

async function deriveSigningKey(
    secret: string,
    dateStamp: string,
    region: string,
    service: string
): Promise<ArrayBuffer> {
    const kDate = await hmac(new TextEncoder().encode(`AWS4${secret}`).buffer as ArrayBuffer, dateStamp);
    const kRegion = await hmac(kDate, region);
    const kService = await hmac(kRegion, service);
    return hmac(kService, 'aws4_request');
}

/**
 * Upload a file to R2
 */
export async function r2Upload(
    key: string,
    file: File | Buffer | ArrayBuffer,
    contentType: string
): Promise<R2UploadResult> {
    const config = getR2Config();

    let body: ArrayBuffer;
    let size: number;

    if (file instanceof File) {
        body = await file.arrayBuffer();
        size = file.size;
    } else if (Buffer.isBuffer(file)) {
        body = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
        size = file.byteLength;
    } else {
        body = file;
        size = file.byteLength;
    }

    const url = new URL(`/${config.bucket}/${key}`, config.endpoint);

    const headers: Record<string, string> = {
        host: url.host,
        'content-type': contentType,
        'content-length': String(size),
    };

    const signedHeaders = await signRequest(
        'PUT',
        url,
        headers,
        body,
        config.accessKeyId,
        config.secretAccessKey
    );

    const response = await fetch(url.toString(), {
        method: 'PUT',
        headers: signedHeaders,
        body,
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`R2 upload failed (${response.status}): ${text}`);
    }

    const publicFileUrl = `${config.publicUrl}/${key}`;

    return { url: publicFileUrl, key, size, contentType };
}

/**
 * Delete a file from R2 by key
 */
export async function r2Delete(key: string): Promise<void> {
    const config = getR2Config();
    const url = new URL(`/${config.bucket}/${key}`, config.endpoint);

    const headers: Record<string, string> = {
        host: url.host,
    };

    const signedHeaders = await signRequest(
        'DELETE',
        url,
        headers,
        null,
        config.accessKeyId,
        config.secretAccessKey
    );

    const response = await fetch(url.toString(), {
        method: 'DELETE',
        headers: signedHeaders,
    });

    if (!response.ok && response.status !== 404) {
        const text = await response.text();
        throw new Error(`R2 delete failed (${response.status}): ${text}`);
    }
}

/**
 * Extract R2 key from a public URL
 */
export function r2KeyFromUrl(url: string): string | null {
    try {
        const config = getR2Config();
        const parsed = new URL(url);
        const base = new URL(config.publicUrl);
        if (parsed.hostname !== base.hostname) return null;
        return parsed.pathname.replace(/^\//, '');
    } catch {
        return null;
    }
}

/**
 * Generate a unique file key for R2
 */
export function generateR2Key(folder: string, originalName: string): string {
    const ext = originalName.split('.').pop()?.toLowerCase() || 'bin';
    const timestamp = Date.now();
    const random = Math.random().toString(36).slice(2, 8);
    return `${folder}/${timestamp}-${random}.${ext}`;
}

export function isR2Configured(): boolean {
    return !!(
        process.env.R2_ACCOUNT_ID &&
        process.env.R2_ACCESS_KEY_ID &&
        process.env.R2_SECRET_ACCESS_KEY &&
        process.env.R2_BUCKET
    );
}
