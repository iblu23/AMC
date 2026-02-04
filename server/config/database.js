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

    -- Available time slots table
    CREATE TABLE IF NOT EXISTS time_slots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER,
      day_of_week INTEGER NOT NULL,
      start_time TIME NOT NULL,
      end_time TIME NOT NULL,
      is_available INTEGER DEFAULT 1,
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );

    -- Blocked dates (holidays, vacations)
    CREATE TABLE IF NOT EXISTS blocked_dates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staff_id INTEGER,
      blocked_date DATE NOT NULL,
      reason TEXT,
      FOREIGN KEY (staff_id) REFERENCES staff(id)
    );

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

    -- Create indexes for better performance
    CREATE INDEX IF NOT EXISTS idx_news_slug ON news(slug);
    CREATE INDEX IF NOT EXISTS idx_news_published ON news(is_published, published_at);
    CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date, booking_time);
    CREATE INDEX IF NOT EXISTS idx_bookings_reference ON bookings(booking_reference);
    CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
    CREATE INDEX IF NOT EXISTS idx_services_slug ON services(slug);
    CREATE INDEX IF NOT EXISTS idx_images_category ON images(category);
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
} catch (error) {
  console.error('Database initialization/seeding warning (might be read-only):', error.message);
}

export default db;
