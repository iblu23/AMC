import pg from 'pg';
import { Pool as NeonPool, neonConfig } from '@neondatabase/serverless';
import ws from 'ws';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure environment variables are loaded even if callers import before running dotenv
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });

// Neon serverless driver requires a WebSocket constructor in Node.js runtimes.
// Static import ensures Vercel's bundler (nft) always includes ws in the bundle.
// Setting this unconditionally is harmless — it's only used when NeonPool is active.
neonConfig.webSocketConstructor = ws;

// Connection pool setup logic below

// PostgreSQL connection configuration
// Use DATABASE_URL env var (standard for Heroku, Railway, Render, etc.)
// Neon's Vercel integration prefixes vars with "data_" — fall back to that.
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

// Serverless-optimised pool: keep connections low & timeouts generous for Neon cold starts
const isVercel = !!process.env.VERCEL;

const pool = new Pool({
    ...connectionConfig,
    max: isVercel ? 1 : 20,
    idleTimeoutMillis: isVercel ? 5000 : 30000,
    connectionTimeoutMillis: isVercel ? 10000 : 5000,
});

pool.on('connect', () => {
    console.log('PostgreSQL client connected');
});

pool.on('error', (err) => {
    console.error('Unexpected PostgreSQL pool error:', err);
});

console.log(
    `PostgreSQL connecting to: ${DATABASE_URL ? '(DATABASE_URL)' : `${connectionConfig.host}:${connectionConfig.port}/${connectionConfig.database}`}`
);

/**
 * Check if the database schema has already been initialized by probing for
 * a well-known table.  Returns true if the schema exists.
 */
async function isSchemaReady(client) {
    try {
        const res = await client.query(
            `SELECT EXISTS (
                SELECT FROM information_schema.tables
                WHERE table_schema = 'public' AND table_name = 'staff'
            ) AS ready`
        );
        return res.rows[0]?.ready === true;
    } catch {
        return false;
    }
}

/**
 * Initialize database schema
 */
