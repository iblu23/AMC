import pool from '../server/config/database.js';

async function createProcedureCategoriesTable() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log('Creating procedure_categories table...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS procedure_categories (
                id SERIAL PRIMARY KEY,
                name TEXT UNIQUE NOT NULL,
                slug TEXT UNIQUE NOT NULL,
                description TEXT,
                icon_url TEXT,
                background_image_url TEXT,
                order_index INTEGER DEFAULT 0,
                is_active INTEGER DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        console.log('Creating indexes...');
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_procedure_categories_slug ON procedure_categories(slug);
        `);
        await client.query(`
            CREATE INDEX IF NOT EXISTS idx_procedure_categories_active ON procedure_categories(is_active);
        `);

        await client.query('COMMIT');
        console.log('✅ procedure_categories table created successfully!');
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error creating table:', error);
        throw error;
    } finally {
        client.release();
        await pool.end();
    }
}

createProcedureCategoriesTable().catch(console.error);
