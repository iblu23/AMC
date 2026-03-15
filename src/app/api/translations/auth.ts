import { NextRequest } from 'next/server';
import { requireTranslationPermission, TRANSLATION_PERMISSIONS } from './rbac';

const JWT_SECRET = process.env.JWT_SECRET;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

if (IS_PRODUCTION && !JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is required in production');
}

/**
 * Backward-compatible helper for translation write operations.
 */
export async function requireAdmin(request: NextRequest) {
    return requireTranslationPermission(request, TRANSLATION_PERMISSIONS.WRITE);
}

export { requireTranslationPermission, TRANSLATION_PERMISSIONS };