export async function initializeDatabase() {
    console.log('🔄 Starting database initialization...');
    console.log('Environment:', process.env.VERCEL ? 'Vercel' : 'Local');
    console.log('DATABASE_URL configured:', !!DATABASE_URL);

    let client;
    try {
        client = await pool.connect();
        console.log('✅ Database connection established');
    } catch (connErr) {
        console.error('❌ Database connection failed:', connErr.message);
        console.error('Connection details:', {
            hasUrl: !!DATABASE_URL,
            host: connectionConfig.host || 'from URL',
            port: connectionConfig.port || 'from URL',
            database: connectionConfig.database || 'from URL',
        });
        throw new Error(`Database connection failed: ${connErr.message}`);
    }

    try {
        await client.query('BEGIN');
        const schemaExists = await isSchemaReady(client);

        if (schemaExists) {
            console.log('✅ Database schema ready — running idempotent migrations...');

            // Idempotent migrations for tables added after initial deployment
            await client.query(`
                CREATE TABLE IF NOT EXISTS procedure_categories (
                    id SERIAL PRIMARY KEY,
                    name TEXT UNIQUE NOT NULL,
                    slug TEXT UNIQUE NOT NULL,
                    description TEXT,
                    icon_url TEXT,
                    background_image_url TEXT,
                    order_index INTEGER DEFAULT 0,
                    is_active INTEGER DEFAULT 1,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );
                CREATE INDEX IF NOT EXISTS idx_procedure_categories_slug ON procedure_categories(slug);
                CREATE INDEX IF NOT EXISTS idx_procedure_categories_active ON procedure_categories(is_active);
            `);

            await client.query('COMMIT');
            console.log('✅ Migrations complete');
            return;
        }

        console.log('🔨 Running initial schema creation...');
        await client.query(`
      -- Staff table
      CREATE TABLE IF NOT EXISTS staff (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        title TEXT NOT NULL,
        specialization TEXT,
        bio TEXT,
        image_url TEXT,
        email TEXT,
        phone TEXT,
        order_index INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        consultation_status TEXT DEFAULT 'available' CHECK(consultation_status IN ('available', 'unavailable')),
        consultation_duration_minutes INTEGER DEFAULT 30,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- News/Articles table
      CREATE TABLE IF NOT EXISTS news (
        id SERIAL PRIMARY KEY,
        title TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        excerpt TEXT,
        content TEXT NOT NULL,
        image_url TEXT,
        author_id INTEGER REFERENCES staff(id),
        is_published INTEGER DEFAULT 0,
        published_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Images/Gallery table
      CREATE TABLE IF NOT EXISTS images (
        id SERIAL PRIMARY KEY,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        url TEXT NOT NULL,
        alt_text TEXT,
        category TEXT,
        size INTEGER,
        mime_type TEXT,
        width INTEGER,
        height INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Services/Procedures table
      CREATE TABLE IF NOT EXISTS services (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT,
        duration_minutes INTEGER DEFAULT 60,
        price REAL NOT NULL,
        category TEXT,
        image_url TEXT,
        is_active INTEGER DEFAULT 1,
        requires_consultation INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Bookings table
      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        booking_reference TEXT UNIQUE NOT NULL,
        service_id INTEGER REFERENCES services(id),
        staff_id INTEGER REFERENCES staff(id),
        customer_name TEXT NOT NULL,
        customer_email TEXT NOT NULL,
        customer_phone TEXT NOT NULL,
        booking_date DATE NOT NULL,
        booking_time TIME NOT NULL,
        duration_minutes INTEGER NOT NULL,
        notes TEXT,
        status TEXT DEFAULT 'pending',
        payment_status TEXT DEFAULT 'unpaid',
        payment_intent_id TEXT,
        amount REAL NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Payments table
      CREATE TABLE IF NOT EXISTS payments (
        id SERIAL PRIMARY KEY,
        booking_id INTEGER NOT NULL REFERENCES bookings(id),
        stripe_payment_intent_id TEXT UNIQUE,
        stripe_charge_id TEXT,
        amount REAL NOT NULL,
        currency TEXT DEFAULT 'pln',
        status TEXT DEFAULT 'pending',
        payment_method TEXT,
        receipt_url TEXT,
        refund_id TEXT,
        refund_amount REAL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Available time slots table (legacy - kept for compatibility)
      CREATE TABLE IF NOT EXISTS time_slots (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER REFERENCES staff(id),
        day_of_week INTEGER NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        is_available INTEGER DEFAULT 1
      );

      -- Blocked dates (holidays, vacations) - legacy
      CREATE TABLE IF NOT EXISTS blocked_dates (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER REFERENCES staff(id),
        blocked_date DATE NOT NULL,
        reason TEXT
      );

      -- Staff calendar availability (recurring weekly schedule)
      CREATE TABLE IF NOT EXISTS staff_calendar (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
        day_of_week INTEGER NOT NULL CHECK(day_of_week >= 1 AND day_of_week <= 7),
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        is_recurring INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Staff blocked time periods (vacations, conferences, etc.)
      CREATE TABLE IF NOT EXISTS staff_blocked_times (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
        start_datetime TIMESTAMP NOT NULL,
        end_datetime TIMESTAMP NOT NULL,
        reason TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Admin users table
      CREATE TABLE IF NOT EXISTS admin_users (
        id SERIAL PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT DEFAULT 'admin',
        is_active INTEGER DEFAULT 1,
        last_login TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Procedures table (extended from services for detailed procedure management)
      CREATE TABLE IF NOT EXISTS procedures (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        category TEXT,
        subcategory TEXT,
        description TEXT,
        requirements TEXT,
        price REAL NOT NULL DEFAULT 0,
        price_text TEXT,
        duration_minutes INTEGER DEFAULT 60,
        image_url TEXT,
        staff_ids TEXT,
        service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
        is_active INTEGER DEFAULT 1,
        is_featured INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Procedure categories table
      CREATE TABLE IF NOT EXISTS procedure_categories (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        description TEXT,
        icon_url TEXT,
        background_image_url TEXT,
        order_index INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Price history tracking
      CREATE TABLE IF NOT EXISTS price_history (
        id SERIAL PRIMARY KEY,
        procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
        old_price REAL NOT NULL,
        new_price REAL NOT NULL,
        changed_by INTEGER REFERENCES admin_users(id),
        changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Staff-Procedure link table for many-to-many relationship
      CREATE TABLE IF NOT EXISTS staff_procedures (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
        procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(staff_id, procedure_id)
      );

      -- Procedure steps table (for detailed procedure editor)
      CREATE TABLE IF NOT EXISTS procedure_steps (
        id SERIAL PRIMARY KEY,
        procedure_id INTEGER NOT NULL REFERENCES procedures(id) ON DELETE CASCADE,
        order_index INTEGER NOT NULL DEFAULT 0,
        title TEXT,
        instructions TEXT,
        image_id INTEGER REFERENCES images(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Patients table
      CREATE TABLE IF NOT EXISTS patients (
        id SERIAL PRIMARY KEY,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT UNIQUE,
        phone TEXT,
        date_of_birth DATE,
        pesel TEXT,
        address TEXT,
        medical_history TEXT,
        notes TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Patient bookings table (links patients to bookings)
      CREATE TABLE IF NOT EXISTS patient_bookings (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        staff_id INTEGER REFERENCES staff(id) ON DELETE SET NULL,
        procedure_id INTEGER REFERENCES procedures(id) ON DELETE SET NULL,
        booking_date TIMESTAMP NOT NULL,
        status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no-show')),
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Patient communication log
      CREATE TABLE IF NOT EXISTS patient_communications (
        id SERIAL PRIMARY KEY,
        patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
        type TEXT NOT NULL CHECK(type IN ('email', 'sms', 'call', 'note')),
        subject TEXT,
        content TEXT NOT NULL,
        sent_by INTEGER REFERENCES admin_users(id),
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Site settings table (key-value store for font config, etc.)
      CREATE TABLE IF NOT EXISTS site_settings (
        id SERIAL PRIMARY KEY,
        setting_key TEXT UNIQUE NOT NULL,
        setting_value TEXT NOT NULL,
        updated_by INTEGER REFERENCES admin_users(id),
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Gallery sections table (Zespół, Akademia chirurgii plastycznej, Wnętrza AMC)
      CREATE TABLE IF NOT EXISTS gallery_sections (
        id SERIAL PRIMARY KEY,
        section_key TEXT UNIQUE NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        order_index INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Gallery section photos table
      CREATE TABLE IF NOT EXISTS gallery_section_photos (
        id SERIAL PRIMARY KEY,
        section_key TEXT NOT NULL REFERENCES gallery_sections(section_key) ON DELETE CASCADE,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        url TEXT NOT NULL,
        alt_text TEXT,
        order_index INTEGER DEFAULT 0,
        size INTEGER,
        mime_type TEXT,
        width INTEGER,
        height INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Section background images (one per page intro section)
      CREATE TABLE IF NOT EXISTS section_backgrounds (
        id SERIAL PRIMARY KEY,
        page_key TEXT UNIQUE NOT NULL,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        url TEXT NOT NULL,
        size INTEGER,
        mime_type TEXT,
        width INTEGER,
        height INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Hero specialties table (for the 6 specialty icons on home page)
      CREATE TABLE IF NOT EXISTS hero_specialties (
        id SERIAL PRIMARY KEY,
        label_key TEXT NOT NULL UNIQUE,
        image_url TEXT NOT NULL,
        order_index INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Chatbot conversation logs
      CREATE TABLE IF NOT EXISTS chatbot_conversations (
        id SERIAL PRIMARY KEY,
        user_message TEXT NOT NULL,
        assistant_reply TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Chatbot memory (persistent conversation memory for Gemini)
      CREATE TABLE IF NOT EXISTS chatbot_memory (
        id SERIAL PRIMARY KEY,
        session_id TEXT NOT NULL DEFAULT 'default',
        role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Specialties table (hero section specialty icons)
      CREATE TABLE IF NOT EXISTS specialties (
        id SERIAL PRIMARY KEY,
        label_key TEXT NOT NULL,
        image_url TEXT,
        panel_image_url TEXT,
        order_index INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Profiles media table (isolated photo storage, NOT linked to galleries)
      CREATE TABLE IF NOT EXISTS profiles_media (
        id SERIAL PRIMARY KEY,
        entity_type TEXT NOT NULL,
        entity_id INTEGER NOT NULL,
        media_type TEXT NOT NULL CHECK(media_type IN ('profile', 'desc')),
        url TEXT NOT NULL,
        alt_text TEXT,
        order_index INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Content translations table (multilingual content for all entities)
      CREATE TABLE IF NOT EXISTS content_translations (
        id SERIAL PRIMARY KEY,
        entity_type TEXT NOT NULL,
        entity_id INTEGER NOT NULL,
        field_name TEXT NOT NULL,
        lang TEXT NOT NULL CHECK(lang IN ('pl', 'en', 'de')),
        value TEXT NOT NULL,
        auto_translated INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(entity_type, entity_id, field_name, lang)
      );

      -- Testimonials table (patient reviews from ZnanyLekarz + manual entries)
      CREATE TABLE IF NOT EXISTS testimonials (
        id SERIAL PRIMARY KEY,
        author TEXT NOT NULL,
        content TEXT NOT NULL,
        rating INTEGER NOT NULL DEFAULT 5 CHECK(rating >= 1 AND rating <= 5),
        source TEXT NOT NULL DEFAULT 'manual' CHECK(source IN ('ZnanyLekarz', 'Google', 'manual', 'staff')),
        external_id TEXT,
        procedure_name TEXT,
        is_visible INTEGER NOT NULL DEFAULT 1,
        order_index INTEGER DEFAULT 0,
        review_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(source, external_id)
      );

      -- Staff certifications table (separate from profiles_media)
      CREATE TABLE IF NOT EXISTS staff_certifications (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        institution TEXT,
        year INTEGER,
        order_index INTEGER DEFAULT 0,
        is_active INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Certification photos table (isolated storage, NOT shared with gallery/profiles)
      CREATE TABLE IF NOT EXISTS certification_photos (
        id SERIAL PRIMARY KEY,
        staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE,
        certification_id INTEGER REFERENCES staff_certifications(id) ON DELETE CASCADE,
        filename TEXT NOT NULL,
        original_name TEXT NOT NULL,
        url TEXT NOT NULL,
        alt_text TEXT,
        order_index INTEGER DEFAULT 0,
        size INTEGER,
        mime_type TEXT,
        width INTEGER,
        height INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

        // Create indexes (separate statements for PostgreSQL)
        const indexes = [
            'CREATE INDEX IF NOT EXISTS idx_staff_calendar_staff ON staff_calendar(staff_id)',
            'CREATE INDEX IF NOT EXISTS idx_staff_calendar_day ON staff_calendar(day_of_week)',
            'CREATE INDEX IF NOT EXISTS idx_staff_blocked_times_staff ON staff_blocked_times(staff_id)',
            'CREATE INDEX IF NOT EXISTS idx_staff_blocked_times_dates ON staff_blocked_times(start_datetime, end_datetime)',
            'CREATE INDEX IF NOT EXISTS idx_procedure_steps_procedure ON procedure_steps(procedure_id)',
            'CREATE INDEX IF NOT EXISTS idx_procedure_steps_order ON procedure_steps(procedure_id, order_index)',
            'CREATE INDEX IF NOT EXISTS idx_procedures_featured ON procedures(is_featured)',
            'CREATE INDEX IF NOT EXISTS idx_site_settings_key ON site_settings(setting_key)',
            'CREATE INDEX IF NOT EXISTS idx_gallery_section_photos_section ON gallery_section_photos(section_key)',
            'CREATE INDEX IF NOT EXISTS idx_gallery_section_photos_order ON gallery_section_photos(section_key, order_index)',
            'CREATE INDEX IF NOT EXISTS idx_section_backgrounds_page ON section_backgrounds(page_key)',
            'CREATE INDEX IF NOT EXISTS idx_hero_specialties_order ON hero_specialties(order_index)',
            'CREATE INDEX IF NOT EXISTS idx_hero_specialties_active ON hero_specialties(is_active)',
            'CREATE INDEX IF NOT EXISTS idx_specialties_order ON specialties(order_index)',
            'CREATE INDEX IF NOT EXISTS idx_specialties_active ON specialties(is_active)',
            'CREATE INDEX IF NOT EXISTS idx_news_slug ON news(slug)',
            'CREATE INDEX IF NOT EXISTS idx_news_published ON news(is_published, published_at)',
            'CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date, booking_time)',
            'CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(booking_reference)',
            'CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status)',
            'CREATE INDEX IF NOT EXISTS idx_services_slug ON services(slug)',
            'CREATE INDEX IF NOT EXISTS idx_images_category ON images(category)',
            'CREATE INDEX IF NOT EXISTS idx_procedures_slug ON procedures(slug)',
            'CREATE INDEX IF NOT EXISTS idx_procedures_category ON procedures(category)',
            'CREATE INDEX IF NOT EXISTS idx_price_history_procedure ON price_history(procedure_id)',
            'CREATE INDEX IF NOT EXISTS idx_patients_email ON patients(email)',
            'CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone)',
            'CREATE INDEX IF NOT EXISTS idx_patient_bookings_patient ON patient_bookings(patient_id)',
            'CREATE INDEX IF NOT EXISTS idx_patient_bookings_date ON patient_bookings(booking_date)',
            'CREATE INDEX IF NOT EXISTS idx_patient_communications_patient ON patient_communications(patient_id)',
            'CREATE INDEX IF NOT EXISTS idx_chatbot_conversations_created ON chatbot_conversations(created_at)',
            'CREATE INDEX IF NOT EXISTS idx_chatbot_memory_session ON chatbot_memory(session_id)',
            'CREATE INDEX IF NOT EXISTS idx_chatbot_memory_created ON chatbot_memory(session_id, created_at)',
            'CREATE INDEX IF NOT EXISTS idx_profiles_media_entity ON profiles_media(entity_type, entity_id)',
            'CREATE INDEX IF NOT EXISTS idx_profiles_media_type ON profiles_media(entity_type, entity_id, media_type)',
            'CREATE INDEX IF NOT EXISTS idx_content_translations_entity ON content_translations(entity_type, entity_id)',
            'CREATE INDEX IF NOT EXISTS idx_content_translations_lang ON content_translations(entity_type, entity_id, lang)',
            'CREATE INDEX IF NOT EXISTS idx_content_translations_lookup ON content_translations(entity_type, entity_id, field_name, lang)',
            'CREATE INDEX IF NOT EXISTS idx_testimonials_visible ON testimonials(is_visible)',
            'CREATE INDEX IF NOT EXISTS idx_testimonials_source ON testimonials(source)',
            'CREATE INDEX IF NOT EXISTS idx_testimonials_order ON testimonials(order_index)',
            'CREATE INDEX IF NOT EXISTS idx_testimonials_external ON testimonials(source, external_id)',
            'CREATE INDEX IF NOT EXISTS idx_staff_certifications_staff ON staff_certifications(staff_id)',
            'CREATE INDEX IF NOT EXISTS idx_staff_certifications_order ON staff_certifications(staff_id, order_index)',
            'CREATE INDEX IF NOT EXISTS idx_certification_photos_cert ON certification_photos(certification_id)',
        ];

        for (const idx of indexes) {
            await client.query(idx);
        }

        // Idempotent column migrations for existing databases
        // MUST run before indexes that depend on migrated columns
        const migrations = [
            `DO $$
            BEGIN
              IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='procedures' AND column_name='price_text') THEN
                ALTER TABLE procedures ADD COLUMN price_text TEXT;
              END IF;
            END $$;`,
            `DO $$
            BEGIN
              IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='testimonials' AND column_name='review_date') THEN
                ALTER TABLE testimonials ADD COLUMN review_date DATE;
              END IF;
            END $$;`,
            `DO $$
            BEGIN
              BEGIN
                IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='certification_photos' AND column_name='staff_id') THEN
                  ALTER TABLE certification_photos ADD COLUMN staff_id INTEGER REFERENCES staff(id) ON DELETE CASCADE;
                END IF;
              EXCEPTION WHEN OTHERS THEN
                RAISE NOTICE 'certification_photos.staff_id migration skipped: %', SQLERRM;
              END;
            END $$;`,
        ];
        for (const migration of migrations) {
            await client.query(migration);
        }

        // Post-migration indexes (depend on columns added by migrations above)
        const postMigrationIndexes = [
            'CREATE INDEX IF NOT EXISTS idx_certification_photos_staff ON certification_photos(staff_id)',
            'CREATE INDEX IF NOT EXISTS idx_certification_photos_order ON certification_photos(staff_id, order_index)',
        ];
        for (const idx of postMigrationIndexes) {
            await client.query(idx);
        }

        console.log('Database schema synchronized');

        // ── Data seeding (runs every cold start when tables are empty) ──

        // Seed default services if empty
        const servicesCount = (await client.query('SELECT COUNT(*) as count FROM services')).rows[0]
            .count;
        if (parseInt(servicesCount) === 0) {
            console.log('Seeding default services...');
            await client.query(
                'INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active) VALUES ($1, $2, $3, $4, $5, $6, 1)',
                [
                    'Bezpłatna Konsultacja',
                    'bezplatna-konsultacja',
                    'Bezpłatna konsultacja online lub telefoniczna.',
                    60,
                    0,
                    'Konsultacje',
                ]
            );
            await client.query(
                'INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active) VALUES ($1, $2, $3, $4, $5, $6, 1)',
                [
                    'Konsultacja Chirurgiczna',
                    'konsultacja-chirurgiczna',
                    'Wstępna konsultacja z chirurgiem plastycznym.',
                    30,
                    200,
                    'Konsultacje',
                ]
            );
            await client.query(
                'INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active) VALUES ($1, $2, $3, $4, $5, $6, 1)',
                [
                    'Powiększanie Piersi',
                    'powiekszanie-piersi',
                    'Zabieg powiększania piersi z użyciem implantów.',
                    120,
                    15000,
                    'Chirurgia Plastyczna',
                ]
            );
            console.log('Default services seeded');
        }

        // Seed default gallery sections if empty
        const gallerySectionsCount = (
            await client.query('SELECT COUNT(*) as count FROM gallery_sections')
        ).rows[0].count;
        if (parseInt(gallerySectionsCount) === 0) {
            console.log('Seeding default gallery sections...');
            await client.query(
                'INSERT INTO gallery_sections (section_key, title, description, order_index, is_active) VALUES ($1, $2, $3, $4, 1)',
                ['home_team', 'Zespół (Strona główna)', 'Zdjęcia zespołu na stronie głównej', 0]
            );
            await client.query(
                'INSERT INTO gallery_sections (section_key, title, description, order_index, is_active) VALUES ($1, $2, $3, $4, 1)',
                ['team', 'Zespół (Galeria)', 'Nasz zespół specjalistów w galerii', 1]
            );
            await client.query(
                'INSERT INTO gallery_sections (section_key, title, description, order_index, is_active) VALUES ($1, $2, $3, $4, 1)',
                [
                    'academy',
                    'Akademia chirurgii plastycznej',
                    'Akademia chirurgii plastycznej AMC',
                    2,
                ]
            );
            await client.query(
                'INSERT INTO gallery_sections (section_key, title, description, order_index, is_active) VALUES ($1, $2, $3, $4, 1)',
                ['interiors', 'Wnętrza AMC', 'Wnętrza Art Medical Center', 3]
            );
            await client.query(
                'INSERT INTO gallery_sections (section_key, title, description, order_index, is_active) VALUES ($1, $2, $3, $4, 1)',
                [
                    'home_featured',
                    'Galeria (Strona główna)',
                    'Wyróżniona galeria zdjęć na stronie głównej',
                    4,
                ]
            );
            await client.query(
                'INSERT INTO gallery_sections (section_key, title, description, order_index, is_active) VALUES ($1, $2, $3, $4, 1)',
                [
                    'our_center',
                    'Galeria (Nasze Centrum)',
                    'Zdjęcia prezentowane na stronie Nasze Centrum',
                    5,
                ]
            );
            console.log('Default gallery sections seeded');
        }

        // Ensure home_featured and our_center sections exist (idempotent for existing DBs)
        await client.query(
            `INSERT INTO gallery_sections (section_key, title, description, order_index, is_active)
             VALUES ($1, $2, $3, $4, 1)
             ON CONFLICT (section_key) DO NOTHING`,
            [
                'home_featured',
                'Galeria (Strona główna)',
                'Wyróżniona galeria zdjęć na stronie głównej',
                4,
            ]
        );
        await client.query(
            `INSERT INTO gallery_sections (section_key, title, description, order_index, is_active)
             VALUES ($1, $2, $3, $4, 1)
             ON CONFLICT (section_key) DO NOTHING`,
            [
                'our_center',
                'Galeria (Nasze Centrum)',
                'Zdjęcia prezentowane na stronie Nasze Centrum',
                5,
            ]
        );

        // Seed default specialties if empty
        const specialtiesCount = (await client.query('SELECT COUNT(*) as count FROM specialties'))
            .rows[0].count;
        if (parseInt(specialtiesCount) === 0) {
            console.log('Seeding default specialties...');
            const specialties = [
                [
                    'home.specialties.aestheticMedicine',
                    '/icons/aesthetic medicine.png',
                    0,
                    '/images/specialties/aesthetic-medicine.jpg',
                ],
                [
                    'home.specialties.cosmeticSurgery',
                    '/icons/cosmetic surgery.png',
                    1,
                    '/images/specialties/plastic-surgery.jpg',
                ],
                [
                    'home.specialties.generalSurgery',
                    '/icons/general surgery.png',
                    2,
                    '/images/specialties/general-surgery.jpg',
                ],
                [
                    'home.specialties.orthopedics',
                    '/icons/orthopedics.png',
                    3,
                    '/images/specialties/orthopedics.jpg',
                ],
                [
                    'home.specialties.aestheticGynecology',
                    '/icons/aesthetic gynecology.png',
                    4,
                    '/images/specialties/aesthetic-gynecology.jpg',
                ],
                [
                    'home.specialties.laryngology',
                    '/icons/laryngology.png',
                    5,
                    '/images/specialties/laryngology.jpg',
                ],
            ];
            for (const [labelKey, imageUrl, orderIdx, panelUrl] of specialties) {
                await client.query(
                    'INSERT INTO specialties (label_key, image_url, order_index, is_active, panel_image_url) VALUES ($1, $2, $3, 1, $4)',
                    [labelKey, imageUrl, orderIdx, panelUrl]
                );
            }
            console.log('Default specialties seeded');
        }

        // Seed default site settings if empty
        const siteSettingsCount = (
            await client.query('SELECT COUNT(*) as count FROM site_settings')
        ).rows[0].count;
        if (parseInt(siteSettingsCount) === 0) {
            console.log('Seeding default site settings...');
            await client.query(
                'INSERT INTO site_settings (setting_key, setting_value) VALUES ($1, $2)',
                ['font_config', JSON.stringify({})]
            );
            console.log('Default site settings seeded');
        }

        // Seed default admin user if empty (development only)
        const adminCount = (await client.query('SELECT COUNT(*) as count FROM admin_users')).rows[0]
            .count;
        if (parseInt(adminCount) === 0) {
            if (isVercel || process.env.NODE_ENV === 'production') {
                console.warn(
                    '⚠️  No admin users found. Use POST /api/auth/register to create the first admin account.'
                );
            } else {
                console.log('Seeding default admin user for development...');
                const hashedPassword = await bcrypt.hash('admin123', 10);
                await client.query(
                    'INSERT INTO admin_users (email, password_hash, name, role) VALUES ($1, $2, $3, $4)',
                    ['admin@amc.com', hashedPassword, 'Admin User', 'admin']
                );
                console.log('Default admin user seeded (dev only): admin@amc.com / admin123');
            }
        }

        // ── Content seeding from content-seed.json ──
        // Seeds staff, procedures, news, etc. when tables are empty (e.g. fresh Neon DB)
        try {
            const contentSeedPath = path.join(__dirname, '..', 'data', 'content-seed.json');
            if (fs.existsSync(contentSeedPath)) {
                const contentSeed = JSON.parse(fs.readFileSync(contentSeedPath, 'utf-8'));

                // Helper: seed a table from JSON array if it's currently empty
                async function seedTable(tableName, rows, columns) {
                    if (!rows || rows.length === 0) return;
                    const countRes = await client.query(
                        `SELECT COUNT(*) as count FROM ${tableName}`
                    );
                    if (parseInt(countRes.rows[0].count) > 0) return;

                    console.log(`Seeding ${tableName} (${rows.length} rows)...`);
                    let insertedCount = 0;
                    for (const row of rows) {
                        const missingLocalMedia = columns.some((column) => {
                            if (!['url', 'image_url', 'panel_image_url'].includes(column)) {
                                return false;
                            }

                            const rawValue = row[column];
                            if (typeof rawValue !== 'string') {
                                return false;
                            }

                            const cleanedValue = rawValue.split('?')[0];
                            if (
                                !cleanedValue.startsWith('/uploads/') &&
                                !cleanedValue.startsWith('/media/')
                            ) {
                                return false;
                            }

                            const localFilePath = path.join(
                                __dirname,
                                '..',
                                '..',
                                'public',
                                cleanedValue.replace(/^\//, '')
                            );
                            return !fs.existsSync(localFilePath);
                        });

                        if (missingLocalMedia) {
                            console.warn(
                                `Skipping ${tableName} row ${row.id ?? '(no id)'} due to missing local media file`
                            );
                            continue;
                        }

                        const vals = columns.map((c) => row[c] ?? null);
                        const placeholders = vals.map((_, i) => `$${i + 1}`).join(', ');
                        const colNames = columns.join(', ');
                        await client.query(
                            `INSERT INTO ${tableName} (${colNames}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`,
                            vals
                        );
                        insertedCount += 1;
                    }
                    // Reset serial sequence to max id
                    if (columns.includes('id')) {
                        await client.query(
                            `SELECT setval(pg_get_serial_sequence('${tableName}', 'id'), COALESCE((SELECT MAX(id) FROM ${tableName}), 1))`
                        );
                    }
                    console.log(`  ✓ ${tableName} seeded (${insertedCount} rows inserted)`);
                }

                // Seed in dependency order: staff first, then procedures, then link tables
                await seedTable('staff', contentSeed.staff, [
                    'id',
                    'name',
                    'title',
                    'specialization',
                    'bio',
                    'image_url',
                    'email',
                    'phone',
                    'order_index',
                    'is_active',
                    'consultation_status',
                    'consultation_duration_minutes',
                ]);

                await seedTable('procedures', contentSeed.procedures, [
                    'id',
                    'name',
                    'slug',
                    'category',
                    'subcategory',
                    'description',
                    'requirements',
                    'price',
                    'price_text',
                    'duration_minutes',
                    'image_url',
                    'staff_ids',
                    'service_id',
                    'is_active',
                    'is_featured',
                ]);

                await seedTable('news', contentSeed.news, [
                    'id',
                    'title',
                    'slug',
                    'excerpt',
                    'content',
                    'image_url',
                    'author_id',
                    'is_published',
                    'published_at',
                ]);

                await seedTable('staff_procedures', contentSeed.staff_procedures, [
                    'id',
                    'staff_id',
                    'procedure_id',
                ]);

                await seedTable('staff_calendar', contentSeed.staff_calendar, [
                    'id',
                    'staff_id',
                    'day_of_week',
                    'start_time',
                    'end_time',
                    'is_recurring',
                ]);

                await seedTable('gallery_section_photos', contentSeed.gallery_section_photos, [
                    'id',
                    'section_key',
                    'filename',
                    'original_name',
                    'url',
                    'alt_text',
                    'order_index',
                    'size',
                    'mime_type',
                    'width',
                    'height',
                ]);

                await seedTable('section_backgrounds', contentSeed.section_backgrounds, [
                    'id',
                    'page_key',
                    'filename',
                    'original_name',
                    'url',
                    'size',
                    'mime_type',
                    'width',
                    'height',
                ]);

                await seedTable('patients', contentSeed.patients, [
                    'id',
                    'first_name',
                    'last_name',
                    'email',
                    'phone',
                    'date_of_birth',
                    'pesel',
                    'address',
                    'medical_history',
                    'notes',
                    'is_active',
                ]);

                console.log('Content seeding complete');
            } else {
                console.log('No content-seed.json found — skipping content seeding');
            }
        } catch (seedErr) {
            console.error('Content seeding error:', seedErr.message);
        }
        await client.query('COMMIT');
    } catch (error) {
        await client.query('ROLLBACK').catch(() => {});
        console.error('❌ Database initialization/seeding error:', error.message);
        console.error('Error stack:', error.stack);
        console.error('Error details:', {
            name: error.name,
            code: error.code,
            detail: error.detail,
            hint: error.hint,
        });
        throw error;
    } finally {
        if (client) {
            client.release();
        }
    }
}

export default pool;
