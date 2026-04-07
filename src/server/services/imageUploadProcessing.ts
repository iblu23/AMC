import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import sharp from 'sharp';

const SUPPORTED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/tiff',
]);

const SHARP_SUPPORTED_FORMATS = new Set(['jpeg', 'jpg', 'png', 'webp', 'avif', 'tiff']);

const DEFAULT_STORAGE_PREFIX = 'uploads/optimized';
const DEFAULT_MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_DIMENSION = 2560;
const THUMBNAIL_WIDTH = 480;
const THUMBNAIL_HEIGHT = 360;
const THUMBNAIL_QUALITY = 68;
const DANGEROUS_FILENAME_PATTERN = /(?:\.\.|[\\/]|%2f|%5c|(?:file|php|data|zip|phar|https?):\/\/)/i;

const ALLOWED_EXTENSIONS_BY_MIME: Record<string, Set<string>> = {
    'image/jpeg': new Set(['jpg', 'jpeg']),
    'image/png': new Set(['png']),
    'image/webp': new Set(['webp']),
    'image/avif': new Set(['avif']),
    'image/tiff': new Set(['tif', 'tiff']),
};

const ALLOWED_INPUT_EXTENSIONS = new Set(
    Object.values(ALLOWED_EXTENSIONS_BY_MIME).flatMap((extensions) => Array.from(extensions))
);

const MIME_TYPE_BY_SHARP_FORMAT: Record<string, string> = {
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    avif: 'image/avif',
    tiff: 'image/tiff',
};

type R2Config = {
    accountId: string;
    accessKeyId: string;
    secretAccessKey: string;
    bucket: string;
    publicBaseUrl: string;
    keyPrefix: string;
};

let r2Client: S3Client | null = null;

function getMaxUploadBytes(): number {
    const parsed = Number(process.env.IMAGE_UPLOAD_MAX_BYTES || DEFAULT_MAX_UPLOAD_BYTES);
    if (Number.isFinite(parsed) && parsed > 0) {
        return parsed;
    }

    return DEFAULT_MAX_UPLOAD_BYTES;
}

function getStoragePrefix(): string {
    const candidate = (process.env.R2_MEDIA_PREFIX || DEFAULT_STORAGE_PREFIX)
        .trim()
        .replace(/^\/+/, '')
        .replace(/\/+$/, '')
        .replace(/\\/g, '/');

    if (!candidate || candidate.includes('..')) {
        return DEFAULT_STORAGE_PREFIX;
    }

    return candidate;
}

function getR2Config(): R2Config {
    const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
    const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
    const bucket = process.env.R2_BUCKET?.trim() || '';
    const explicitPublicBase = process.env.R2_PUBLIC_URL?.trim().replace(/\/$/, '') || '';

    if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
        throw new Error(
            'Cloud image storage is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, and R2_BUCKET.'
        );
    }

    const publicBaseUrl =
        explicitPublicBase || `https://${accountId}.r2.cloudflarestorage.com/${bucket}`;

    return {
        accountId,
        accessKeyId,
        secretAccessKey,
        bucket,
        publicBaseUrl,
        keyPrefix: getStoragePrefix(),
    };
}

function getR2Client(config: R2Config): S3Client {
    if (r2Client) {
        return r2Client;
    }

    r2Client = new S3Client({
        region: 'auto',
        endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
        credentials: {
            accessKeyId: config.accessKeyId,
            secretAccessKey: config.secretAccessKey,
        },
    });

    return r2Client;
}

function extFromMimeType(mimeType: string): string {
    if (mimeType === 'image/jpeg') return 'jpg';
    if (mimeType === 'image/png') return 'png';
    if (mimeType === 'image/webp') return 'webp';
    if (mimeType === 'image/avif') return 'avif';
    if (mimeType === 'image/tiff') return 'tiff';
    return 'bin';
}

function sanitizeBaseName(name: string): string {
    const stripped = name.replace(/\.[a-zA-Z0-9]+$/, '');
    const normalized = stripped
        .normalize('NFKD')
        .replace(/[^a-zA-Z0-9_-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase();

    return normalized || 'image';
}

function extFromFileName(fileName: string): string {
    const lowered = fileName.trim().toLowerCase();
    const lastDot = lowered.lastIndexOf('.');
    if (lastDot === -1 || lastDot === lowered.length - 1) {
        return '';
    }

    return lowered.slice(lastDot + 1);
}

function validateIncomingFileName(file: File): void {
    const fileName = String(file.name ?? '').trim();
    if (!fileName) {
        throw new ImageUploadValidationError('Missing upload filename.');
    }

    if (DANGEROUS_FILENAME_PATTERN.test(fileName)) {
        throw new ImageUploadValidationError('Invalid upload filename.');
    }

    if (fileName.includes('\u0000')) {
        throw new ImageUploadValidationError('Invalid upload filename.');
    }

    const extension = extFromFileName(fileName);
    if (!extension) {
        throw new ImageUploadValidationError('Upload filename must include an image extension.');
    }

    if (!ALLOWED_INPUT_EXTENSIONS.has(extension)) {
        throw new ImageUploadValidationError(
            'Upload filename must use a supported image extension.'
        );
    }
}

function mimeTypeFromSharpFormat(format: string): string | null {
    return MIME_TYPE_BY_SHARP_FORMAT[format.toLowerCase()] ?? null;
}

export class UnsupportedImageFormatError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'UnsupportedImageFormatError';
    }
}

export class ImageUploadValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ImageUploadValidationError';
    }
}

export type ProcessedImageFiles = {
    filename: string;
    originalUrl: string;
    webpUrl: string;
    avifUrl: string;
    thumbnailUrl: string;
    width: number;
    height: number;
    size: number;
    mimeType: string;
    storageFolder: string;
};

