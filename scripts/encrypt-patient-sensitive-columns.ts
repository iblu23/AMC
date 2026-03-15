import { query } from '../src/db/drizzle';
import { decryptSensitiveValue, encryptSensitiveValue } from '../src/server/security/encryption';

type PatientRow = {
    id: number;
    email: string | null;
    phone: string | null;
    pesel: string | null;
    date_of_birth: string | null;
    address: string | null;
    medical_history: string | null;
    notes: string | null;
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
        `SELECT id, email, phone, pesel, date_of_birth, address, medical_history, notes
         FROM patients
         ${activeFilter}`
    );

    let updatedCount = 0;

    for (const row of rows) {
        const nextPesel = encryptIfNeeded(row.pesel);
        const nextDateOfBirth = encryptIfNeeded(row.date_of_birth);
        const nextEmail = encryptIfNeeded(row.email);
        const nextPhone = encryptIfNeeded(row.phone);
        const nextAddress = encryptIfNeeded(row.address);
        const nextMedicalHistory = encryptIfNeeded(row.medical_history);
        const nextNotes = encryptIfNeeded(row.notes);

        const changed =
            nextEmail !== row.email ||
            nextPhone !== row.phone ||
            nextPesel !== row.pesel ||
            nextDateOfBirth !== row.date_of_birth ||
            nextAddress !== row.address ||
            nextMedicalHistory !== row.medical_history ||
            nextNotes !== row.notes;

        if (!changed) {
            continue;
        }

        updatedCount += 1;

        if (!dryRun) {
            await query(
                `UPDATE patients
                 SET email = $1,
                     phone = $2,
                     pesel = $3,
                     date_of_birth = $4,
                     address = $5,
                     medical_history = $6,
                     notes = $7,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $8`,
                [
                    nextEmail,
                    nextPhone,
                    nextPesel,
                    nextDateOfBirth,
                    nextAddress,
                    nextMedicalHistory,
                    nextNotes,
                    row.id,
                ]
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
