import bcrypt from 'bcryptjs';
import pg from 'pg';
const { Client } = pg;

async function addAdmin() {
    const databaseUrl = process.env.DATABASE_URL || process.argv[2];

    if (!databaseUrl) {
        console.error('❌ DATABASE_URL is required');
        console.log('Usage: node scripts/add-admin.js [DATABASE_URL]');
        console.log('   or: DATABASE_URL=... node scripts/add-admin.js');
        process.exit(1);
    }

    const client = new Client({
        connectionString: databaseUrl,
        ssl: { rejectUnauthorized: false },
    });

    try {
        await client.connect();
        console.log('Connected to database');

        const email = 'artursliwinski@onet.eu';
        const password = 'AMC.admin23!';
        const name = 'Artur Śliwiński';
        const hashedPassword = await bcrypt.hash(password, 10);

        const result = await client.query(
            `INSERT INTO admin_users (email, password_hash, name, role, is_active, created_at)
       VALUES ($1, $2, $3, 'admin', 1, CURRENT_TIMESTAMP)
       ON CONFLICT (email) 
       DO UPDATE SET 
         password_hash = EXCLUDED.password_hash,
         name = EXCLUDED.name,
         role = 'admin',
         is_active = 1
       RETURNING id, email, name, role, is_active`,
            [email, hashedPassword, name]
        );

        console.log('✅ Admin user created/updated successfully:');
        console.log('   ID:', result.rows[0].id);
        console.log('   Email:', result.rows[0].email);
        console.log('   Role:', result.rows[0].role);
        console.log('   Active:', result.rows[0].is_active === 1 ? 'Yes' : 'No');
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    } finally {
        await client.end();
    }
}

addAdmin();
