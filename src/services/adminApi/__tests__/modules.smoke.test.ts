import { describe, expect, it, vi } from 'vitest';

import { createNewsModule } from '../modules/news';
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
});
