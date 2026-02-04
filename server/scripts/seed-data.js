/**
 * Database Seed Script
 * Migrates hardcoded frontend data to backend database
 * Run with: node server/scripts/seed-data.js
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'data', 'amc.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

console.log('🌱 Starting database seed...');

// Helper to generate slugs
const generateSlug = (name) => {
  return name
    .toLowerCase()
    .replace(/[ąàáâãäå]/g, 'a')
    .replace(/[ęèéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[ółòóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ćç]/g, 'c')
    .replace(/[ńñ]/g, 'n')
    .replace(/[śš]/g, 's')
    .replace(/[źżž]/g, 'z')
    .replace(/[łľ]/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .substring(0, 100);
};

// ============================================
// STAFF DATA (from staffData.ts)
// ============================================
const staffData = [
  {
    name: 'Dr. Jan Kowalski',
    title: 'Chief Plastic Surgeon',
    specialization: 'Plastic Surgery',
    bio: 'Leading plastic surgeon with over 20 years of experience in aesthetic and reconstructive surgery. Specializes in advanced facial rejuvenation techniques and body contouring procedures.',
    email: 'dr.kowalski@artmedicalcenter.pl',
    consultation_status: 'available',
    consultation_duration_minutes: 30,
  },
  {
    name: 'Dr. Anna Nowak',
    title: 'Aesthetic Medicine Specialist',
    specialization: 'Aesthetic Medicine',
    bio: 'Renowned aesthetic medicine specialist focusing on non-invasive facial and body treatments. Expert in advanced injection techniques and laser therapies.',
    email: 'dr.nowak@artmedicalcenter.pl',
    consultation_status: 'available',
    consultation_duration_minutes: 30,
  },
  {
    name: 'Dr. Piotr Wiśniewski',
    title: 'General Surgeon',
    specialization: 'General Surgery',
    bio: 'Experienced general surgeon specializing in minimally invasive laparoscopic procedures. Focus on patient comfort and rapid recovery techniques.',
    email: 'dr.wisniewski@artmedicalcenter.pl',
    consultation_status: 'available',
    consultation_duration_minutes: 30,
  },
  {
    name: 'Dr. Maria Lewandowska',
    title: 'Aesthetic Gynecologist',
    specialization: 'Aesthetic Gynecology',
    bio: "Pioneer in aesthetic gynecology with expertise in intimate rejuvenation procedures and hormonal wellness. Committed to women's health and confidence.",
    email: 'dr.lewandowska@artmedicalcenter.pl',
    consultation_status: 'available',
    consultation_duration_minutes: 30,
  },
  {
    name: 'Dr. Tomasz Kamiński',
    title: 'ENT Specialist',
    specialization: 'Laryngology',
    bio: 'Expert ENT surgeon with special focus on functional and aesthetic nasal surgery. Combines medical expertise with aesthetic sensibility.',
    email: 'dr.kaminski@artmedicalcenter.pl',
    consultation_status: 'available',
    consultation_duration_minutes: 30,
  },
  {
    name: 'Dr. Andrzej Wójcik',
    title: 'Orthopedic Surgeon',
    specialization: 'Orthopedics',
    bio: 'Leading orthopedic surgeon specializing in sports injuries and minimally invasive joint procedures. Former team doctor for professional athletes.',
    email: 'dr.wojcik@artmedicalcenter.pl',
    consultation_status: 'available',
    consultation_duration_minutes: 30,
  },
];

// ============================================
// PROCEDURES DATA (from proceduresData.tsx)
// ============================================
const proceduresData = [
  // Plastic Surgery - Face
  { name: 'Lifting twarzy', category: 'Chirurgia Plastyczna', subcategory: 'Twarz', price: 15000, duration_minutes: 180 },
  { name: 'Plastyka powiek (Blepharoplastyka)', category: 'Chirurgia Plastyczna', subcategory: 'Twarz', price: 6000, duration_minutes: 90 },
  { name: 'Korekta nosa (Rhinoplastyka)', category: 'Chirurgia Plastyczna', subcategory: 'Twarz', price: 12000, duration_minutes: 150 },
  { name: 'Korekta uszu (Otoplastyka)', category: 'Chirurgia Plastyczna', subcategory: 'Twarz', price: 5000, duration_minutes: 90 },
  { name: 'Powiększanie ust', category: 'Chirurgia Plastyczna', subcategory: 'Twarz', price: 2500, duration_minutes: 60 },
  
  // Plastic Surgery - Breast
  { name: 'Powiększanie piersi', category: 'Chirurgia Plastyczna', subcategory: 'Piersi', price: 18000, duration_minutes: 120 },
  { name: 'Podniesienie piersi (Mastopeksja)', category: 'Chirurgia Plastyczna', subcategory: 'Piersi', price: 16000, duration_minutes: 150 },
  { name: 'Zmniejszenie piersi', category: 'Chirurgia Plastyczna', subcategory: 'Piersi', price: 17000, duration_minutes: 180 },
  { name: 'Ginekomastia', category: 'Chirurgia Plastyczna', subcategory: 'Piersi', price: 8000, duration_minutes: 90 },
  
  // Plastic Surgery - Body
  { name: 'Liposukcja', category: 'Chirurgia Plastyczna', subcategory: 'Ciało', price: 8000, duration_minutes: 120 },
  { name: 'Abdominoplastyka', category: 'Chirurgia Plastyczna', subcategory: 'Ciało', price: 15000, duration_minutes: 180 },
  { name: 'Mommy Makeover', category: 'Chirurgia Plastyczna', subcategory: 'Ciało', price: 35000, duration_minutes: 300 },
  { name: 'Brazilian Butt Lift', category: 'Chirurgia Plastyczna', subcategory: 'Ciało', price: 20000, duration_minutes: 180 },
  
  // General Surgery
  { name: 'Operacja przepukliny', category: 'Chirurgia Ogólna', subcategory: null, price: 6000, duration_minutes: 90 },
  { name: 'Cholecystektomia', category: 'Chirurgia Ogólna', subcategory: null, price: 8000, duration_minutes: 90 },
  { name: 'Appendektomia', category: 'Chirurgia Ogólna', subcategory: null, price: 5000, duration_minutes: 60 },
  { name: 'Operacja tarczycy', category: 'Chirurgia Ogólna', subcategory: null, price: 10000, duration_minutes: 120 },
  { name: 'Leczenie żylaków', category: 'Chirurgia Ogólna', subcategory: null, price: 4000, duration_minutes: 60 },
  { name: 'Usuwanie zmian skórnych', category: 'Chirurgia Ogólna', subcategory: null, price: 1500, duration_minutes: 30 },
  
  // Aesthetic Medicine - Injectables
  { name: 'Botoks', category: 'Medycyna Estetyczna', subcategory: 'Iniekcje', price: 1200, duration_minutes: 30 },
  { name: 'Wypełniacze (Kwas hialuronowy)', category: 'Medycyna Estetyczna', subcategory: 'Iniekcje', price: 1500, duration_minutes: 45 },
  { name: 'Nici liftingujące', category: 'Medycyna Estetyczna', subcategory: 'Iniekcje', price: 3500, duration_minutes: 60 },
  { name: 'Osocze bogatopłytkowe (PRP)', category: 'Medycyna Estetyczna', subcategory: 'Iniekcje', price: 800, duration_minutes: 45 },
  
  // Aesthetic Medicine - Skin Treatments
  { name: 'Zabiegi laserowe', category: 'Medycyna Estetyczna', subcategory: 'Zabiegi skórne', price: 1000, duration_minutes: 45 },
  { name: 'Peelingi chemiczne', category: 'Medycyna Estetyczna', subcategory: 'Zabiegi skórne', price: 500, duration_minutes: 30 },
  { name: 'Mikronakłuwanie', category: 'Medycyna Estetyczna', subcategory: 'Zabiegi skórne', price: 600, duration_minutes: 45 },
  { name: 'HIFU', category: 'Medycyna Estetyczna', subcategory: 'Zabiegi skórne', price: 2500, duration_minutes: 60 },
  
  // Aesthetic Medicine - Body Contouring
  { name: 'Kriolipoliza', category: 'Medycyna Estetyczna', subcategory: 'Modelowanie ciała', price: 1500, duration_minutes: 60 },
  { name: 'Fala radiowa', category: 'Medycyna Estetyczna', subcategory: 'Modelowanie ciała', price: 800, duration_minutes: 45 },
  { name: 'Endermologia', category: 'Medycyna Estetyczna', subcategory: 'Modelowanie ciała', price: 300, duration_minutes: 45 },
  
  // Laryngology
  { name: 'Septoplastyka', category: 'Laryngologia', subcategory: null, price: 8000, duration_minutes: 90 },
  { name: 'Tonsillektomia', category: 'Laryngologia', subcategory: null, price: 5000, duration_minutes: 60 },
  { name: 'Operacja zatok', category: 'Laryngologia', subcategory: null, price: 7000, duration_minutes: 90 },
  { name: 'Leczenie chrapania', category: 'Laryngologia', subcategory: null, price: 4000, duration_minutes: 60 },
  { name: 'Diagnostyka słuchu', category: 'Laryngologia', subcategory: null, price: 500, duration_minutes: 30 },
  
  // Orthopedics
  { name: 'Artroskopia kolana', category: 'Ortopedia', subcategory: null, price: 8000, duration_minutes: 90 },
  { name: 'Artroskopia barku', category: 'Ortopedia', subcategory: null, price: 9000, duration_minutes: 90 },
  { name: 'Chirurgia ręki', category: 'Ortopedia', subcategory: null, price: 5000, duration_minutes: 60 },
  { name: 'Leczenie kręgosłupa', category: 'Ortopedia', subcategory: null, price: 12000, duration_minutes: 120 },
  { name: 'Urazy sportowe', category: 'Ortopedia', subcategory: null, price: 3000, duration_minutes: 60 },
  
  // Aesthetic Gynecology
  { name: 'Labioplastyka', category: 'Ginekologia Estetyczna', subcategory: null, price: 6000, duration_minutes: 90 },
  { name: 'Waginoplastyka', category: 'Ginekologia Estetyczna', subcategory: null, price: 8000, duration_minutes: 120 },
  { name: 'Powiększenie punktu G', category: 'Ginekologia Estetyczna', subcategory: null, price: 3000, duration_minutes: 45 },
  { name: 'Mommy makeover ginekologiczny', category: 'Ginekologia Estetyczna', subcategory: null, price: 15000, duration_minutes: 180 },
  { name: 'Laserowe zabiegi intymne', category: 'Ginekologia Estetyczna', subcategory: null, price: 2000, duration_minutes: 30 },
  
  // Consultations
  { name: 'Konsultacja chirurgii plastycznej', category: 'Konsultacje', subcategory: null, price: 250, duration_minutes: 30 },
  { name: 'Konsultacja medycyny estetycznej', category: 'Konsultacje', subcategory: null, price: 200, duration_minutes: 30 },
  { name: 'Konsultacja chirurgii ogólnej', category: 'Konsultacje', subcategory: null, price: 200, duration_minutes: 30 },
  { name: 'Konsultacja laryngologiczna', category: 'Konsultacje', subcategory: null, price: 200, duration_minutes: 30 },
  { name: 'Konsultacja ortopedyczna', category: 'Konsultacje', subcategory: null, price: 200, duration_minutes: 30 },
  { name: 'Konsultacja ginekologii estetycznej', category: 'Konsultacje', subcategory: null, price: 250, duration_minutes: 30 },
];

// ============================================
// SAMPLE PATIENTS DATA (anonymized)
// ============================================
const patientsData = [
  { first_name: 'Anna', last_name: 'Kowalska', email: 'anna.kowalska@example.com', phone: '+48 123 456 789', date_of_birth: '1985-03-15' },
  { first_name: 'Jan', last_name: 'Nowak', email: 'jan.nowak@example.com', phone: '+48 987 654 321', date_of_birth: '1978-07-22' },
  { first_name: 'Maria', last_name: 'Wiśniewska', email: 'maria.wisniewska@example.com', phone: '+48 555 123 456', date_of_birth: '1990-11-08' },
  { first_name: 'Piotr', last_name: 'Zieliński', email: 'piotr.zielinski@example.com', phone: '+48 666 789 012', date_of_birth: '1982-01-30' },
  { first_name: 'Katarzyna', last_name: 'Wójcik', email: 'katarzyna.wojcik@example.com', phone: '+48 777 234 567', date_of_birth: '1995-06-12' },
];

// ============================================
// SEED FUNCTIONS
// ============================================

function seedStaff() {
  console.log('📋 Seeding staff...');
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM staff').get().count;
  
  if (existingCount > 0) {
    console.log(`  ⏭️  Staff already exists (${existingCount} records), skipping...`);
    return;
  }
  
  const insertStmt = db.prepare(`
    INSERT INTO staff (name, title, specialization, bio, email, consultation_status, consultation_duration_minutes, is_active, order_index)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `);
  
  staffData.forEach((staff, index) => {
    insertStmt.run(
      staff.name,
      staff.title,
      staff.specialization,
      staff.bio,
      staff.email,
      staff.consultation_status,
      staff.consultation_duration_minutes,
      index
    );
  });
  
  console.log(`  ✅ Inserted ${staffData.length} staff members`);
}

function seedProcedures() {
  console.log('🏥 Seeding procedures...');
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM procedures').get().count;
  
  if (existingCount > 0) {
    console.log(`  ⏭️  Procedures already exist (${existingCount} records), skipping...`);
    return;
  }
  
  const insertStmt = db.prepare(`
    INSERT INTO procedures (name, slug, category, subcategory, price, duration_minutes, is_active)
    VALUES (?, ?, ?, ?, ?, ?, 1)
  `);
  
  const slugCounts = {};
  
  proceduresData.forEach((proc) => {
    let slug = generateSlug(proc.name);
    if (slugCounts[slug]) {
      slugCounts[slug]++;
      slug = `${slug}-${slugCounts[slug]}`;
    } else {
      slugCounts[slug] = 1;
    }
    
    insertStmt.run(
      proc.name,
      slug,
      proc.category,
      proc.subcategory,
      proc.price,
      proc.duration_minutes
    );
  });
  
  console.log(`  ✅ Inserted ${proceduresData.length} procedures`);
}

function seedPatients() {
  console.log('👥 Seeding sample patients...');
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM patients').get().count;
  
  if (existingCount > 0) {
    console.log(`  ⏭️  Patients already exist (${existingCount} records), skipping...`);
    return;
  }
  
  const insertStmt = db.prepare(`
    INSERT INTO patients (first_name, last_name, email, phone, date_of_birth, is_active)
    VALUES (?, ?, ?, ?, ?, 1)
  `);
  
  patientsData.forEach((patient) => {
    insertStmt.run(
      patient.first_name,
      patient.last_name,
      patient.email,
      patient.phone,
      patient.date_of_birth
    );
  });
  
  console.log(`  ✅ Inserted ${patientsData.length} sample patients`);
}

function linkStaffToProcedures() {
  console.log('🔗 Linking staff to procedures...');
  
  const existingLinks = db.prepare('SELECT COUNT(*) as count FROM staff_procedures').get().count;
  if (existingLinks > 0) {
    console.log(`  ⏭️  Staff-procedure links already exist (${existingLinks} records), skipping...`);
    return;
  }
  
  const staffList = db.prepare('SELECT id, specialization FROM staff').all();
  const procedures = db.prepare('SELECT id, category FROM procedures').all();
  
  const insertLink = db.prepare('INSERT OR IGNORE INTO staff_procedures (staff_id, procedure_id) VALUES (?, ?)');
  
  let linkCount = 0;
  
  // Map specializations to categories
  const specializationToCategory = {
    'Plastic Surgery': ['Chirurgia Plastyczna'],
    'Aesthetic Medicine': ['Medycyna Estetyczna', 'Konsultacje'],
    'General Surgery': ['Chirurgia Ogólna'],
    'Aesthetic Gynecology': ['Ginekologia Estetyczna'],
    'Laryngology': ['Laryngologia'],
    'Orthopedics': ['Ortopedia'],
  };
  
  staffList.forEach((staff) => {
    const categories = specializationToCategory[staff.specialization] || [];
    procedures.forEach((proc) => {
      if (categories.includes(proc.category)) {
        insertLink.run(staff.id, proc.id);
        linkCount++;
      }
    });
  });
  
  console.log(`  ✅ Created ${linkCount} staff-procedure links`);
}

// ============================================
// RUN SEED
// ============================================

try {
  console.log('\n========================================');
  console.log('  AMC Database Seed Script');
  console.log('========================================\n');
  
  seedStaff();
  seedProcedures();
  seedPatients();
  linkStaffToProcedures();
  
  console.log('\n========================================');
  console.log('  ✅ Seed completed successfully!');
  console.log('========================================\n');
  
} catch (error) {
  console.error('\n❌ Seed failed:', error.message);
  process.exit(1);
} finally {
  db.close();
}
