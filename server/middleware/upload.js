import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isVercelRuntime = !!process.env.VERCEL;
// Accept 'r2' as the cloud driver; 'blob' is kept as a legacy alias for R2
// so existing deployments that had STORAGE_DRIVER=blob continue to work.
const storageDriver = (process.env.STORAGE_DRIVER || (isVercelRuntime ? 'r2' : 'local'))
    .trim()
    .toLowerCase();
const useR2Storage = storageDriver === 'r2' || storageDriver === 'blob';
const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads');

// ---------------------------------------------------------------------------
//  Cloudflare R2 — direct SigV4 signing via Node crypto + https module.
//  Avoids @aws-sdk/client-s3 entirely because Vercel's patched global fetch
//  leaks the incoming request's Authorization header into outbound requests.
// ---------------------------------------------------------------------------

function getR2Config() {
    const accountId = (process.env.R2_ACCOUNT_ID || '').trim();
    const accessKeyId = (process.env.R2_ACCESS_KEY_ID || '').trim();
    const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || '').trim();
    const bucket = (process.env.R2_BUCKET || '').trim();
    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
        const missing = [
            !accountId && 'R2_ACCOUNT_ID',
            !accessKeyId && 'R2_ACCESS_KEY_ID',
            !secretAccessKey && 'R2_SECRET_ACCESS_KEY',
            !bucket && 'R2_BUCKET',
        ].filter(Boolean);
        console.error(
            `[upload] R2 credentials incomplete (${missing.join(', ')}). ` +
                'File uploads will fail until credentials are configured.'
        );
        // Return null to indicate R2 is not available - caller must check
        return null;
    }
    return { accountId, accessKeyId, secretAccessKey, bucket };
}

function sha256Hex(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
}

function hmacSha256(key, data) {
    return crypto.createHmac('sha256', key).update(data).digest();
}

function hmacSha256Hex(key, data) {
    return crypto.createHmac('sha256', key).update(data).digest('hex');
}

