import { describe, expect, it, vi } from 'vitest';

const verifyMock = vi.fn();

vi.mock('jsonwebtoken', () => ({
    default: {
        verify: verifyMock,
    },
    verify: verifyMock,
}));

describe('requireImagesManage', () => {
    it('accepts the legacy admin cookie for image management requests', async () => {
        verifyMock.mockReturnValue({
            id: 7,
            email: 'admin@example.com',
            role: 'admin',
        });

        const { requireImagesManage } = await import('./auth');
        const request = {
            headers: new Headers(),
            cookies: {
                get: vi.fn((name: string) =>
                    name === 'admin_token' ? { value: 'cookie-based-token' } : undefined
                ),
            },
        };

        const result = await requireImagesManage(request as never);

        expect(result.allowed).toBe(true);
        if (result.allowed) {
            expect(result.user.email).toBe('admin@example.com');
            expect(result.user.role).toBe('admin');
        }
        expect(verifyMock).toHaveBeenCalledWith('cookie-based-token', expect.any(String));
    });
});
