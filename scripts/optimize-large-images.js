import sharp from 'sharp';
import { stat, rename } from 'fs/promises';

// Target files that are still large
const largeFiles = [
    '/home/iblu/AMC-WEBSITE-VISION/3DMEDICALICONS/3D Icons by Aleksandar Stanic/Cover.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/grid-image/image-01.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/grid-image/image-01.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/carousel/carousel-01.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/carousel/carousel-04.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/procedures/general.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/procedures/general.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/carousel/carousel-02.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/procedures/breasts_v.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/procedures/aesthetic.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/procedures/breasts_v.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/procedures/aesthetic.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/procedures/breasts.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/procedures/breasts.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/procedures/face_v.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/procedures/body_v.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/procedures/face_v.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/procedures/body_v.png',
    '/home/iblu/AMC-WEBSITE-VISION/public/images/grid-image/image-03.png',
    '/home/iblu/AMC-WEBSITE-VISION/dist/images/grid-image/image-03.png',
];

async function aggressiveOptimize(filePath) {
    try {
        const originalStats = await stat(filePath);
        const originalSize = originalStats.size;

        console.log(`\n📸 Processing: ${filePath}`);
        console.log(`   Original size: ${(originalSize / 1024).toFixed(2)}KB`);

        const tempPath = filePath + '.tmp';
        const image = sharp(filePath);
        const metadata = await image.metadata();

        console.log(`   Dimensions: ${metadata.width}x${metadata.height}`);

        // Try WebP with aggressive compression
        await image
            .webp({
                quality: 75,
                effort: 6,
                smartSubsample: true,
            })
            .toFile(tempPath);

        const optimizedStats = await stat(tempPath);
        const optimizedSize = optimizedStats.size;
        const savings = ((originalSize - optimizedSize) / originalSize) * 100;

        console.log(
            `   WebP size: ${(optimizedSize / 1024).toFixed(2)}KB (${savings.toFixed(1)}% smaller)`
        );

        if (optimizedSize < originalSize) {
            // Replace with WebP
            const webpPath = filePath.replace(/\.png$/i, '.webp');
            await rename(tempPath, webpPath);
            console.log(`✅ Converted to WebP: ${webpPath}`);
            return {
                original: originalSize,
                optimized: optimizedSize,
                saved: originalSize - optimizedSize,
            };
        } else {
            // Try PNG optimization instead
            await image
                .png({
                    compressionLevel: 9,
                    quality: 80,
                    effort: 10,
                    palette: true,
                })
                .toFile(tempPath);

            const pngStats = await stat(tempPath);
            const pngSize = pngStats.size;
            const pngSavings = ((originalSize - pngSize) / originalSize) * 100;

            console.log(
                `   Optimized PNG size: ${(pngSize / 1024).toFixed(2)}KB (${pngSavings.toFixed(1)}% smaller)`
            );

            if (pngSize < originalSize) {
                await rename(tempPath, filePath);
                console.log('✅ Optimized PNG in place');
                return {
                    original: originalSize,
                    optimized: pngSize,
                    saved: originalSize - pngSize,
                };
            }
        }

        return { original: originalSize, optimized: originalSize, saved: 0 };
    } catch (error) {
        console.error(`❌ Error: ${error.message}`);
        return { original: 0, optimized: 0, saved: 0 };
    }
}

async function main() {
    console.log('🚀 Aggressive optimization for large files...\n');

    let totalOriginal = 0;
    let totalOptimized = 0;
    let totalSaved = 0;
    let processed = 0;

    for (const file of largeFiles) {
        const result = await aggressiveOptimize(file);
        totalOriginal += result.original;
        totalOptimized += result.optimized;
        totalSaved += result.saved;
        if (result.saved > 0) processed++;
    }

    console.log('\n' + '='.repeat(60));
    console.log('📊 SUMMARY');
    console.log('='.repeat(60));
    console.log(`Files processed: ${processed}/${largeFiles.length}`);
    console.log(`Total original: ${(totalOriginal / 1024 / 1024).toFixed(2)}MB`);
    console.log(`Total optimized: ${(totalOptimized / 1024 / 1024).toFixed(2)}MB`);
    console.log(`Total saved: ${(totalSaved / 1024 / 1024).toFixed(2)}MB`);
    if (totalOriginal > 0) {
        console.log(`Reduction: ${((totalSaved / totalOriginal) * 100).toFixed(1)}%`);
    }
    console.log('\n✅ Complete!');
}

main().catch(console.error);