export const GALLERY_CAROUSEL_THUMBNAIL = Object.freeze({
    width: THUMBNAIL_WIDTH,
    height: THUMBNAIL_HEIGHT,
    quality: THUMBNAIL_QUALITY,
});

export function createUniqueImageBaseName(fileName: string): string {
    const safeBaseName = sanitizeBaseName(fileName);
    return `${safeBaseName}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
}

export async function createGalleryCarouselThumbnailBuffer(inputBuffer: Buffer): Promise<Buffer> {
    return sharp(inputBuffer, {
        limitInputPixels: 40_000_000,
        sequentialRead: true,
    })
        .rotate()
        .resize({
            width: THUMBNAIL_WIDTH,
            height: THUMBNAIL_HEIGHT,
            fit: 'cover',
            position: sharp.strategy.attention,
            withoutEnlargement: true,
        })
        .webp({ quality: THUMBNAIL_QUALITY, effort: 3 })
        .toBuffer();
}

export async function uploadManagedImageBuffer(input: {
    filename: string;
    buffer: Buffer;
    contentType: string;
}): Promise<{ publicUrl: string; storageFolder: string; objectKey: string }> {
    const config = getR2Config();
    const s3 = getR2Client(config);
    const objectKey = `${config.keyPrefix}/${input.filename}`;

    await s3.send(
        new PutObjectCommand({
            Bucket: config.bucket,
            Key: objectKey,
            Body: input.buffer,
            ContentType: input.contentType,
            CacheControl: 'public, max-age=31536000, immutable',
        })
    );

    return {
        publicUrl: `${config.publicBaseUrl}/${objectKey}`,
        storageFolder: `r2://${config.bucket}/${config.keyPrefix}`,
        objectKey,
    };
}

export async function processUploadedImage(file: File): Promise<ProcessedImageFiles> {
    validateIncomingFileName(file);

    if (!SUPPORTED_MIME_TYPES.has(file.type)) {
        throw new UnsupportedImageFormatError(
            `Unsupported format: ${file.type || 'unknown'}. Allowed formats: JPEG, PNG, WebP, AVIF, TIFF.`
        );
    }

    const maxUploadBytes = getMaxUploadBytes();
    if (file.size <= 0 || file.size > maxUploadBytes) {
        throw new ImageUploadValidationError(
            `Invalid image size. Max allowed upload is ${Math.round(maxUploadBytes / (1024 * 1024))}MB.`
        );
    }

    const inputBuffer = Buffer.from(await file.arrayBuffer());
    const image = sharp(inputBuffer, {
        limitInputPixels: 40_000_000,
        sequentialRead: true,
    }).rotate();

    const metadata = await image.metadata();
    const sourceFormat = (metadata.format || '').toLowerCase();

    if (!SHARP_SUPPORTED_FORMATS.has(sourceFormat)) {
        throw new UnsupportedImageFormatError(
            `Unsupported source image format: ${sourceFormat || 'unknown'}.`
        );
    }

    const sourceMimeType = mimeTypeFromSharpFormat(sourceFormat);
    if (!sourceMimeType) {
        throw new UnsupportedImageFormatError(
            `Unsupported source image format: ${sourceFormat || 'unknown'}.`
        );
    }

    if (!metadata.width || !metadata.height) {
        throw new Error('Unable to read image dimensions from uploaded file');
    }

    const sourceExt = extFromMimeType(sourceMimeType);
    const uniqueBaseName = createUniqueImageBaseName(file.name);

    const originalFilename = `${uniqueBaseName}.${sourceExt}`;
    const webpFilename = `${uniqueBaseName}.webp`;
    const avifFilename = `${uniqueBaseName}.avif`;
    const thumbnailFilename = `${uniqueBaseName}-thumb.webp`;

    const transformBase = () =>
        sharp(inputBuffer, {
            limitInputPixels: 40_000_000,
            sequentialRead: true,
        })
            .rotate()
            .resize({
                width: MAX_DIMENSION,
                height: MAX_DIMENSION,
                fit: 'inside',
                withoutEnlargement: true,
            });

    const originalBuffer = inputBuffer;

    const [webpBuffer, avifBuffer, thumbnailBuffer] = await Promise.all([
        transformBase().webp({ quality: 80, effort: 5 }).toBuffer(),
        transformBase().avif({ quality: 58, effort: 4 }).toBuffer(),
        createGalleryCarouselThumbnailBuffer(inputBuffer),
    ]);

    const [originalUpload, webpUpload, avifUpload, thumbnailUpload] = await Promise.all([
        uploadManagedImageBuffer({
            filename: originalFilename,
            buffer: originalBuffer,
            contentType: sourceMimeType,
        }),
        uploadManagedImageBuffer({
            filename: webpFilename,
            buffer: webpBuffer,
            contentType: 'image/webp',
        }),
        uploadManagedImageBuffer({
            filename: avifFilename,
            buffer: avifBuffer,
            contentType: 'image/avif',
        }),
        uploadManagedImageBuffer({
            filename: thumbnailFilename,
            buffer: thumbnailBuffer,
            contentType: 'image/webp',
        }),
    ]);

    return {
        filename: originalFilename,
        originalUrl: originalUpload.publicUrl,
        webpUrl: webpUpload.publicUrl,
        avifUrl: avifUpload.publicUrl,
        thumbnailUrl: thumbnailUpload.publicUrl,
        width: metadata.width,
        height: metadata.height,
        size: file.size,
        mimeType: sourceMimeType,
        storageFolder: originalUpload.storageFolder,
    };
}
