import { describe, expect, it } from 'vitest';
import {
    hasAllPermissionsAccess,
    hasAnyPermissionAccess,
    hasPermissionAccess,
    hasRoleAccess,
} from '@/features/auth/components/AdminAccessContext';

describe('AdminAccessContext helpers', () => {
    it('matches allowed roles exactly', () => {
        expect(hasRoleAccess('admin', ['admin', 'superadmin'])).toBe(true);
        expect(hasRoleAccess('user', ['admin', 'superadmin'])).toBe(false);
        expect(hasRoleAccess(null, ['admin'])).toBe(false);
    });

    it('checks individual permissions', () => {
        expect(hasPermissionAccess(['users:read', 'news:write'], 'users:read')).toBe(true);
        expect(hasPermissionAccess(['users:read', 'news:write'], 'users:delete')).toBe(false);
    });

    it('supports any-permission and all-permission gating', () => {
        const userPermissions = ['users:read', 'news:write', 'seo:read'];

        expect(hasAnyPermissionAccess(userPermissions, ['seo:read', 'users:delete'])).toBe(true);
        expect(hasAnyPermissionAccess(userPermissions, ['users:delete'])).toBe(false);

        expect(hasAllPermissionsAccess(userPermissions, ['users:read', 'seo:read'])).toBe(true);
        expect(hasAllPermissionsAccess(userPermissions, ['users:read', 'users:delete'])).toBe(
            false
        );
    });
});
