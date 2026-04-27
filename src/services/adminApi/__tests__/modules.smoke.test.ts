import { describe, expect, it, vi } from 'vitest';

import { createNewsModule } from '../modules/news';
import { createProceduresModule } from '../modules/procedures';
import { createStaffModule } from '../modules/staff';

describe('adminApi modules smoke', () => {
    it('builds expected staff query path for a high-traffic call', async () => {
        const request = vi.fn().mockResolvedValue({ success: true, data: [] });
        const staffApi = createStaffModule({ request });

        await staffApi.getStaff(true, 'en');

        expect(request).toHaveBeenCalledWith('/staff?active_only=true&lang=en');
    });

    it('preserves error-envelope propagation for news calls', async () => {
        const error = Object.assign(new Error('400 validation failed'), {
            status: 400,
            code: 'VALIDATION_ERROR',
        });

        const request = vi.fn().mockRejectedValue(error);
        const newsApi = createNewsModule({ request });

        await expect(newsApi.getNews(1, 10, false, 'pl')).rejects.toMatchObject({
            status: 400,
            code: 'VALIDATION_ERROR',
        });
    });

    it('reorders procedure categories sequentially to avoid production request bursts', async () => {
        const resolvers: Array<(value: { success: true; data: { id: number } }) => void> = [];
        const request = vi.fn().mockImplementation(
            () =>
                new Promise<{ success: true; data: { id: number } }>((resolve) => {
                    resolvers.push(resolve);
                })
        );
        const proceduresApi = createProceduresModule({
            request,
            requestWithUploadProgress: vi.fn(),
        });

        const reorderPromise = proceduresApi.reorderProcedureCategories([15, 10, 2]);

        expect(request).toHaveBeenCalledTimes(1);
        expect(request).toHaveBeenNthCalledWith(1, '/procedure-categories/15', {
            method: 'PUT',
            body: JSON.stringify({ order_index: 0 }),
        });

        resolvers[0]?.({ success: true, data: { id: 15 } });
        await Promise.resolve();

        expect(request).toHaveBeenCalledTimes(2);
        expect(request).toHaveBeenNthCalledWith(2, '/procedure-categories/10', {
            method: 'PUT',
            body: JSON.stringify({ order_index: 1 }),
        });

        resolvers[1]?.({ success: true, data: { id: 10 } });
        await Promise.resolve();

        expect(request).toHaveBeenCalledTimes(3);
        expect(request).toHaveBeenNthCalledWith(3, '/procedure-categories/2', {
            method: 'PUT',
            body: JSON.stringify({ order_index: 2 }),
        });

        resolvers[2]?.({ success: true, data: { id: 2 } });

        await expect(reorderPromise).resolves.toEqual([{ id: 15 }, { id: 10 }, { id: 2 }]);
    });
});
