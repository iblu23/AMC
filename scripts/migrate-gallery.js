import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import db from '../server/config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const galleryDir = path.join(__dirname, '../public/Gallery');

async function migrateGallery() {
  try {
    console.log('Starting gallery migration...');
    
    // Get all image files in the Gallery directory
    const files = fs.readdirSync(galleryDir).filter(file => 
      /\.(jpg|jpeg|png|gif|webp)$/i.test(file)
    );
    
    console.log(`Found ${files.length} images to migrate`);
    
    for (const file of files) {
      const filePath = path.join(galleryDir, file);
      const stats = fs.statSync(filePath);
      
      // Get image dimensions (basic implementation)
      let width = null;
      let height = null;
      
      try {
        // For a more robust solution, you'd use a library like 'image-size'
        // For now, we'll set them to null
        width = null;
        height = null;
      } catch (e) {
        // Ignore dimension errors
      }
      
      // Insert into database
      const result = db.prepare(`
        INSERT INTO images (filename, original_name, url, alt_text, category, size, mime_type, width, height)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        file,
        file,
        `/uploads/gallery/${file}`,
        null, // alt_text
        'gallery',
        stats.size,
        `image/${path.extname(file).slice(1)}`,
        width,
        height
      );
      
      console.log(`✓ Migrated: ${file} (ID: ${result.lastInsertRowid})`);
    }
    
    console.log('Gallery migration completed successfully!');
    
    // Copy files to uploads directory
    const uploadsDir = path.join(__dirname, '../public/uploads/gallery');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    for (const file of files) {
      const srcPath = path.join(galleryDir, file);
      const destPath = path.join(uploadsDir, file);
      
      if (!fs.existsSync(destPath)) {
        fs.copyFileSync(srcPath, destPath);
        console.log(`✓ Copied: ${file}`);
      }
    }
    
    console.log('Files copied to uploads/gallery directory');
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrateGallery();
