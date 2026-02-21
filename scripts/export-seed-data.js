#!/usr/bin/env node

/**
 * Export current database state to content-seed.json
 *
 * This script connects to the production/local database and exports all content
 * that should be seeded on fresh deployments. Run this after making changes in
 * the admin dashboard to update the seed data.
 *
 * Usage:
 *   npm run export:seed              # Export from local DB
 *   npm run export:seed:production   # Export from production DB (requires DATABASE_URL)
 */

import pg from 'pg';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
dotenv.config({ path: path.join(__dirname, '..', '.env') });

// Configure Neon WebSocket
neonConfig.webSocketConstructor = ws;

const DATABASE_URL =
    process.env.DATABASE_URL ||
    process.env.data_DATABASE_URL ||
    process.env.POSTGRES_URL ||
    process.env.data_POSTGRES_URL;

const connectionConfig = DATABASE_URL
    ? {
          connectionString: DATABASE_URL,
          ssl:
              process.env.DB_SSL === 'false'
                  ? false
                  : DATABASE_URL.includes('localhost') || DATABASE_URL.includes('127.0.0.1')
                    ? false
                    : { rejectUnauthorized: false },
      }
    : {
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432'),
          database: process.env.DB_NAME || 'amc',
          user: process.env.DB_USER || 'postgres',
          password: process.env.DB_PASSWORD || 'postgres',
          ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      };

const Pool = process.env.VERCEL ? NeonPool : pg.Pool;
const pool = new Pool(connectionConfig);

console.log('🔄 Connecting to database...');
console.log(
    `   Source: ${DATABASE_URL ? '(DATABASE_URL)' : `${connectionConfig.host}:${connectionConfig.port}/${connectionConfig.database}`}`
);

