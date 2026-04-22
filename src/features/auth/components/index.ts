export {
    AdminAccessProvider,
    hasAllPermissionsAccess,
    hasAnyPermissionAccess,
    hasPermissionAccess,
    hasRoleAccess,
    useAdminAccess,
} from '@/features/auth/components/AdminAccessContext';
export { PermissionGate } from '@/features/auth/components/PermissionGate';
export { default as ProtectedRoute } from '@/components/ProtectedRoute';
