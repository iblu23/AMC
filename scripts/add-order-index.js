import { query, end } from './db.js';

async function main() {
    console.log('Adding order_index column to procedures table...');
    try {
        await query(
            'ALTER TABLE procedures ADD COLUMN IF NOT EXISTS order_index INTEGER DEFAULT 0;'
        );
        console.log('Successfully added order_index to procedures table.');
    } catch (err) {
        console.error('Error adding column:', err.message);
    } finally {
        await end();
    }
}

main();
