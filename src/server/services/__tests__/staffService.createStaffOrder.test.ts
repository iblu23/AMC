import { afterEach, describe, expect, it, vi } from 'vitest';

const { createStaffMock, getNextStaffOrderIndexMock, findStaffBySlugMock } = vi.hoisted(() => ({
    createStaffMock: vi.fn(),
    getNextStaffOrderIndexMock: vi.fn(),
    findStaffBySlugMock: vi.fn(),
}));

vi.mock('@/server/repositories/staff.repository', async () => {
    const actual = await vi.importActual<typeof import('@/server/repositories/staff.repository')>(
        '@/server/repositories/staff.repository'
    );

    return {
        ...actual,
        createStaff: createStaffMock,
        getNextStaffOrderIndex: getNextStaffOrderIndexMock,
        findStaffBySlug: findStaffBySlugMock,
    };
});

import { createStaffInService } from '@/server/services/staffService';

describe('createStaffInService ordering', () => {
    afterEach(() => {
        vi.resetAllMocks();
    });

    it('places new staff at the end when order_index is omitted', async () => {
        getNextStaffOrderIndexMock.mockResolvedValue(7);
        findStaffBySlugMock.mockResolvedValue(null);
        createStaffMock.mockResolvedValue({ id: 101, order_index: 7 });

        await createStaffInService({
            name: 'Dr Jane Doe',
            title: 'Plastic Surgeon',
        });

        expect(getNextStaffOrderIndexMock).toHaveBeenCalledTimes(1);
        expect(createStaffMock).toHaveBeenCalledWith(
            expect.objectContaining({
                order_index: 7,
            })
        );
    });

    it('keeps explicit order_index when provided', async () => {
        findStaffBySlugMock.mockResolvedValue(null);
        createStaffMock.mockResolvedValue({ id: 102, order_index: 2 });

        await createStaffInService({
            name: 'Dr John Doe',
            title: 'Aesthetic Specialist',
            order_index: 2,
        });

        expect(getNextStaffOrderIndexMock).not.toHaveBeenCalled();
        expect(createStaffMock).toHaveBeenCalledWith(
            expect.objectContaining({
                order_index: 2,
            })
        );
    });
});
