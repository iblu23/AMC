import { query } from '../src/db/drizzle';
import { decryptSensitiveValue, encryptSensitiveValue } from '../src/server/security/encryption';

type PatientRow = {
    id: number;
    pesel: string | null;
    date_of_birth: string | null;
    medical_history: string | null;
};

type ColumnExistsRow = {
    exists: boolean;
};

function isEncrypted(value: string): boolean {
    try {
        decryptSensitiveValue(value);
        return true;
    } catch {
        return false;
    }
}

function encryptIfNeeded(value: string | null): string | null {
    if (value === null) {
        return null;
    }

    if (isEncrypted(value)) {
        return value;
    }

    return encryptSensitiveValue(value);
}

async function main() {
    const dryRun = process.argv.includes('--dry-run');

    const { rows: columnRows } = await query<ColumnExistsRow>(
        `SELECT EXISTS (
            SELECT 1
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = 'patients'
              AND column_name = 'is_deleted'
        ) AS exists`
    );

    const hasIsDeletedColumn = Boolean(columnRows[0]?.exists);
    const activeFilter = hasIsDeletedColumn ? 'WHERE is_deleted = 0' : '';

    const { rows } = await query<PatientRow>(
        `SELECT id, pesel, date_of_birth, medical_history
         FROM patients
         ${activeFilter}`
    );

    let updatedCount = 0;

    for (const row of rows) {
        const nextPesel = encryptIfNeeded(row.pesel);
        const nextDateOfBirth = encryptIfNeeded(row.date_of_birth);
        const nextMedicalHistory = encryptIfNeeded(row.medical_history);

        const changed =
            nextPesel !== row.pesel ||
            nextDateOfBirth !== row.date_of_birth ||
            nextMedicalHistory !== row.medical_history;

        if (!changed) {
            continue;
        }

        updatedCount += 1;

        if (!dryRun) {
            await query(
                `UPDATE patients
                 SET pesel = $1,
                     date_of_birth = $2,
                     medical_history = $3,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $4`,
                [nextPesel, nextDateOfBirth, nextMedicalHistory, row.id]
            );
        }
    }

    const mode = dryRun ? 'DRY RUN' : 'APPLY';
    console.log(`[${mode}] patients scanned=${rows.length}, updated=${updatedCount}`);
}

main().catch((error) => {
    console.error('Failed to encrypt patient sensitive columns', error);
    process.exit(1);
});
