import { NextRequest, NextResponse } from 'next/server';
import { withErrorHandling } from '@/lib/withErrorHandling';
import { requireAdminRole } from '@/app/api/_lib/adminAuth';
import { getModuleRegistryForRole } from '@/server/services/moduleRegistry.service';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/module-registry
 *
 * Returns the full module registry enriched with the caller's role-level access.
 *
 * Response shape:
 * {
 *   success: true,
 *   data: {
 *     modules: ModuleWithAccess[],    // ordered by sort_order, isActive === 1 only
 *     accessMap: Record<slug, string[]>  // slug → allowedActions (UI gating shortcut)
 *   }
 * }
 *
 * Access: admin or superadmin.
 * Superadmin receives allowedActions: ["*"] for every module.
 * Other roles are driven by role_module_access rows (deny-by-default: [] when absent).
 */
async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    const registry = await getModuleRegistryForRole(auth.user.role);

    return NextResponse.json({ success: true, data: registry });
}

export const GET = withErrorHandling(GETHandler, {
    route: '/api/admin/module-registry',
});
