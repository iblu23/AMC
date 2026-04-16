import { db } from '@/db/drizzle';
import {
    adminAuditLog,
    mediaQuotaPolicies,
    procedureMediaAssets,
    procedureMediaUploadSessions,
} from '@/db/schema';
import { and, desc, eq, ilike, isNull, ne, sql } from 'drizzle-orm';

export type MediaScopeType = 'global' | 'organization' | 'user';
export type MediaAssetType = 'image' | 'video';

export type MediaQuotaPolicyRecord = {
    id: number;
    scopeType: string;
    scopeId: string;
    maxAssets: number | null;
    maxBytes: number | null;
    maxFileSizeBytes: number | null;
    allowedMimeTypes: unknown;
    uploadsPerMinute: number;
    isActive: number;
    updatedBy: number | null;
    createdAt: Date;
    updatedAt: Date;
};

export async function listProcedureMediaAssets(input: {
    procedureId: number;
    mediaType?: MediaAssetType;
    status?: string;
    search?: string;
}) {
    const filters = [eq(procedureMediaAssets.procedureId, input.procedureId)];

    if (input.mediaType) {
        filters.push(eq(procedureMediaAssets.mediaType, input.mediaType));
    }

    if (input.status) {
        filters.push(eq(procedureMediaAssets.status, input.status));
    } else {
        filters.push(ne(procedureMediaAssets.status, 'deleted'));
    }

    if (input.search) {
        filters.push(ilike(procedureMediaAssets.originalName, `%${input.search}%`));
    }

    return db
        .select()
        .from(procedureMediaAssets)
        .where(and(...filters))
        .orderBy(desc(procedureMediaAssets.createdAt));
}

export async function createProcedureMediaAsset(input: {
    procedureId: number;
    mediaType: MediaAssetType;
    scopeType: MediaScopeType;
    scopeId: string;
    originalName: string | null;
    filename: string;
    url: string;
    cdnUrl: string | null;
    storageKey: string | null;
    mimeType: string;
    sizeBytes: number;
    width?: number | null;
    height?: number | null;
    durationSeconds?: number | null;
    posterUrl?: string | null;
    captions?: unknown;
    tags?: unknown;
    createdBy?: number | null;
}) {
    const rows = await db
        .insert(procedureMediaAssets)
        .values({
            procedureId: input.procedureId,
            mediaType: input.mediaType,
            scopeType: input.scopeType,
            scopeId: input.scopeId,
            originalName: input.originalName,
            filename: input.filename,
            url: input.url,
            cdnUrl: input.cdnUrl,
            storageKey: input.storageKey,
            mimeType: input.mimeType,
            sizeBytes: input.sizeBytes,
            width: input.width ?? null,
            height: input.height ?? null,
            durationSeconds: input.durationSeconds ?? null,
            posterUrl: input.posterUrl ?? null,
            captions: input.captions ?? null,
            tags: input.tags ?? null,
            createdBy: input.createdBy ?? null,
        })
        .returning();

    return rows[0] ?? null;
}

export async function getProcedureMediaAssetById(id: number) {
    const rows = await db
        .select()
        .from(procedureMediaAssets)
        .where(eq(procedureMediaAssets.id, id))
        .limit(1);

    return rows[0] ?? null;
}

export async function updateProcedureMediaAsset(
    id: number,
    patch: {
        url?: string;
        cdnUrl?: string | null;
        storageKey?: string | null;
        mimeType?: string;
        sizeBytes?: number;
        posterUrl?: string | null;
        durationSeconds?: number | null;
        width?: number | null;
        height?: number | null;
        originalName?: string | null;
        filename?: string;
        tags?: unknown;
        captions?: unknown;
    }
) {
    const rows = await db
        .update(procedureMediaAssets)
        .set({
            ...patch,
            updatedAt: new Date(),
        })
        .where(eq(procedureMediaAssets.id, id))
        .returning();

    return rows[0] ?? null;
}

