import sharp from 'sharp';
import { readdir, stat, mkdir } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Quality settings - balanced for web performance
const QUALITY = { webp: 75, avif: 60, jpeg: 80 };

// Max dimensions for responsive images
const MAX_WIDTHS = [320, 640, 960, 1280, 1920];

// Directories to process
const DIRECTORIES = ['public/images'];

// Output directory for optimized images
const OUTPUT_DIR = 'public/images/optimized';

async function optimizeImage(inputPath, baseName, outputDir) {
    try {
        const stats = await stat(inputPath);
        const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
        const image = sharp(inputPath);
        const metadata = await image.metadata();

        console.log(`Processing: ${baseName} (${sizeMB}MB, ${metadata.width}x${metadata.height})`);

        // Ensure output directory exists
        await mkdir(outputDir, { recursive: true });

        // Generate responsive sizes
        for (const width of MAX_WIDTHS) {
            if (metadata.width && width > metadata.width) continue;

            const suffix = `-${width}w`;

            // WebP version
            await sharp(inputPath)
                .resize(width, null, { withoutEnlargement: true })
                .webp({ quality: QUALITY.webp, effort: 6 })
                .toFile(path.join(outputDir, `${baseName}${suffix}.webp`));

            // AVIF version (best compression)
            await sharp(inputPath)
                .resize(width, null, { withoutEnlargement: true })
                .avif({ quality: QUALITY.avif, effort: 6 })
                .toFile(path.join(outputDir, `${baseName}${suffix}.avif`));
        }

        // Generate single optimized fallback
        const ext = path.extname(inputPath).toLowerCase();
        if (ext === '.jpg' || ext === '.jpeg') {
            await sharp(inputPath)
                .resize(1920, null, { withoutEnlargement: true })
                .jpeg({ quality: QUALITY.jpeg, progressive: true, mozjpeg: true })
                .toFile(path.join(outputDir, `${baseName}.jpg`));
        } else if (ext === '.png') {
            await sharp(inputPath)
                .resize(1920, null, { withoutEnlargement: true })
                .png({ compressionLevel: 9, palette: true })
                .toFile(path.join(outputDir, `${baseName}.png`));
        }

        // Calculate savings
        const webpStats = await stat(path.join(outputDir, `${baseName}-1280w.webp`)).catch(
            () => null
        );
        if (webpStats) {
            const savings = (((stats.size - webpStats.size) / stats.size) * 100).toFixed(1);
            console.log(`✓ ${baseName}: ${savings}% smaller (WebP 1280w)`);
        } else {
            console.log(`✓ Optimized ${baseName}`);
        }
    } catch (error) {
        console.error(`✗ Error optimizing ${baseName}:`, error.message);
    }
}

async function optimizeDirectory(dirPath, outputDir) {
    try {
        const files = await readdir(dirPath, { withFileTypes: true });
        let processed = 0;

        for (const file of files) {
            // Recursively process subdirectories
            if (file.isDirectory()) {
                const subDir = path.join(dirPath, file.name);
                const subOutput = path.join(outputDir, file.name);
                processed += await optimizeDirectory(subDir, subOutput);
                continue;
            }

            const ext = path.extname(file.name).toLowerCase();
            if (!/\.(jpg|jpeg|png)$/i.test(ext)) continue;
            if (file.name.includes('-optimized') || file.name.includes('-w.')) continue;

            const inputPath = path.join(dirPath, file.name);
            const baseName = file.name.replace(/\.(jpg|jpeg|png)$/i, '');

            await optimizeImage(inputPath, baseName, outputDir);
            processed++;
        }

        return processed;
    } catch (error) {
        console.error(`Error processing directory ${dirPath}:`, error.message);
        return 0;
    }
}

async function main() {
    console.log('🖼️  Starting image optimization...\n');
    console.log('Quality settings:', QUALITY);
    console.log('Responsive widths:', MAX_WIDTHS);

    let totalProcessed = 0;
    const outputPath = path.join(__dirname, '..', OUTPUT_DIR);

    for (const dir of DIRECTORIES) {
        const fullPath = path.join(__dirname, '..', dir);
        console.log(`\n📁 Processing directory: ${dir}`);

        try {
            await stat(fullPath);
            const count = await optimizeDirectory(fullPath, outputPath);
            totalProcessed += count;
            console.log(`   Processed ${count} images`);
        } catch (error) {
            console.log(`   Directory not found or inaccessible: ${dir}`);
        }
    }

    console.log(`\n✅ Complete! Optimized ${totalProcessed} images total.`);
    console.log(`\nOutput directory: ${OUTPUT_DIR}`);
    console.log('\nGenerated formats:');
    console.log('  - AVIF (best compression, modern browsers)');
    console.log('  - WebP (good compression, wide support)');
    console.log('  - Original format (fallback)');
    console.log('\nResponsive sizes: 320w, 640w, 960w, 1280w, 1920w');
}

main().catch(console.error);
