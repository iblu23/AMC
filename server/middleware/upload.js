import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isVercelRuntime = !!process.env.VERCEL;
const storageDriver = (process.env.STORAGE_DRIVER || (isVercelRuntime ? 'blob' : 'local'))
    .trim()
    .toLowerCase();
const useBlobStorage = storageDriver === 'blob';
const uploadDir = path.join(__dirname, '..', '..', 'public', 'uploads');

// Ensure upload directories exist for local disk storage mode
if (!useBlobStorage) {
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

// Storage configuration — use memory storage for blob uploads
const storage = useBlobStorage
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
//  Unified helpers — work on both Vercel (Blob) and local (disk) seamlessly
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
 * On Vercel  → uploads the buffer to Vercel Blob and returns the public URL.
 * On local   → moves the file from the temp directory to the category folder
 *              and returns the local URL path.
 *
 * @param {object} file     multer file object (has .buffer on Vercel, .filename/.path locally)
 * @param {string} category subfolder / category name (e.g. 'staff', 'gallery-sections/team')
 * @returns {Promise<{ url: string, filename: string }>}
 */
export async function persistFile(file, category) {
    if (useBlobStorage) {
        try {
            if (!process.env.BLOB_READ_WRITE_TOKEN) {
                throw new Error(
                    'BLOB_READ_WRITE_TOKEN is missing. Set it to enable STORAGE_DRIVER=blob uploads.'
                );
            }

            if (!file?.buffer) {
                throw new Error(
                    'Upload buffer is missing. Blob uploads require multer memory storage.'
                );
            }

            const { put } = await import('@vercel/blob');
            const filename = generateFilename(file);
            const blobPath = `uploads/${category}/${filename}`;

            const blob = await put(blobPath, file.buffer, {
                access: 'public',
                addRandomSuffix: false,
            });

            return { url: blob.url, filename };
        } catch (e) {
            console.error('Blob upload failed:', e);
            throw new Error('File upload failed: ' + e.message);
        }
    }

    if (isVercelRuntime) {
        throw new Error(
            'STORAGE_DRIVER=local is not supported on Vercel. Use STORAGE_DRIVER=blob.'
        );
    }

    // Local: move from temp to category folder
    moveToCategory(file.filename, category);
    return { url: getFileUrl(file.filename, category), filename: file.filename };
}

/**
 * Remove a previously-persisted file.
 *
 * Accepts either a full Vercel Blob URL or a local path/URL.
 *
 * @param {string} urlOrPath  URL (blob or /uploads/…) or relative disk path
 * @returns {Promise<boolean>}
 */
export async function removeFile(urlOrPath) {
    if (!urlOrPath) return false;

    // Vercel Blob URL
    if (
        urlOrPath.includes('.public.blob.vercel-storage.com') ||
        urlOrPath.includes('.vercel-storage.com')
    ) {
        try {
            const { del } = await import('@vercel/blob');
            await del(urlOrPath);
            return true;
        } catch (e) {
            console.warn('Failed to delete from Vercel Blob:', e.message);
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
