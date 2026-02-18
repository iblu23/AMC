import jwt from 'jsonwebtoken';

// Create a test admin token (for development only)
const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-change-in-production';

const token = jwt.sign(
    { 
        id: 1, 
        email: 'artursliwinski@onet.eu', 
        role: 'admin' 
    },
    jwtSecret,
    { expiresIn: '24h' }
);

console.log('🔑 Test Admin Token:');
console.log(token);
console.log('\n📋 Use this command:');
console.log(`export ADMIN_TOKEN="${token}"`);
console.log('\nThen run:');
console.log('node scripts/sync-znany-lekarz-simple.js');
