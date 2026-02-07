/**
 * Debug script to diagnose loading issues
 * Run with: node server/scripts/debug-loading.js
 */

import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

console.log('🔍 AMC Loading Issue Diagnostic\n');
console.log('========================================\n');

const connectionString = process.env.DATABASE_URL || 'postgresql://localhost:5432/amc';

console.log('1️⃣  Checking database...');
const pool = new Pool({ connectionString });

try {
  await pool.query('SELECT 1');
  console.log('   ✅ Database connected:', connectionString.replace(/\/\/.*@/, '//<credentials>@'));
  
  // Check tables
  const { rows: tables } = await pool.query(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public'"
  );
  console.log('   📊 Found tables:', tables.map(t => t.tablename).join(', '));
  
  // Check if critical tables have data
  const { rows: [staffCount] } = await pool.query('SELECT COUNT(*) as count FROM staff');
  const { rows: [proceduresCount] } = await pool.query('SELECT COUNT(*) as count FROM procedures');
  const { rows: [patientsCount] } = await pool.query('SELECT COUNT(*) as count FROM patients');
  
  console.log('   👥 Staff records:', staffCount.count);
  console.log('   🏥 Procedure records:', proceduresCount.count);
  console.log('   🧑‍⚕️ Patient records:', patientsCount.count);
  
} catch (error) {
  console.error('   ❌ Database error:', error.message);
} finally {
  await pool.end();
}

console.log('\n2️⃣  Common fixes:\n');
console.log('   • If database is empty, run: node server/scripts/seed-data.js');
console.log('   • If backend won\'t start, check if port 3001 is free');
console.log('   • If frontend shows CORS errors, ensure backend is running');
console.log('   • Check browser console (F12) for JavaScript errors');
console.log('   • Ensure DATABASE_URL is set in .env');

console.log('\n========================================\n');
console.log('To start the application:\n');
console.log('Terminal 1 (Backend):');
console.log('  cd server && npm start');
console.log('  # OR:');
console.log('  node server/index.js\n');
console.log('Terminal 2 (Frontend):');
console.log('  npm run dev\n');
console.log('========================================\n');