async function exportSeedData() {
    const client = await pool.connect();
    const seedData = {};

    try {
        console.log('✅ Connected to database\n');

        // Export staff
        console.log('📋 Exporting staff...');
        const staffResult = await client.query(`
            SELECT id, name, title, specialization, bio, image_url, email, phone,
                   order_index, is_active, consultation_status, consultation_duration_minutes,
                   created_at, updated_at
            FROM staff
            WHERE is_active = 1
            ORDER BY order_index, id
        `);
        seedData.staff = staffResult.rows;
        console.log(`   ✓ Exported ${staffResult.rows.length} staff members`);

        // Export procedures
        console.log('📋 Exporting procedures...');
        const proceduresResult = await client.query(`
            SELECT id, name, slug, category, subcategory, description, requirements,
                   price, price_text, duration_minutes, image_url, staff_ids, service_id,
                   is_active, is_featured, created_at, updated_at
            FROM procedures
            WHERE is_active = 1
            ORDER BY category, order_index, id
        `);
        seedData.procedures = proceduresResult.rows;
        console.log(`   ✓ Exported ${proceduresResult.rows.length} procedures`);

        // Export news
        console.log('📋 Exporting news...');
        const newsResult = await client.query(`
            SELECT id, title, slug, excerpt, content, image_url, author_id,
                   is_published, published_at, created_at, updated_at
            FROM news
            WHERE is_published = 1
            ORDER BY published_at DESC, id
        `);
        seedData.news = newsResult.rows;
        console.log(`   ✓ Exported ${newsResult.rows.length} news articles`);

        // Export staff_procedures (many-to-many relationship)
        console.log('📋 Exporting staff-procedure relationships...');
        const staffProceduresResult = await client.query(`
            SELECT id, staff_id, procedure_id, created_at
            FROM staff_procedures
            ORDER BY staff_id, procedure_id
        `);
        seedData.staff_procedures = staffProceduresResult.rows;
        console.log(`   ✓ Exported ${staffProceduresResult.rows.length} relationships`);

        // Export staff_calendar
        console.log('📋 Exporting staff calendar...');
        const staffCalendarResult = await client.query(`
            SELECT id, staff_id, day_of_week, start_time, end_time, is_recurring, created_at
            FROM staff_calendar
            ORDER BY staff_id, day_of_week, start_time
        `);
        seedData.staff_calendar = staffCalendarResult.rows;
        console.log(`   ✓ Exported ${staffCalendarResult.rows.length} calendar entries`);

        // Export gallery_section_photos
        console.log('📋 Exporting gallery photos...');
        const galleryPhotosResult = await client.query(`
            SELECT id, section_key, filename, original_name, url, alt_text, order_index,
                   size, mime_type, width, height, created_at
            FROM gallery_section_photos
            ORDER BY section_key, order_index, id
        `);
        seedData.gallery_section_photos = galleryPhotosResult.rows;
        console.log(`   ✓ Exported ${galleryPhotosResult.rows.length} gallery photos`);

        // Export section_backgrounds
        console.log('📋 Exporting section backgrounds...');
        const sectionBackgroundsResult = await client.query(`
            SELECT id, page_key, filename, original_name, url, size, mime_type, width, height,
                   created_at, updated_at
            FROM section_backgrounds
            ORDER BY page_key
        `);
        seedData.section_backgrounds = sectionBackgroundsResult.rows;
        console.log(`   ✓ Exported ${sectionBackgroundsResult.rows.length} section backgrounds`);

        // Export patients (anonymized for seed data)
        console.log('📋 Exporting patients (anonymized)...');
        const patientsResult = await client.query(`
            SELECT id, first_name, last_name, email, phone, date_of_birth, pesel,
                   address, medical_history, notes, is_active, created_at, updated_at
            FROM patients
            WHERE is_active = 1
            LIMIT 5
        `);
        // Anonymize patient data for seed
        seedData.patients = patientsResult.rows.map((p, idx) => ({
            ...p,
            first_name: `Patient${idx + 1}`,
            last_name: 'Demo',
            email: `patient${idx + 1}@example.com`,
            phone: `+48 91 000 ${String(idx + 1).padStart(4, '0')}`,
            pesel: null,
            medical_history: 'Demo medical history',
            notes: 'Demo patient record',
        }));
        console.log(`   ✓ Exported ${patientsResult.rows.length} anonymized patients`);

        // Export procedure_steps
        console.log('📋 Exporting procedure steps...');
        const procedureStepsResult = await client.query(`
            SELECT id, procedure_id, order_index, title, instructions, image_id,
                   created_at, updated_at
            FROM procedure_steps
            ORDER BY procedure_id, order_index
        `);
        seedData.procedure_steps = procedureStepsResult.rows;
        console.log(`   ✓ Exported ${procedureStepsResult.rows.length} procedure steps`);

        // Export testimonials
        console.log('📋 Exporting testimonials...');
        const testimonialsResult = await client.query(`
            SELECT id, author, content, rating, source, external_id, procedure_name,
                   is_visible, order_index, review_date, created_at, updated_at
            FROM testimonials
            WHERE is_visible = 1
            ORDER BY order_index, id
        `);
        seedData.testimonials = testimonialsResult.rows;
        console.log(`   ✓ Exported ${testimonialsResult.rows.length} testimonials`);

        // Export staff_certifications
        console.log('📋 Exporting staff certifications...');
        const certificationsResult = await client.query(`
            SELECT id, staff_id, name, institution, year, order_index, is_active,
                   created_at, updated_at
            FROM staff_certifications
            WHERE is_active = 1
            ORDER BY staff_id, order_index
        `);
        seedData.staff_certifications = certificationsResult.rows;
        console.log(`   ✓ Exported ${certificationsResult.rows.length} certifications`);

        // Export content_translations
        console.log('📋 Exporting content translations...');
        const translationsResult = await client.query(`
            SELECT id, entity_type, entity_id, field_name, lang, value, auto_translated,
                   created_at, updated_at
            FROM content_translations
            ORDER BY entity_type, entity_id, field_name, lang
        `);
        seedData.content_translations = translationsResult.rows;
        console.log(`   ✓ Exported ${translationsResult.rows.length} translations`);

        // Write to file
        const outputPath = path.join(__dirname, '..', 'server', 'data', 'content-seed.json');
        const outputDir = path.dirname(outputPath);

        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir, { recursive: true });
        }

        fs.writeFileSync(outputPath, JSON.stringify(seedData, null, 2), 'utf-8');

        console.log('\n✅ Seed data exported successfully!');
        console.log(`   Output: ${outputPath}`);
        console.log(
            `   Total records: ${Object.values(seedData).reduce((sum, arr) => sum + arr.length, 0)}`
        );
        console.log('\n📊 Summary:');
        Object.entries(seedData).forEach(([table, rows]) => {
            console.log(`   ${table.padEnd(30)} ${rows.length} records`);
        });

        // Generate metadata
        const metadata = {
            exported_at: new Date().toISOString(),
            exported_from: DATABASE_URL ? 'production' : 'local',
            total_records: Object.values(seedData).reduce((sum, arr) => sum + arr.length, 0),
            tables: Object.keys(seedData),
        };

        const metadataPath = path.join(__dirname, '..', 'server', 'data', 'seed-metadata.json');
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2), 'utf-8');
        console.log(`\n📝 Metadata saved to: ${metadataPath}`);
    } catch (error) {
        console.error('❌ Export failed:', error.message);
        console.error(error.stack);
        process.exit(1);
    } finally {
        client.release();
        await pool.end();
    }
}

// Run export
exportSeedData().then(() => {
    console.log('\n✨ Export complete!');
    process.exit(0);
});
