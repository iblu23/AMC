/**
 * Debug script to diagnose loading issues
 * Run with: node server/scripts/debug-loading.js
 */

import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔍 AMC Loading Issue Diagnostic\n');
console.log('========================================\n');

// Check 1: Database file exists
const dbPath = path.join(__dirname, '..', 'data', 'amc.db');
console.log('1️⃣  Checking database...');
try {
  const db = new Database(dbPath);
  console.log('   ✅ Database file exists at:', dbPath);
  
  // Check tables
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
  console.log('   📊 Found tables:', tables.map(t => t.name).join(', '));
  
  // Check if critical tables have data
  const staffCount = db.prepare('SELECT COUNT(*) as count FROM staff').get();
  const proceduresCount = db.prepare('SELECT COUNT(*) as count FROM procedures').get();
  const patientsCount = db.prepare('SELECT COUNT(*) as count FROM patients').get();
  
  console.log('   👥 Staff records:', staffCount.count);
  console.log('   🏥 Procedure records:', proceduresCount.count);
  console.log('   🧑‍⚕️ Patient records:', patientsCount.count);
  
  db.close();
} catch (error) {
  console.error('   ❌ Database error:', error.message);
}

console.log('\n2️⃣  Common fixes:\n');
console.log('   • If database is empty, run: node server/scripts/seed-data.js');
console.log('   • If backend won\'t start, check if port 3001 is free');
console.log('   • If frontend shows CORS errors, ensure backend is running');
console.log('   • Check browser console (F12) for JavaScript errors');

console.log('\n========================================\n');
console.log('To start the application:\n');
console.log('Terminal 1 (Backend):');
console.log('  cd server && npm start');
console.log('  # OR:');
console.log('  node server/index.js\n');
console.log('Terminal 2 (Frontend):');
console.log('  npm run dev\n');
console.log('========================================\n');
