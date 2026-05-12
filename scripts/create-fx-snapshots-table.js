import pg from 'pg';
import fs from 'fs';
import 'dotenv/config';

const { Client } = pg;

async function createTable() {
    const client = new Client({
        connectionString: process.env.data_DATABASE_URL_UNPOOLED,
        ssl: {
            rejectUnauthorized: false,
        },
    });

    try {
        await client.connect();
        console.log('Connected to database');

        const sql = fs.readFileSync('./drizzle/0055_fx_daily_snapshots.sql', 'utf8');
        await client.query(sql);
        console.log('✓ fx_daily_snapshots table created successfully');
    } catch (error) {
        console.error('Error creating table:', error.message);
        process.exit(1);
    } finally {
        await client.end();
    }
}

createTable();
