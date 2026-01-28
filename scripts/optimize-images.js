import sharp from 'sharp';
import { readdir, stat } from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const QUALITY = { webp: 80, avif: 65, jpeg: 85 };
const DIRECTORIES = ['Gallery', 'news', 'public/images'];

async function optimizeImage(inputPath, baseName, dir) {
  try {
    const stats = await stat(inputPath);
    const sizeMB = (stats.size / 1024 / 1024).toFixed(2);
    
    console.log(`Processing: ${baseName} (${sizeMB}MB)`);
    
    // Generate WebP
    await sharp(inputPath)
      .webp({ quality: QUALITY.webp })
      .toFile(path.join(dir, `${baseName}.webp`));
    
    // Generate AVIF
    await sharp(inputPath)
      .avif({ quality: QUALITY.avif })
      .toFile(path.join(dir, `${baseName}.avif`));
    
    // Optimize original JPEG/PNG
    const ext = path.extname(inputPath).toLowerCase();
    if (ext === '.jpg' || ext === '.jpeg') {
      await sharp(inputPath)
        .jpeg({ quality: QUALITY.jpeg, progressive: true, mozjpeg: true })
        .toFile(path.join(dir, `${baseName}-optimized.jpg`));
    } else if (ext === '.png') {
      await sharp(inputPath)
        .png({ quality: QUALITY.jpeg, compressionLevel: 9 })
        .toFile(path.join(dir, `${baseName}-optimized.png`));
    }
    
    console.log(`✓ Optimized ${baseName}`);
  } catch (error) {
    console.error(`✗ Error optimizing ${baseName}:`, error.message);
  }
}

async function optimizeDirectory(dirPath) {
  try {
    const files = await readdir(dirPath);
    let processed = 0;
    
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (!/\.(jpg|jpeg|png)$/i.test(ext)) continue;
      if (file.includes('-optimized')) continue; // Skip already optimized files
      
      const inputPath = path.join(dirPath, file);
      const baseName = file.replace(/\.(jpg|jpeg|png)$/i, '');
      
      await optimizeImage(inputPath, baseName, dirPath);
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
  
  let totalProcessed = 0;
  
  for (const dir of DIRECTORIES) {
    const fullPath = path.join(__dirname, '..', dir);
    console.log(`\n📁 Processing directory: ${dir}`);
    
    try {
      await stat(fullPath);
      const count = await optimizeDirectory(fullPath);
      totalProcessed += count;
      console.log(`   Processed ${count} images`);
    } catch (error) {
      console.log(`   Directory not found or inaccessible: ${dir}`);
    }
  }
  
  console.log(`\n✅ Complete! Optimized ${totalProcessed} images total.`);
  console.log('\nNext steps:');
  console.log('1. Review the optimized images');
  console.log('2. Replace original files with optimized versions if satisfied');
  console.log('3. Delete -optimized suffix files after verification');
}

main().catch(console.error);