function sigV4Sign(method, url, headers, bodyBuffer, accessKeyId, secretAccessKey) {
    const now = new Date();
    const dateStamp = now
        .toISOString()
        .replace(/[:-]|\.\d{3}/g, '')
        .slice(0, 8);
    const amzDate =
        now
            .toISOString()
            .replace(/[:-]|\.\d{3}/g, '')
            .slice(0, 15) + 'Z';
    const region = 'auto';
    const service = 's3';

    const payloadHash = bodyBuffer
        ? sha256Hex(bodyBuffer)
        : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';

    const signedHeaders = {
        ...headers,
        'x-amz-date': amzDate,
        'x-amz-content-sha256': payloadHash,
    };

    const canonicalHeaders =
        Object.entries(signedHeaders)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => `${k.toLowerCase()}:${v.trim()}`)
            .join('\n') + '\n';

    const signedHeaderNames = Object.keys(signedHeaders)
        .sort()
        .map((k) => k.toLowerCase())
        .join(';');

    const parsedUrl = new URL(url);
    const canonicalRequest = [
        method,
        parsedUrl.pathname,
        parsedUrl.searchParams.toString(),
        canonicalHeaders,
        signedHeaderNames,
        payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
    const stringToSign = [
        'AWS4-HMAC-SHA256',
        amzDate,
        credentialScope,
        sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = hmacSha256(`AWS4${secretAccessKey}`, dateStamp);
    const kRegion = hmacSha256(kDate, region);
    const kService = hmacSha256(kRegion, service);
    const signingKey = hmacSha256(kService, 'aws4_request');
    const signature = hmacSha256Hex(signingKey, stringToSign);

    const authorization = [
        `AWS4-HMAC-SHA256 Credential=${accessKeyId}/${credentialScope}`,
        `SignedHeaders=${signedHeaderNames}`,
        `Signature=${signature}`,
    ].join(', ');

    return { ...signedHeaders, Authorization: authorization };
}

/**
 * Upload a buffer to R2 using child_process curl.
 * This completely bypasses Node's http/https modules which Vercel patches
 * to inject the incoming request's Authorization header into outbound requests.
 */
async function r2Put(key, bodyBuffer, contentType) {
    const cfg = getR2Config();
    if (!cfg) {
        throw new Error('R2 is not configured. File uploads are disabled.');
    }
    const hostname = `${cfg.accountId}.r2.cloudflarestorage.com`;
    const urlPath = `/${cfg.bucket}/${key}`;
    const url = `https://${hostname}${urlPath}`;

    const headers = {
        Host: hostname,
        'Content-Type': contentType,
        'Content-Length': String(bodyBuffer.length),
    };

    const signedHeaders = sigV4Sign(
        'PUT',
        url,
        headers,
        bodyBuffer,
        cfg.accessKeyId,
        cfg.secretAccessKey
    );

    // Write body to a temp file for curl to read
    const tmpFile = `/tmp/r2-upload-${crypto.randomBytes(8).toString('hex')}`;
    fs.writeFileSync(tmpFile, bodyBuffer);

    try {
        const { execFileSync } = await import('child_process');
        const args = ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-X', 'PUT'];
        for (const [k, v] of Object.entries(signedHeaders)) {
            args.push('-H', `${k}: ${v}`);
        }
        args.push('--data-binary', `@${tmpFile}`, url);

        const result = execFileSync('curl', args, { timeout: 30000 }).toString().trim();
        const statusCode = parseInt(result, 10);

        if (statusCode < 200 || statusCode >= 300) {
            throw new Error(`R2 PUT failed with status ${statusCode}`);
        }
    } finally {
        try {
            fs.unlinkSync(tmpFile);
        } catch {
            /* ignore */
        }
    }
}

/**
 * Delete an object from R2 using child_process curl.
 */
async function r2Del(key) {
    const cfg = getR2Config();
    if (!cfg) {
        console.warn('[upload] R2 delete skipped: R2 not configured');
        return false;
    }
    const hostname = `${cfg.accountId}.r2.cloudflarestorage.com`;
    const urlPath = `/${cfg.bucket}/${key}`;
    const url = `https://${hostname}${urlPath}`;

    const headers = {
        Host: hostname,
    };

    const signedHeaders = sigV4Sign(
        'DELETE',
        url,
        headers,
        null,
        cfg.accessKeyId,
        cfg.secretAccessKey
    );

    const { execFileSync } = await import('child_process');
    const args = ['-s', '-o', '/dev/null', '-w', '%{http_code}', '-X', 'DELETE'];
    for (const [k, v] of Object.entries(signedHeaders)) {
        args.push('-H', `${k}: ${v}`);
    }
    args.push(url);

    const result = execFileSync('curl', args, { timeout: 30000 }).toString().trim();
    const statusCode = parseInt(result, 10);

    if (!(statusCode >= 200 && statusCode < 300) && statusCode !== 404) {
        throw new Error(`R2 DELETE failed with status ${statusCode}`);
    }
}

/**
 * Build the public URL for an R2 object.
 * Uses R2_PUBLIC_URL (custom domain or r2.dev bucket URL) when set,
 * otherwise falls back to the S3-compatible endpoint URL.
 */
function r2PublicUrl(key) {
    const base = (process.env.R2_PUBLIC_URL || '').trim().replace(/\/$/, '');
    if (base) return `${base}/${key}`;
    // R2_PUBLIC_URL is not set — the private S3 endpoint is NOT publicly accessible.
    // Images stored with this URL will be broken in the browser.
    // Set R2_PUBLIC_URL in your Vercel env vars to the r2.dev bucket URL or custom domain.
    console.error(
        '[upload] R2_PUBLIC_URL is not set. Uploaded image will have a broken (private) URL. ' +
            'Set R2_PUBLIC_URL=https://pub-xxxx.r2.dev in your Vercel environment variables.'
    );
    const accountId = process.env.R2_ACCOUNT_ID;
    const bucket = process.env.R2_BUCKET;
    return `https://${accountId}.r2.cloudflarestorage.com/${bucket}/${key}`;
}

// Ensure upload directories exist for local disk storage mode
if (!useR2Storage) {
    const directories = [
        'images',
        'staff',
        'news',
        'gallery',
        'gallery-sections',
        'gallery-sections/team',
        'gallery-sections/academy',
        'gallery-sections/interiors',
        'gallery-sections/home_featured',
        'gallery-sections/our_center',
        'section-backgrounds',
        'specialties',
        'certifications',
        'category-icons',
        'category-backgrounds',
    ];
    directories.forEach((dir) => {
        const dirPath = path.join(uploadDir, dir);
        if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
        }
    });

    // Create media directory for isolated procedure content
    const mediaDir = path.join(__dirname, '..', '..', 'public', 'media');
    if (!fs.existsSync(mediaDir)) {
        fs.mkdirSync(mediaDir, { recursive: true });
    }
    const proceduresMediaDir = path.join(mediaDir, 'procedures');
    if (!fs.existsSync(proceduresMediaDir)) {
        fs.mkdirSync(proceduresMediaDir, { recursive: true });
    }
}

