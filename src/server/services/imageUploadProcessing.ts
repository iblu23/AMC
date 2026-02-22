import path from 'node:path';
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const SUPPORTED_MIME_TYPES = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/tiff',
]);

const SHARP_SUPPORTED_FORMATS = new Set(['jpeg', 'jpg', 'png', 'webp', 'avif', 'tiff']);

const DEFAULT_STORAGE_RELATIVE_DIR = 'uploads/optimized';

function getStorageRelativeDir(): string {
    const candidate = (process.env.IMAGE_STORAGE_DIR || DEFAULT_STORAGE_RELATIVE_DIR)
        .trim()
        .replace(/^\/+/, '')
        .replace(/\\/g, '/');

    if (!candidate || candidate.includes('..')) {
        return DEFAULT_STORAGE_RELATIVE_DIR;
    }

    return candidate;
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

export class UnsupportedImageFormatError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'UnsupportedImageFormatError';
    }
}

export type ProcessedImageFiles = {
    filename: string;
    originalUrl: string;
    webpUrl: string;
    avifUrl: string;
    width: number;
    height: number;
    size: number;
    mimeType: string;
    storageFolder: string;
};

export async function processUploadedImage(file: File): Promise<ProcessedImageFiles> {
    if (!SUPPORTED_MIME_TYPES.has(file.type)) {
        throw new UnsupportedImageFormatError(
            `Unsupported format: ${file.type || 'unknown'}. Allowed formats: JPEG, PNG, WebP, AVIF, TIFF.`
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

    if (!metadata.width || !metadata.height) {
        throw new Error('Unable to read image dimensions from uploaded file');
    }

    const storageRelativeDir = getStorageRelativeDir();
    const storageAbsoluteDir = path.join(process.cwd(), 'public', storageRelativeDir);
    await mkdir(storageAbsoluteDir, { recursive: true });

    const sourceExt = extFromMimeType(file.type);
    const safeBaseName = sanitizeBaseName(file.name);
    const uniqueBaseName = `${safeBaseName}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

    const originalFilename = `${uniqueBaseName}.${sourceExt}`;
    const webpFilename = `${uniqueBaseName}.webp`;
    const avifFilename = `${uniqueBaseName}.avif`;

    const originalFilePath = path.join(storageAbsoluteDir, originalFilename);
    const webpFilePath = path.join(storageAbsoluteDir, webpFilename);
    const avifFilePath = path.join(storageAbsoluteDir, avifFilename);

    const webpBuffer = await sharp(inputBuffer, {
        limitInputPixels: 40_000_000,
        sequentialRead: true,
    })
        .rotate()
        .webp({ lossless: true, effort: 6 })
        .toBuffer();

    const avifBuffer = await sharp(inputBuffer, {
        limitInputPixels: 40_000_000,
        sequentialRead: true,
    })
        .rotate()
        .avif({ lossless: true, effort: 9 })
        .toBuffer();

    await Promise.all([
        writeFile(originalFilePath, inputBuffer),
        writeFile(webpFilePath, webpBuffer),
        writeFile(avifFilePath, avifBuffer),
    ]);

    const publicBasePath = `/${storageRelativeDir}`;

    return {
        filename: originalFilename,
        originalUrl: `${publicBasePath}/${originalFilename}`,
        webpUrl: `${publicBasePath}/${webpFilename}`,
        avifUrl: `${publicBasePath}/${avifFilename}`,
        width: metadata.width,
        height: metadata.height,
        size: file.size,
        mimeType: file.type,
        storageFolder: `public/${storageRelativeDir}`,
    };
}
