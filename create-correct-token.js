import jwt from 'jsonwebtoken';

// Use the same fallback secret as the server
const jwtSecret = 'dev-only-insecure-fallback-do-not-use-in-production';

const token = jwt.sign(
    { 
        id: 1, 
        email: 'artursliwinski@onet.eu', 
        role: 'admin' 
    },
    jwtSecret,
    { expiresIn: '24h' }
);

console.log('🔑 Correct Admin Token:');
console.log(token);
console.log('\n📋 Use this command:');
console.log(`export ADMIN_TOKEN="${token}"`);
console.log('\nThen run:');
console.log('node scripts/sync-znany-lekarz-simple.js');
