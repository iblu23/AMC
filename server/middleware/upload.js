import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isVercel = !!process.env.VERCEL;
const uploadDir = isVercel ? '/tmp/uploads' : path.join(__dirname, '..', '..', 'public', 'uploads');

// Ensure upload directories exist (skip on Vercel read-only filesystem — use /tmp)
if (!isVercel) {
    const directories = [
        'images',
        'staff',
        'news',
        'gallery',
        'gallery-sections',
        'gallery-sections/team',
        'gallery-sections/academy',
        'gallery-sections/interiors',
        'section-backgrounds',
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

// Storage configuration — use memory storage on Vercel (no writable disk)
const storage = isVercel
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

// Helper to get public URL for uploaded file
export const getFileUrl = (filename, category = 'images') => {
    if (category.startsWith('procedures')) {
        // Check if it's in a subdirectory (e.g. procedures/face-lift)
        const procPath = category === 'procedures' ? '' : category.replace('procedures/', '') + '/';
        return `/media/procedures/${procPath}${filename}`;
    }
    return `/uploads/${category}/${filename}`;
};

// Helper to move file from temp to category folder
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

// Helper to delete file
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
