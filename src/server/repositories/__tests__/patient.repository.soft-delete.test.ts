import { afterEach, describe, expect, it, vi } from 'vitest';

const {
    selectLimitMock,
    selectWhereMock,
    selectFromMock,
    selectMock,
    updateWhereMock,
    updateSetMock,
    updateMock,
} = vi.hoisted(() => ({
    selectLimitMock: vi.fn(),
    selectWhereMock: vi.fn(),
    selectFromMock: vi.fn(),
    selectMock: vi.fn(),
    updateWhereMock: vi.fn(),
    updateSetMock: vi.fn(),
    updateMock: vi.fn(),
}));

selectWhereMock.mockImplementation(() => ({
    limit: selectLimitMock,
}));

selectFromMock.mockImplementation(() => ({
    where: selectWhereMock,
}));

selectMock.mockImplementation(() => ({
    from: selectFromMock,
}));

updateSetMock.mockImplementation(() => ({
    where: updateWhereMock,
}));

updateMock.mockImplementation(() => ({
    set: updateSetMock,
}));

vi.mock('@/db/drizzle', () => ({
    db: {
        select: selectMock,
        update: updateMock,
    },
}));

import {
    deletePatient,
    findPatientByEmail,
    findPatientById,
} from '@/server/repositories/patient.repository';

describe('patient.repository soft delete', () => {
    afterEach(() => {
        selectLimitMock.mockReset();
        selectWhereMock.mockClear();
        selectFromMock.mockClear();
        selectMock.mockClear();
        updateWhereMock.mockReset();
        updateSetMock.mockClear();
        updateMock.mockClear();

        selectWhereMock.mockImplementation(() => ({
            limit: selectLimitMock,
        }));
        selectFromMock.mockImplementation(() => ({
            where: selectWhereMock,
        }));
        selectMock.mockImplementation(() => ({
            from: selectFromMock,
        }));
        updateSetMock.mockImplementation(() => ({
            where: updateWhereMock,
        }));
        updateMock.mockImplementation(() => ({
            set: updateSetMock,
        }));
    });

    it('filters out soft-deleted rows when finding patient by id', async () => {
        selectLimitMock.mockResolvedValueOnce([]);

        await findPatientById('123');

        expect(selectMock).toHaveBeenCalledTimes(1);
        expect(selectFromMock).toHaveBeenCalledTimes(1);
        expect(selectWhereMock).toHaveBeenCalledTimes(1);
        expect(selectLimitMock).toHaveBeenCalledWith(1);
    });

    it('filters out soft-deleted rows when finding patient by email', async () => {
        selectLimitMock.mockResolvedValueOnce([]);

        await findPatientByEmail('patient@example.com');

        expect(selectMock).toHaveBeenCalledTimes(1);
        expect(selectFromMock).toHaveBeenCalledTimes(1);
        expect(selectWhereMock).toHaveBeenCalledTimes(1);
        expect(selectLimitMock).toHaveBeenCalledWith(1);
    });

    it('marks patient as deleted with retention timestamp instead of hard deleting', async () => {
        updateWhereMock.mockResolvedValueOnce(undefined);

        await deletePatient(42);

        expect(updateMock).toHaveBeenCalledTimes(1);
        expect(updateSetMock).toHaveBeenCalledTimes(1);
        expect(updateSetMock).toHaveBeenCalledWith(
            expect.objectContaining({
                isDeleted: 1,
                isActive: 0,
            })
        );
        expect(updateWhereMock).toHaveBeenCalledTimes(1);
    });
});
