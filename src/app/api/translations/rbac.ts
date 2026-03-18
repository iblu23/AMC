import { NextRequest, NextResponse } from 'next/server';
import { requireAdminRole } from '../_lib/adminAuth';
import { TRANSLATABLE_FIELDS } from './constants';

export type TranslationPermission =
    | 'translation:read'
    | 'translation:write'
    | 'translation:review'
    | 'translation:publish';

type ContentPermission =
    | 'content:manage'
    | 'content:staff:manage'
    | 'content:procedures:manage'
    | 'content:news:manage'
    | 'content:services:manage'
    | 'content:procedure_steps:manage'
    | 'content:gallery_sections:manage'
    | 'content:patient_content:manage'
    | 'content:content_locations:manage'
    | '*';

type Permission = TranslationPermission | ContentPermission;

type TranslationRole = 'superadmin' | 'admin' | 'staff' | string;

export const TRANSLATION_PERMISSIONS: Record<string, TranslationPermission> = {
    READ: 'translation:read',
    WRITE: 'translation:write',
    REVIEW: 'translation:review',
    PUBLISH: 'translation:publish',
} as const;

const CONTENT_PERMISSION_BY_ENTITY: Record<string, ContentPermission> = {
    staff: 'content:staff:manage',
    procedures: 'content:procedures:manage',
    price_catalog_entries: 'content:procedures:manage',
    news: 'content:news:manage',
    services: 'content:services:manage',
    procedure_steps: 'content:procedure_steps:manage',
    gallery_sections: 'content:gallery_sections:manage',
    patient_content: 'content:patient_content:manage',
    content_locations: 'content:content_locations:manage',
};

const ROLE_PERMISSIONS: Record<TranslationRole, Permission[]> = {
    superadmin: ['*'],
    admin: [
        TRANSLATION_PERMISSIONS.READ,
        TRANSLATION_PERMISSIONS.WRITE,
        TRANSLATION_PERMISSIONS.REVIEW,
        'content:manage',
        'content:staff:manage',
        'content:procedures:manage',
        'content:news:manage',
        'content:services:manage',
        'content:procedure_steps:manage',
        'content:gallery_sections:manage',
        'content:patient_content:manage',
        'content:content_locations:manage',
    ],
    staff: [TRANSLATION_PERMISSIONS.READ],
};

function hasExplicitPermission(role: TranslationRole, permission: Permission): boolean {
    const rolePermissions = ROLE_PERMISSIONS[role] ?? [];
    return rolePermissions.includes('*') || rolePermissions.includes(permission);
}

function inheritsFromContentPermission(
    role: TranslationRole,
    permission: TranslationPermission,
    entityType?: string
): boolean {
    if (!entityType) return false;
    if (
        permission !== TRANSLATION_PERMISSIONS.READ &&
        permission !== TRANSLATION_PERMISSIONS.WRITE &&
        permission !== TRANSLATION_PERMISSIONS.REVIEW
    ) {
        return false;
    }

    const entityPermission = CONTENT_PERMISSION_BY_ENTITY[entityType];
    if (!entityPermission) return false;

    return (
        hasExplicitPermission(role, 'content:manage') ||
        hasExplicitPermission(role, entityPermission)
    );
}

export function hasTranslationPermission(
    role: TranslationRole,
    permission: TranslationPermission,
    options?: { entityType?: string }
): boolean {
    if (hasExplicitPermission(role, permission)) {
        return true;
    }

    return inheritsFromContentPermission(role, permission, options?.entityType);
}

export function isSupportedTranslationEntity(entityType: string): boolean {
    return Boolean(TRANSLATABLE_FIELDS[entityType]);
}

export function parseTranslationEntityId(rawEntityId: string): number | null {
    if (!/^\d+$/.test(rawEntityId)) {
        return null;
    }

    const parsed = Number(rawEntityId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        return null;
    }

    return parsed;
}

export async function requireTranslationPermission(
    request: NextRequest,
    permission: TranslationPermission,
    options?: { entityType?: string }
) {
    const auth = await requireAdminRole(request as NextRequest);
    if (!auth.allowed) {
        return auth;
    }

    if (!hasTranslationPermission(auth.user.role, permission, options)) {
        return {
            allowed: false as const,
            response: NextResponse.json(
                {
                    success: false,
                    error: 'Forbidden',
                },
                { status: 403 }
            ),
        };
    }

    return auth;
}