// Storage configuration — use memory storage for R2 uploads
const storage = useR2Storage
    ? multer.memoryStorage()
    : multer.diskStorage({
          destination: (req, file, cb) => {
              // Save to temp directory first, routes will move to correct category folder
              const tempPath = path.join(uploadDir, 'temp');
              if (!fs.existsSync(tempPath)) {
                  fs.mkdirSync(tempPath, { recursive: true });
              }
              cb(null, tempPath);
          },
          filename: (req, file, cb) => {
              const uniqueSuffix = crypto.randomBytes(8).toString('hex');
              const ext = path.extname(file.originalname).toLowerCase();
              const baseName = path
                  .basename(file.originalname, ext)
                  .toLowerCase()
                  .replace(/[^a-z0-9]/g, '-')
                  .substring(0, 50);
              cb(null, `${baseName}-${uniqueSuffix}${ext}`);
          },
      });

// File filter
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPEG, PNG, GIF, WebP, and SVG are allowed.'), false);
    }
};

// Create multer instance
export const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB max
        files: 10, // Max 10 files at once
    },
});

// Helper to get public URL for uploaded file (local only)
export const getFileUrl = (filename, category = 'images') => {
    if (category.startsWith('procedures')) {
        // Check if it's in a subdirectory (e.g. procedures/face-lift)
        const procPath = category === 'procedures' ? '' : category.replace('procedures/', '') + '/';
        return `/media/procedures/${procPath}${filename}`;
    }
    return `/uploads/${category}/${filename}`;
};

// Helper to move file from temp to category folder (local only)
export const moveToCategory = (filename, category) => {
    const tempPath = path.join(uploadDir, 'temp', filename);
    let categoryPath;

    if (category.startsWith('procedures')) {
        // Handle isolated media path
        const mediaDir = path.join(__dirname, '..', '..', 'public', 'media');
        categoryPath = path.join(mediaDir, category);
    } else {
        // Standard uploads path
        categoryPath = path.join(uploadDir, category);
    }

    if (!fs.existsSync(categoryPath)) {
        fs.mkdirSync(categoryPath, { recursive: true });
    }

    const destPath = path.join(categoryPath, filename);

    if (fs.existsSync(tempPath)) {
        fs.renameSync(tempPath, destPath);
        return true;
    }
    return false;
};

// Helper to delete file (local only)
export const deleteFile = (filePath) => {
    let fullPath;
    if (filePath.startsWith('/media/')) {
        fullPath = path.join(
            __dirname,
            '..',
            '..',
            'public',
            filePath.replace('/media/', 'media/')
        );
    } else {
        fullPath = path.join(uploadDir, filePath.replace('/uploads/', ''));
    }

    // Clean up URL parameters if present
    fullPath = fullPath.split('?')[0];

    if (fs.existsSync(fullPath)) {
        fs.unlinkSync(fullPath);
        return true;
    }
    return false;
};

// ---------------------------------------------------------------------------
//  Unified helpers — work on both Cloudflare R2 and local (disk) seamlessly
// ---------------------------------------------------------------------------

/**
 * Generate a unique filename from a multer file object.
 */
