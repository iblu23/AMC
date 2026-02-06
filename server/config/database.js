import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Try to use /tmp for database in serverless environments (Vercel)
// Otherwise use the local data directory
const isVercel = process.env.VERCEL === '1';
const dbPath = isVercel
  ? path.join('/tmp', 'amc.db')
  : path.join(__dirname, '..', 'data', 'amc.db');

console.log(`Database path: ${dbPath} (Vercel: ${isVercel})`);

let db;
try {
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  console.log('Database opened successfully');
} catch (error) {
  console.error('Failed to open database:', error.message);
  throw error;
}


// Initialize database schema
try {
  db.exec(`
    -- Staff table
    CREATE TABLE IF NOT EXISTS staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- News/Articles table
    CREATE TABLE IF NOT EXISTS news (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      excerpt TEXT,
      content TEXT NOT NULL,
      image_url TEXT,
      author_id INTEGER,
      is_published INTEGER DEFAULT 0,
      published_at DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (author_id) REFERENCES staff(id)
    );

    -- Images/Gallery table
    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      url TEXT NOT NULL,
      alt_text TEXT,
      category TEXT,
      size INTEGER,
      mime_type TEXT,
      width INTEGER,
      height INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Services/Procedures table
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      description TEXT,
      duration_minutes INTEGER DEFAULT 60,
      price REAL NOT NULL,
      category TEXT,
      image_url TEXT,
      is_active INTEGER DEFAULT 1,
      requires_consultation INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Bookings table
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_reference TEXT UNIQUE NOT NULL,
      service_id INTEGER, -- Allowed NULL for consultations
      staff_id INTEGER,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (service_id) REFERENCES services(id),
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );

    -- Payments table
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id INTEGER NOT NULL,
      stripe_payment_intent_id TEXT UNIQUE,
      stripe_charge_id TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'pln',
      status TEXT DEFAULT 'pending',
      payment_method TEXT,
      receipt_url TEXT,
      refund_id TEXT,
      refund_amount REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (booking_id) REFERENCES bookings(id)
    );

    -- Available time slots table (legacy - kept for compatibility)
    CREATE TABLE IF NOT EXISTS time_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER,
      day_of_week INTEGER NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      is_available INTEGER DEFAULT 1,
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );

    -- Blocked dates (holidays, vacations) - legacy
    CREATE TABLE IF NOT EXISTS blocked_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER,
      blocked_date DATE NOT NULL,
      reason TEXT,
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );

    -- Staff calendar availability (recurring weekly schedule)
    CREATE TABLE IF NOT EXISTS staff_calendar (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      day_of_week INTEGER NOT NULL CHECK(day_of_week >= 1 AND day_of_week <= 7),
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      is_recurring INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
    );

    -- Staff blocked time periods (vacations, conferences, etc.)
    CREATE TABLE IF NOT EXISTS staff_blocked_times (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      start_datetime DATETIME NOT NULL,
      end_datetime DATETIME NOT NULL,
      reason TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
    );

    -- Indexes for calendar tables
    CREATE INDEX IF NOT EXISTS idx_staff_calendar_staff ON staff_calendar(staff_id);
    CREATE INDEX IF NOT EXISTS idx_staff_calendar_day ON staff_calendar(day_of_week);
    CREATE INDEX IF NOT EXISTS idx_staff_blocked_times_staff ON staff_blocked_times(staff_id);
    CREATE INDEX IF NOT EXISTS idx_staff_blocked_times_dates ON staff_blocked_times(start_datetime, end_datetime);

    -- Admin users table
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'admin',
      is_active INTEGER DEFAULT 1,
      last_login DATETIME,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Procedures table (extended from services for detailed procedure management)
    CREATE TABLE IF NOT EXISTS procedures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category TEXT,
      subcategory TEXT,
      description TEXT,
      requirements TEXT,
      price REAL NOT NULL DEFAULT 0,
      duration_minutes INTEGER DEFAULT 60,
      image_url TEXT,
      staff_ids TEXT,
      service_id INTEGER,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL
    );

    -- Price history tracking
    CREATE TABLE IF NOT EXISTS price_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      procedure_id INTEGER NOT NULL,
      old_price REAL NOT NULL,
      new_price REAL NOT NULL,
      changed_by INTEGER,
      changed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by) REFERENCES admin_users(id)
    );

    -- Staff-Procedure link table for many-to-many relationship
    CREATE TABLE IF NOT EXISTS staff_procedures (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER NOT NULL,
      procedure_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
      FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
      UNIQUE(staff_id, procedure_id)
    );

    -- Procedure steps table (for detailed procedure editor)
    CREATE TABLE IF NOT EXISTS procedure_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      procedure_id INTEGER NOT NULL,
      order_index INTEGER NOT NULL DEFAULT 0,
      title TEXT,
      instructions TEXT,
      image_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (procedure_id) REFERENCES procedures(id) ON DELETE CASCADE,
      FOREIGN KEY (image_id) REFERENCES images(id) ON DELETE SET NULL
    );

    -- Indexes for procedure_steps
    CREATE INDEX IF NOT EXISTS idx_procedure_steps_procedure ON procedure_steps(procedure_id);
    CREATE INDEX IF NOT EXISTS idx_procedure_steps_order ON procedure_steps(procedure_id, order_index);

    -- Index for featured procedures
    CREATE INDEX IF NOT EXISTS idx_procedures_featured ON procedures(is_featured);

    -- Patients table
    CREATE TABLE IF NOT EXISTS patients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Patient bookings table (links patients to bookings)
    CREATE TABLE IF NOT EXISTS patient_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      staff_id INTEGER,
      procedure_id INTEGER,
      booking_date DATETIME NOT NULL,
      status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no-show')),
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (staff_id) REFERENCES staff(id),
      FOREIGN KEY (procedure_id) REFERENCES procedures(id)
    );

    -- Patient communication log
    CREATE TABLE IF NOT EXISTS patient_communications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_id INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('email', 'sms', 'call', 'note')),
      subject TEXT,
      content TEXT NOT NULL,
      sent_by INTEGER,
      sent_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_id) REFERENCES patients(id) ON DELETE CASCADE,
      FOREIGN KEY (sent_by) REFERENCES admin_users(id)
    );

    -- Theme presets table (stores all theme configurations)
    CREATE TABLE IF NOT EXISTS theme_presets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      preset_id TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      version TEXT DEFAULT '1.0.0',
      config_json TEXT NOT NULL,
      is_builtin INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      order_index INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_theme_presets_preset_id ON theme_presets(preset_id);
    CREATE INDEX IF NOT EXISTS idx_theme_presets_active ON theme_presets(is_active);

    -- Active theme setting (which preset is currently applied)
    -- Stored in site_settings with key 'active_theme_preset_id'

    -- Site settings table (key-value store for font config, etc.)
    CREATE TABLE IF NOT EXISTS site_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      setting_key TEXT UNIQUE NOT NULL,
      setting_value TEXT NOT NULL,
      updated_by INTEGER,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (updated_by) REFERENCES admin_users(id)
    );

    CREATE INDEX IF NOT EXISTS idx_site_settings_key ON site_settings(setting_key);

    -- Gallery sections table (Zespół, Akademia chirurgii plastycznej, Wnętrza AMC)
    CREATE TABLE IF NOT EXISTS gallery_sections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      section_key TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      order_index INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- Gallery section photos table
    CREATE TABLE IF NOT EXISTS gallery_section_photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      section_key TEXT NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      url TEXT NOT NULL,
      alt_text TEXT,
      order_index INTEGER DEFAULT 0,
      size INTEGER,
      mime_type TEXT,
      width INTEGER,
      height INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (section_key) REFERENCES gallery_sections(section_key) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_gallery_section_photos_section ON gallery_section_photos(section_key);
    CREATE INDEX IF NOT EXISTS idx_gallery_section_photos_order ON gallery_section_photos(section_key, order_index);

    -- Section background images (one per page intro section)
    CREATE TABLE IF NOT EXISTS section_backgrounds (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      page_key TEXT UNIQUE NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT NOT NULL,
      url TEXT NOT NULL,
      size INTEGER,
      mime_type TEXT,
      width INTEGER,
      height INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_section_backgrounds_page ON section_backgrounds(page_key);

    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_news_slug ON news(slug);
    CREATE INDEX IF NOT EXISTS idx_news_published ON news(is_published, published_at);
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date, booking_time);
    CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(booking_reference);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_services_slug ON services(slug);
    CREATE INDEX IF NOT EXISTS idx_images_category ON images(category);
    CREATE INDEX IF NOT EXISTS idx_procedures_slug ON procedures(slug);
    CREATE INDEX IF NOT EXISTS idx_procedures_category ON procedures(category);
    CREATE INDEX IF NOT EXISTS idx_price_history_procedure ON price_history(procedure_id);
    CREATE INDEX IF NOT EXISTS idx_patients_email ON patients(email);
    CREATE INDEX IF NOT EXISTS idx_patients_phone ON patients(phone);
    CREATE INDEX IF NOT EXISTS idx_patient_bookings_patient ON patient_bookings(patient_id);
    CREATE INDEX IF NOT EXISTS idx_patient_bookings_date ON patient_bookings(booking_date);
    CREATE INDEX IF NOT EXISTS idx_patient_communications_patient ON patient_communications(patient_id);
  `);
  console.log('Database schema initialized');

  // Seed default services if empty
  const servicesCount = db.prepare('SELECT COUNT(*) as count FROM services').get().count;
  if (servicesCount === 0) {
    console.log('Seeding default services...');
    const insertService = db.prepare(`
      INSERT INTO services (name, slug, description, duration_minutes, price, category, is_active)
      VALUES (?, ?, ?, ?, ?, ?, 1)
    `);

    insertService.run(
      'Bezpłatna Konsultacja',
      'bezplatna-konsultacja',
      'Bezpłatna konsultacja online lub telefoniczna.',
      60,
      0,
      'Konsultacje'
    );

    insertService.run(
      'Konsultacja Chirurgiczna',
      'konsultacja-chirurgiczna',
      'Wstępna konsultacja z chirurgiem plastycznym.',
      30,
      200,
      'Konsultacje'
    );

    insertService.run(
      'Powiększanie Piersi',
      'powiekszanie-piersi',
      'Zabieg powiększania piersi z użyciem implantów.',
      120,
      15000,
      'Chirurgia Plastyczna'
    );

    console.log('Default services seeded');
  }

  // Seed default gallery sections if empty
  const gallerySectionsCount = db.prepare('SELECT COUNT(*) as count FROM gallery_sections').get().count;
  if (gallerySectionsCount === 0) {
    console.log('Seeding default gallery sections...');
    const insertSection = db.prepare(`
      INSERT INTO gallery_sections (section_key, title, description, order_index, is_active)
      VALUES (?, ?, ?, ?, 1)
    `);
    insertSection.run('home_team', 'Zespół (Strona główna)', 'Zdjęcia zespołu na stronie głównej', 0);
    insertSection.run('team', 'Zespół (Galeria)', 'Nasz zespół specjalistów w galerii', 1);
    insertSection.run('academy', 'Akademia chirurgii plastycznej', 'Akademia chirurgii plastycznej AMC', 2);
    insertSection.run('interiors', 'Wnętrza AMC', 'Wnętrza Art Medical Center', 3);
    console.log('Default gallery sections seeded');
  }

  // Migration: Add consultation_status column if it doesn't exist
  try {
    const tableInfo = db.prepare('PRAGMA table_info(staff)').all();
    const hasConsultationStatus = tableInfo.some(col => col.name === 'consultation_status');
    
    if (!hasConsultationStatus) {
      console.log('Adding consultation_status column to staff table...');
      db.prepare("ALTER TABLE staff ADD COLUMN consultation_status TEXT DEFAULT 'available' CHECK(consultation_status IN ('available', 'unavailable'))").run();
      console.log('consultation_status column added successfully');
    }

    // Migration: Add consultation_duration_minutes column if it doesn't exist
    const hasConsultationDuration = tableInfo.some(col => col.name === 'consultation_duration_minutes');
    if (!hasConsultationDuration) {
      console.log('Adding consultation_duration_minutes column to staff table...');
      db.prepare('ALTER TABLE staff ADD COLUMN consultation_duration_minutes INTEGER DEFAULT 30').run();
      console.log('consultation_duration_minutes column added successfully');
    }
  } catch (error) {
    console.error('Migration warning (might be read-only or column already exists):', error.message);
  }

  // Migration: Add is_featured column to procedures if it doesn't exist
  try {
    const proceduresTableInfo = db.prepare('PRAGMA table_info(procedures)').all();
    const hasIsFeatured = proceduresTableInfo.some(col => col.name === 'is_featured');
    
    if (!hasIsFeatured) {
      console.log('Adding is_featured column to procedures table...');
      db.prepare('ALTER TABLE procedures ADD COLUMN is_featured INTEGER DEFAULT 0').run();
      console.log('is_featured column added successfully');
    }
  } catch (error) {
    console.error('Migration warning for is_featured (might be read-only):', error.message);
  }
} catch (error) {
  console.error('Database initialization/seeding warning (might be read-only):', error.message);
}

export default db;