export async function softDeleteProcedureMediaAsset(id: number) {
    const rows = await db
        .update(procedureMediaAssets)
        .set({ status: 'deleted', deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(procedureMediaAssets.id, id))
        .returning();

    return rows[0] ?? null;
}

export type StoredMultipartPart = {
    partNumber: number;
    etag: string;
    sizeBytes: number;
};

export async function createProcedureMediaUploadSession(input: {
    id: string;
    procedureId: number;
    scopeType: MediaScopeType;
    scopeId: string;
    uploadType: MediaAssetType;
    mimeType: string;
    originalName: string;
    filename: string;
    totalBytes: number;
    chunkSizeBytes: number;
    totalChunks: number;
    receivedChunks: number[];
    storageUploadId?: string | null;
    storageObjectKey?: string | null;
    storageParts?: StoredMultipartPart[];
    createdBy?: number | null;
    expiresAt: Date;
}) {
    const rows = await db
        .insert(procedureMediaUploadSessions)
        .values({
            id: input.id,
            procedureId: input.procedureId,
            scopeType: input.scopeType,
            scopeId: input.scopeId,
            uploadType: input.uploadType,
            status: 'pending',
            mimeType: input.mimeType,
            originalName: input.originalName,
            filename: input.filename,
            totalBytes: input.totalBytes,
            chunkSizeBytes: input.chunkSizeBytes,
            totalChunks: input.totalChunks,
            receivedChunks: input.receivedChunks,
            storageUploadId: input.storageUploadId ?? null,
            storageObjectKey: input.storageObjectKey ?? null,
            storageParts: input.storageParts ?? [],
            createdBy: input.createdBy ?? null,
            expiresAt: input.expiresAt,
        })
        .returning();

    return rows[0] ?? null;
}

export async function getProcedureMediaUploadSessionById(uploadId: string) {
    const rows = await db
        .select()
        .from(procedureMediaUploadSessions)
        .where(eq(procedureMediaUploadSessions.id, uploadId))
        .limit(1);

    return rows[0] ?? null;
}

export async function updateProcedureMediaUploadSession(
    uploadId: string,
    input: {
        status?: string;
        receivedChunks?: number[];
        assembledPath?: string | null;
        storageParts?: StoredMultipartPart[];
    }
) {
    const rows = await db
        .update(procedureMediaUploadSessions)
        .set({
            ...(input.status ? { status: input.status } : {}),
            ...(input.receivedChunks ? { receivedChunks: input.receivedChunks } : {}),
            ...(input.assembledPath !== undefined ? { assembledPath: input.assembledPath } : {}),
            ...(input.storageParts ? { storageParts: input.storageParts } : {}),
            updatedAt: new Date(),
        })
        .where(eq(procedureMediaUploadSessions.id, uploadId))
        .returning();

    return rows[0] ?? null;
}

export async function getEffectiveMediaQuotaPolicy(
    scopeType: MediaScopeType,
    scopeId: string
): Promise<MediaQuotaPolicyRecord | null> {
    const scopedRows = await db
        .select()
        .from(mediaQuotaPolicies)
        .where(
            and(
                eq(mediaQuotaPolicies.scopeType, scopeType),
                eq(mediaQuotaPolicies.scopeId, scopeId),
                eq(mediaQuotaPolicies.isActive, 1)
            )
        )
        .limit(1);

    if (scopedRows[0]) {
        return scopedRows[0] as MediaQuotaPolicyRecord;
    }

    const globalRows = await db
        .select()
        .from(mediaQuotaPolicies)
        .where(
            and(
                eq(mediaQuotaPolicies.scopeType, 'global'),
                eq(mediaQuotaPolicies.scopeId, 'default'),
                eq(mediaQuotaPolicies.isActive, 1)
            )
        )
        .limit(1);

    return (globalRows[0] as MediaQuotaPolicyRecord | undefined) ?? null;
}

export async function upsertMediaQuotaPolicy(input: {
    scopeType: MediaScopeType;
    scopeId: string;
    maxAssets: number | null;
    maxBytes: number | null;
    maxFileSizeBytes: number | null;
    allowedMimeTypes: string[];
    uploadsPerMinute: number;
    updatedBy?: number | null;
}) {
    const existing = await db
        .select({ id: mediaQuotaPolicies.id })
        .from(mediaQuotaPolicies)
        .where(
            and(
                eq(mediaQuotaPolicies.scopeType, input.scopeType),
                eq(mediaQuotaPolicies.scopeId, input.scopeId)
            )
        )
        .limit(1);

    if (existing[0]?.id) {
        const rows = await db
            .update(mediaQuotaPolicies)
            .set({
                maxAssets: input.maxAssets,
                maxBytes: input.maxBytes,
                maxFileSizeBytes: input.maxFileSizeBytes,
                allowedMimeTypes: input.allowedMimeTypes,
                uploadsPerMinute: input.uploadsPerMinute,
                updatedBy: input.updatedBy ?? null,
                isActive: 1,
                updatedAt: new Date(),
            })
            .where(eq(mediaQuotaPolicies.id, existing[0].id))
            .returning();

        return rows[0] ?? null;
    }

    const rows = await db
        .insert(mediaQuotaPolicies)
        .values({
            scopeType: input.scopeType,
            scopeId: input.scopeId,
            maxAssets: input.maxAssets,
            maxBytes: input.maxBytes,
            maxFileSizeBytes: input.maxFileSizeBytes,
            allowedMimeTypes: input.allowedMimeTypes,
            uploadsPerMinute: input.uploadsPerMinute,
            updatedBy: input.updatedBy ?? null,
            isActive: 1,
        })
        .returning();

    return rows[0] ?? null;
}

export async function getMediaUsage(scopeType: MediaScopeType, scopeId: string) {
    const rows = await db
        .select({
            totalAssets: sql<number>`COUNT(*)::int`,
            totalBytes: sql<number>`COALESCE(SUM(${procedureMediaAssets.sizeBytes}), 0)::int`,
        })
        .from(procedureMediaAssets)
        .where(
            and(
                eq(procedureMediaAssets.scopeType, scopeType),
                eq(procedureMediaAssets.scopeId, scopeId),
                eq(procedureMediaAssets.status, 'active'),
                isNull(procedureMediaAssets.deletedAt)
            )
        );

    return {
        totalAssets: rows[0]?.totalAssets ?? 0,
        totalBytes: rows[0]?.totalBytes ?? 0,
    };
}

export async function insertMediaAuditLog(input: {
    eventType: string;
    requestId: string;
    status: 'success' | 'failure';
    metadata: Record<string, unknown>;
}) {
    await db.insert(adminAuditLog).values({
        eventType: input.eventType,
        requestId: input.requestId,
        status: input.status,
        metadata: input.metadata,
    });
}
