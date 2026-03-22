import { NextRequest } from 'next/server';
import { requireTranslationPermission, TRANSLATION_PERMISSIONS } from './rbac';

/**
 * Backward-compatible helper for translation write operations.
 */
export async function requireAdmin(request: NextRequest) {
    return requireTranslationPermission(request, TRANSLATION_PERMISSIONS.WRITE);
}

export { requireTranslationPermission, TRANSLATION_PERMISSIONS };
