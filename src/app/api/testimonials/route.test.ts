import { describe, it, expect, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const { requireAdminMock } = vi.hoisted(() => ({
    requireAdminMock: vi.fn(),
}));

vi.mock('@/db/drizzle', () => ({
    query: vi.fn(),
    success: vi.fn(),
    error: vi.fn(),
}));

vi.mock('@/lib/logger', () => ({
    log: {
        error: vi.fn(),
    },
}));

vi.mock('@/server/utils/rateLimit', () => ({
    checkRateLimit: vi.fn(),
    getClientIp: vi.fn(),
}));

vi.mock('./auth', () => ({
    requireAdmin: requireAdminMock,
}));

import { POST } from './route';

describe('POST /api/testimonials', () => {
    it('uses POST handler and returns auth response when unauthorized', async () => {
        requireAdminMock.mockResolvedValue({
            allowed: false,
            response: NextResponse.json(
                {
                    success: false,
                    error: 'Unauthorized',
                },
                { status: 401 }
            ),
        });

        const request = new NextRequest('http://localhost/api/testimonials', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
            },
            body: JSON.stringify({ author: 'A', content: 'B', rating: 5 }),
        });

        const response = await POST(request);
        const payload = await response.json();

        expect(response.status).toBe(401);
        expect(payload).toMatchObject({
            success: false,
            error: 'Unauthorized',
        });
        expect(requireAdminMock).toHaveBeenCalledTimes(1);
    });
});