function generateFilename(file) {
    const uniqueSuffix = crypto.randomBytes(8).toString('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
        .basename(file.originalname, ext)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .substring(0, 50);
    return `${baseName}-${uniqueSuffix}${ext}`;
}

/**
 * Persist a multer file to permanent storage.
 *
 * On Vercel (STORAGE_DRIVER=r2) → uploads the buffer to Cloudflare R2 and returns the public URL.
 * On local  (STORAGE_DRIVER=local) → moves the file from the temp directory to the category folder
 *                                     and returns the local URL path.
 *
 * @param {object} file     multer file object (has .buffer on R2, .filename/.path locally)
 * @param {string} category subfolder / category name (e.g. 'staff', 'gallery-sections/team')
 * @returns {Promise<{ url: string, filename: string }>}
 */
export async function persistFile(file, category) {
    if (useR2Storage) {
        try {
            if (!file?.buffer) {
                throw new Error(
                    'Upload buffer is missing. R2 uploads require multer memory storage.'
                );
            }

            const bucket = process.env.R2_BUCKET;
            if (!bucket) {
                throw new Error(
                    'R2_BUCKET is missing. Set it to enable STORAGE_DRIVER=r2 uploads.'
                );
            }

            const filename = generateFilename(file);
            const key = `uploads/${category}/${filename}`;

            await r2Put(key, file.buffer, file.mimetype);

            return { url: r2PublicUrl(key), filename };
        } catch (e) {
            console.error('R2 upload failed:', e);
            throw new Error('File upload failed: ' + e.message);
        }
    }

    if (isVercelRuntime) {
        throw new Error('STORAGE_DRIVER=local is not supported on Vercel. Use STORAGE_DRIVER=r2.');
    }

    // Local: move from temp to category folder
    moveToCategory(file.filename, category);
    return { url: getFileUrl(file.filename, category), filename: file.filename };
}

/**
 * Remove a previously-persisted file.
 *
 * Accepts either a full R2/CDN URL or a local path/URL.
 *
 * @param {string} urlOrPath  URL (R2 or /uploads/…) or relative disk path
 * @returns {Promise<boolean>}
 */
export async function removeFile(urlOrPath) {
    if (!urlOrPath) return false;

    // Detect R2 / CDN URL: either the r2.cloudflarestorage.com endpoint
    // or a custom R2_PUBLIC_URL domain
    const r2PublicBase = (process.env.R2_PUBLIC_URL || '').replace(/\/$/, '');
    const isR2Url =
        urlOrPath.includes('.r2.cloudflarestorage.com') ||
        (r2PublicBase && urlOrPath.startsWith(r2PublicBase));

    if (isR2Url) {
        try {
            const bucket = process.env.R2_BUCKET;
            if (!bucket) return false;

            // Extract the object key from the URL
            let key = urlOrPath;
            if (r2PublicBase && key.startsWith(r2PublicBase)) {
                key = key.slice(r2PublicBase.length + 1); // strip base + leading slash
            } else {
                // Strip https://<accountId>.r2.cloudflarestorage.com/<bucket>/
                const bucketPrefix = `/${bucket}/`;
                const idx = key.indexOf(bucketPrefix);
                if (idx !== -1) key = key.slice(idx + bucketPrefix.length);
            }
            // Strip query string
            key = key.split('?')[0];

            await r2Del(key);
            return true;
        } catch (e) {
            console.warn('Failed to delete from R2:', e.message);
            return false;
        }
    }

    // Local file — normalise the path
    let localPath = urlOrPath;
    if (localPath.startsWith('/uploads/')) {
        localPath = localPath.replace('/uploads/', '');
    }
    return deleteFile(localPath);
}

/**
 * Read width/height from a multer file.
 *
 * Handles both memory-buffered files (Vercel) and disk-stored files (local).
 *
 * @param {object} file  multer file object
 * @returns {Promise<{ width: number|null, height: number|null }>}
 */
export async function getImageMetadata(file) {
    try {
        // Lazy-import sharp (it's only needed when uploading)
        const { default: sharp } = await import('sharp');
        const input = file.buffer || file.path;
        if (!input) return { width: null, height: null };
        const metadata = await sharp(input).metadata();
        return { width: metadata.width || null, height: metadata.height || null };
    } catch (e) {
        console.warn('Could not read image metadata:', e.message);
        return { width: null, height: null };
    }
}
