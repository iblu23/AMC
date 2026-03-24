const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false },
});

async function main() {
    const action = process.argv[2];

    if (action === 'run-migration') {
        const migrationPath = process.argv[3];
        if (!migrationPath) {
            console.error('Usage: node check-procedures-schema.cjs run-migration <path>');
            process.exit(1);
        }
        const sql = fs.readFileSync(path.resolve(migrationPath), 'utf8');
        console.log('Running migration:', migrationPath);
        await pool.query(sql);
        console.log('Migration completed successfully.');
    } else {
        const res = await pool.query(
            "SELECT column_name FROM information_schema.columns WHERE table_name='procedures' ORDER BY ordinal_position"
        );
        console.log('Production procedures columns:');
        for (const row of res.rows) {
            console.log('  -', row.column_name);
        }
    }
    await pool.end();
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});
