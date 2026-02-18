import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import pg from 'pg';
const { Client } = pg;

async function getAdminToken() {
    const databaseUrl = process.env.DATABASE_URL;
    
    if (!databaseUrl) {
        console.error('❌ DATABASE_URL is required');
        process.exit(1);
    }

    const client = new Client({
        connectionString: databaseUrl,
        ssl: { rejectUnauthorized: false },
    });

    try {
        await client.connect();
        console.log('Connected to database');

        // Get admin user
        const result = await client.query(
            'SELECT id, email, password_hash FROM admin_users WHERE email = $1 AND is_active = 1',
            ['artursliwinski@onet.eu']
        );

        if (result.rows.length === 0) {
            console.error('❌ Admin user not found');
            process.exit(1);
        }

        const admin = result.rows[0];
        console.log('✅ Found admin user:', admin.email);

        // Generate JWT token
        const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-change-in-production';
        const token = jwt.sign(
            { 
                id: admin.id, 
                email: admin.email, 
                role: 'admin' 
            },
            jwtSecret,
            { expiresIn: '24h' }
        );

        console.log('\n🔑 Admin Token:');
        console.log(token);
        console.log('\n📋 Use this command:');
        console.log(`export ADMIN_TOKEN="${token}"`);
        console.log('\nThen run:');
        console.log('node scripts/sync-znany-lekarz-simple.js');

    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await client.end();
    }
}

getAdminToken();
