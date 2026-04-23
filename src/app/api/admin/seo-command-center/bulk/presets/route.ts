import { NextRequest } from 'next/server';

import { requireAdminRole, requireSuperAdminOnly } from '@/app/api/_lib/adminAuth';
import { db, success, error } from '@/db/drizzle';
import { siteSettings } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { log } from '@/lib/logger';
import { withErrorHandling } from '@/lib/withErrorHandling';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ROUTE = '/api/admin/seo-command-center/bulk/presets';
const SETTINGS_KEY = 'bulk_action_presets';

export interface BulkPreset {
    id: string;
    name: string;
    description?: string;
    action: Record<string, unknown>;
    createdAt: string;
    createdBy?: number;
}

async function loadPresets(): Promise<BulkPreset[]> {
    const rows = await db
        .select({ value: siteSettings.value })
        .from(siteSettings)
        .where(eq(siteSettings.key, SETTINGS_KEY))
        .limit(1);
    const raw = rows[0]?.value;
    if (!raw) return [];
    try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed as BulkPreset[] : [];
    } catch {
        return [];
    }
}

async function savePresets(presets: BulkPreset[]): Promise<void> {
    const json = JSON.stringify(presets);
    await db
        .insert(siteSettings)
        .values({ key: SETTINGS_KEY, value: json })
        .onConflictDoUpdate({
            target: siteSettings.key,
            set: { value: json },
        });
}

async function GETHandler(request: NextRequest) {
    const auth = await requireAdminRole(request);
    if (!auth.allowed) return auth.response;

    try {
        const presets = await loadPresets();
        return success({ presets });
    } catch (e) {
        log.error('Presets load failed', { route: ROUTE, error: e });
        return error('Failed to load presets', 500);
    }
}

async function POSTHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    let body: unknown;
    try { body = await request.json(); } catch { return error('Invalid JSON', 400); }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return error('Expected { name, action, description? }', 400);
    }
    const b = body as Record<string, unknown>;
    if (typeof b.name !== 'string' || !b.name.trim()) {
        return error('`name` is required', 400);
    }
    if (!b.action || typeof b.action !== 'object') {
        return error('`action` must be an action payload object', 400);
    }

    try {
        const presets = await loadPresets();
        const newPreset: BulkPreset = {
            id: `preset_${Date.now()}`,
            name: b.name.trim().slice(0, 100),
            description: typeof b.description === 'string' ? b.description.trim().slice(0, 300) : undefined,
            action: b.action as Record<string, unknown>,
            createdAt: new Date().toISOString(),
            createdBy: auth.user.id as number,
        };
        presets.push(newPreset);
        await savePresets(presets.slice(-50));
        return success({ preset: newPreset });
    } catch (e) {
        log.error('Preset save failed', { route: ROUTE, error: e });
        return error('Failed to save preset', 500);
    }
}

async function DELETEHandler(request: NextRequest) {
    const auth = await requireSuperAdminOnly(request);
    if (!auth.allowed) return auth.response;

    const id = request.nextUrl.searchParams.get('id');
    if (!id) return error('`id` query param required', 400);

    try {
        const presets = await loadPresets();
        const filtered = presets.filter((p) => p.id !== id);
        await savePresets(filtered);
        return success({ deleted: true, id });
    } catch (e) {
        log.error('Preset delete failed', { route: ROUTE, error: e });
        return error('Failed to delete preset', 500);
    }
}

export const GET = withErrorHandling(GETHandler, { route: ROUTE });
export const POST = withErrorHandling(POSTHandler, { route: ROUTE });
export const DELETE = withErrorHandling(DELETEHandler, { route: ROUTE });
