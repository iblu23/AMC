import { afterEach, describe, expect, it, vi } from 'vitest';

const { queryMock } = vi.hoisted(() => ({
    queryMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: queryMock,
}));

import {
    deletePatient,
    findPatientByEmail,
    findPatientById,
} from '@/server/repositories/patient.repository';

describe('patient.repository soft delete', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('filters out soft-deleted rows when finding patient by id', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });

        await findPatientById('123');

        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining('WHERE id = $1 AND is_deleted = 0'),
            ['123']
        );
    });

    it('filters out soft-deleted rows when finding patient by email', async () => {
        queryMock.mockResolvedValueOnce({ rows: [] });

        await findPatientByEmail('patient@example.com');

        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining('WHERE email = $1 AND is_deleted = 0'),
            ['patient@example.com']
        );
    });

    it('marks patient as deleted with retention timestamp instead of hard deleting', async () => {
        queryMock.mockResolvedValueOnce({ rowCount: 1, rows: [] });

        await deletePatient(42);

        expect(queryMock).toHaveBeenCalledTimes(1);
        expect(queryMock).toHaveBeenCalledWith(expect.stringContaining('UPDATE patients'), [42]);
        expect(queryMock).toHaveBeenCalledWith(expect.stringContaining('is_deleted = 1'), [42]);
        expect(queryMock).toHaveBeenCalledWith(
            expect.stringContaining("INTERVAL '20 years'"),
            [42]
        );
        expect(queryMock).not.toHaveBeenCalledWith(
            expect.stringContaining('DELETE FROM patients'),
            [42]
        );
    });
});
