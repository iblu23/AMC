import sharp from 'sharp';
import { readdir, stat, rename } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Aggressive quality settings for maximum compression
const QUALITY = {
    jpeg: 85,
    png: 9,
    webp: 80,
};

// Directories to process (excluding node_modules, .git, dist, venv)
const EXCLUDE_DIRS = ['node_modules', '.git', 'dist', 'venv', '.husky'];

// Track optimization statistics
const stats = {
    totalFiles: 0,
    totalOriginalSize: 0,
    totalOptimizedSize: 0,
    errors: 0,
};

async function shouldProcessDirectory(dirName) {
    return !EXCLUDE_DIRS.some((excluded) => dirName.includes(excluded));
}

async function optimizeImage(filePath) {
    try {
        const originalStats = await stat(filePath);
        const originalSize = originalStats.size;
        const ext = path.extname(filePath).toLowerCase();

        // Skip if file is already very small (< 10KB)
        if (originalSize < 10240) {
            console.log(
                `⏭️  Skipping ${path.basename(filePath)} (already small: ${(originalSize / 1024).toFixed(2)}KB)`
            );
            return;
        }

        const tempPath = filePath + '.tmp';
        const image = sharp(filePath);
        const metadata = await image.metadata();

        console.log(
            `📸 Processing: ${path.basename(filePath)} (${(originalSize / 1024).toFixed(2)}KB, ${metadata.width}x${metadata.height})`
        );

        // Optimize based on file type
        if (ext === '.jpg' || ext === '.jpeg') {
            await image
                .jpeg({
                    quality: QUALITY.jpeg,
                    progressive: true,
                    mozjpeg: true,
                })
                .toFile(tempPath);
        } else if (ext === '.png') {
            // For PNG, convert to WebP if it's a photo-like image, otherwise optimize PNG
            if (metadata.hasAlpha) {
                // Keep PNG for transparency
                await image
                    .png({
                        compressionLevel: QUALITY.png,
                        palette: true,
                        quality: 85,
                        effort: 10,
                    })
                    .toFile(tempPath);
            } else {
                // Convert to WebP for better compression
                const webpPath = filePath.replace(/\.png$/i, '.webp');
                await image
                    .webp({
                        quality: QUALITY.webp,
                        effort: 6,
                    })
                    .toFile(webpPath);

                const webpStats = await stat(webpPath);
                console.log(`   Converted to WebP: ${(webpStats.size / 1024).toFixed(2)}KB`);

                // If WebP is smaller, use it; otherwise keep optimized PNG
                if (webpStats.size < originalSize * 0.8) {
                    await rename(webpPath, tempPath);
                    // Update file extension in the temp path
                    const newPath = filePath.replace(/\.png$/i, '.webp');
                    await rename(tempPath, newPath);
                    console.log(`✅ Converted ${path.basename(filePath)} to WebP`);
                    stats.totalOptimizedSize += webpStats.size;
                    stats.totalOriginalSize += originalSize;
                    stats.totalFiles++;
                    return;
                } else {
                    // Remove WebP, optimize PNG instead
                    await rename(webpPath, tempPath);
                    await image
                        .png({
                            compressionLevel: QUALITY.png,
                            palette: true,
                            quality: 85,
                            effort: 10,
                        })
                        .toFile(tempPath);
                }
            }
        } else if (ext === '.webp') {
            await image
                .webp({
                    quality: QUALITY.webp,
                    effort: 6,
                })
                .toFile(tempPath);
        } else {
            // Skip other formats
            return;
        }

        const optimizedStats = await stat(tempPath);
        const optimizedSize = optimizedStats.size;
        const savings = ((originalSize - optimizedSize) / originalSize) * 100;

        if (optimizedSize < originalSize) {
            // Replace original with optimized version
            await rename(tempPath, filePath);
            console.log(
                `✅ Optimized: ${(originalSize / 1024).toFixed(2)}KB → ${(optimizedSize / 1024).toFixed(2)}KB (${savings.toFixed(1)}% smaller)`
            );

            stats.totalFiles++;
            stats.totalOriginalSize += originalSize;
            stats.totalOptimizedSize += optimizedSize;
        } else {
            // Keep original if optimized version is larger
            await rename(tempPath, filePath);
            console.log("⚠️  Kept original (optimization didn't reduce size)");
        }
    } catch (error) {
        console.error(`❌ Error optimizing ${path.basename(filePath)}:`, error.message);
        stats.errors++;
    }
}

async function processDirectory(dirPath) {
    try {
        const files = await readdir(dirPath, { withFileTypes: true });

        for (const file of files) {
            const fullPath = path.join(dirPath, file.name);

            if (file.isDirectory()) {
                if (await shouldProcessDirectory(file.name)) {
                    await processDirectory(fullPath);
                }
                continue;
            }

            const ext = path.extname(file.name).toLowerCase();
            if (/\.(jpg|jpeg|png|webp)$/i.test(ext)) {
                await optimizeImage(fullPath);
            }
        }
    } catch (error) {
        console.error(`Error processing directory ${dirPath}:`, error.message);
    }
}

async function main() {
    console.log('🚀 Starting aggressive image optimization...\n');
    console.log('Quality settings:', QUALITY);
    console.log('This will optimize images IN-PLACE (replacing originals)\n');

    const projectRoot = path.join(__dirname, '..');
    await processDirectory(projectRoot);

    console.log('\n' + '='.repeat(60));
    console.log('📊 OPTIMIZATION SUMMARY');
    console.log('='.repeat(60));
    console.log(`Total files processed: ${stats.totalFiles}`);
    console.log(`Original total size: ${(stats.totalOriginalSize / 1024 / 1024).toFixed(2)}MB`);
    console.log(`Optimized total size: ${(stats.totalOptimizedSize / 1024 / 1024).toFixed(2)}MB`);

    if (stats.totalOriginalSize > 0) {
        const totalSavings =
            ((stats.totalOriginalSize - stats.totalOptimizedSize) / stats.totalOriginalSize) * 100;
        const savedMB = (stats.totalOriginalSize - stats.totalOptimizedSize) / 1024 / 1024;
        console.log(`Total savings: ${savedMB.toFixed(2)}MB (${totalSavings.toFixed(1)}%)`);
    }

    if (stats.errors > 0) {
        console.log(`\n⚠️  Errors encountered: ${stats.errors}`);
    }

    console.log('\n✅ Optimization complete!');
}

main().catch(console.error);
