import { query } from '../src/db/drizzle';

async function main() {
    const sourceCategory = 'Plastic Surgery';
    const targetCategory = 'Chirurgia plastyczna';

    const { rows } = await query<{
        id: number;
        name: string;
        category: string | null;
    }>('SELECT id, name, category FROM procedures WHERE category = $1', [sourceCategory]);

    // Log a short summary for safety/traceability
    // eslint-disable-next-line no-console
    console.log(
        `Found ${rows.length} procedure(s) with category "${sourceCategory}" that will be updated to "${targetCategory}".`
    );

    if (rows.length === 0) {
        // eslint-disable-next-line no-console
        console.log('No rows to update, exiting.');
        return;
    }

    const result = await query('UPDATE procedures SET category = $1 WHERE category = $2', [
        targetCategory,
        sourceCategory,
    ]);

    // eslint-disable-next-line no-console
    console.log(`Updated ${result.rowCount} row(s).`);
}

main().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Failed to fix procedure categories:', err);
    process.exit(1);
});

