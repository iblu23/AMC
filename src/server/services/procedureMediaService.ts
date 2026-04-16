import { randomUUID } from 'node:crypto';
import { checkTokenBucketRateLimit } from '@/server/utils/rateLimit';
import {
    abortManagedMultipartUpload,
    completeManagedMultipartUpload,
    startManagedMultipartUpload,
    uploadManagedImageBuffer,
    uploadManagedMultipartPart,
} from '@/server/services/imageUploadProcessing';
import {
    createProcedureMediaAsset,
    createProcedureMediaUploadSession,
    getEffectiveMediaQuotaPolicy,
    getMediaUsage,
    getProcedureMediaAssetById,
    getProcedureMediaUploadSessionById,
    insertMediaAuditLog,
    listProcedureMediaAssets,
    type MediaAssetType,
    type MediaScopeType,
    type StoredMultipartPart,
    softDeleteProcedureMediaAsset,
    updateProcedureMediaAsset,
    updateProcedureMediaUploadSession,
    upsertMediaQuotaPolicy,
} from '@/server/repositories/procedureMedia.repository';

const DEFAULT_ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/avif',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'application/vnd.apple.mpegurl',
    'application/dash+xml',
];

const DEFAULT_CHUNK_SIZE_BYTES = 5 * 1024 * 1024;
const DEFAULT_MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024 * 1024;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

type ScopeInput = {
    scopeType: MediaScopeType;
    scopeId: string;
};

function sanitizeFileName(name: string): string {
    const normalized = name
        .normalize('NFKD')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

    return normalized || `file-${Date.now()}`;
}

function inferMediaTypeFromMime(mimeType: string): MediaAssetType {
    return mimeType.startsWith('video/') ? 'video' : 'image';
}

function dedupeSortedNumbers(input: number[]): number[] {
    return [...new Set(input)].sort((a, b) => a - b);
}

function buildScope(input?: Partial<ScopeInput>): ScopeInput {
    if (input?.scopeType && input?.scopeId) {
        return {
            scopeType: input.scopeType,
            scopeId: input.scopeId,
        };
    }

    return {
        scopeType: 'organization',
        scopeId: 'default',
    };
}

function parseStoredParts(raw: unknown): StoredMultipartPart[] {
    if (!Array.isArray(raw)) return [];
    const result: StoredMultipartPart[] = [];
    for (const entry of raw) {
        if (!entry || typeof entry !== 'object') continue;
        const cast = entry as Record<string, unknown>;
        const partNumber = typeof cast.partNumber === 'number' ? cast.partNumber : null;
        const etag = typeof cast.etag === 'string' ? cast.etag : null;
        const sizeBytes = typeof cast.sizeBytes === 'number' ? cast.sizeBytes : 0;
        if (partNumber !== null && etag) {
            result.push({ partNumber, etag, sizeBytes });
        }
    }
    return result;
}

async function assertUploadAllowed(input: {
    scopeType: MediaScopeType;
    scopeId: string;
    mimeType: string;
    fileSizeBytes: number;
    requestId: string;
}) {
    const policy = await getEffectiveMediaQuotaPolicy(input.scopeType, input.scopeId);
    const allowedMimeTypes = Array.isArray(policy?.allowedMimeTypes)
        ? (policy?.allowedMimeTypes as string[])
        : DEFAULT_ALLOWED_MIME_TYPES;

    if (!allowedMimeTypes.includes(input.mimeType)) {
        throw new Error('Unsupported media type for current quota policy');
    }

    const maxFileSizeBytes =
        policy?.maxFileSizeBytes && policy.maxFileSizeBytes > 0
            ? policy.maxFileSizeBytes
            : DEFAULT_MAX_FILE_SIZE_BYTES;

    if (input.fileSizeBytes > maxFileSizeBytes) {
        throw new Error('File exceeds max file size policy');
    }

    const usage = await getMediaUsage(input.scopeType, input.scopeId);

    if (policy?.maxAssets != null && usage.totalAssets + 1 > policy.maxAssets) {
        await insertMediaAuditLog({
            eventType: 'media.quota.assets_exhausted',
            requestId: input.requestId,
            status: 'failure',
            metadata: {
                scopeType: input.scopeType,
                scopeId: input.scopeId,
                maxAssets: policy.maxAssets,
                usedAssets: usage.totalAssets,
            },
        });
        throw new Error('Asset quota exhausted for selected scope');
    }

    if (policy?.maxBytes != null && usage.totalBytes + input.fileSizeBytes > policy.maxBytes) {
        await insertMediaAuditLog({
            eventType: 'media.quota.bytes_exhausted',
            requestId: input.requestId,
            status: 'failure',
            metadata: {
                scopeType: input.scopeType,
                scopeId: input.scopeId,
                maxBytes: policy.maxBytes,
                usedBytes: usage.totalBytes,
                requestedBytes: input.fileSizeBytes,
            },
        });
        throw new Error('Storage quota exhausted for selected scope');
    }

    const uploadsPerMinute = policy?.uploadsPerMinute ?? 30;
    const rate = checkTokenBucketRateLimit({
        key: `media-upload:${input.scopeType}:${input.scopeId}`,
        limit: uploadsPerMinute,
        windowMs: 60_000,
    });

    if (!rate.allowed) {
        throw new Error(`Rate limit exceeded. Retry in ${rate.retryAfterSeconds}s`);
    }

    return {
        policy,
        usage,
        uploadsPerMinute,
    };
}

export async function listProcedureMedia(input: {
    procedureId: number;
    mediaType?: MediaAssetType;
    status?: string;
    search?: string;
}) {
    return listProcedureMediaAssets(input);
}

export async function uploadProcedureMediaFiles(input: {
    procedureId: number;
    files: Array<{ name: string; mimeType: string; buffer: Buffer; sizeBytes: number }>;
    actorId?: number | null;
    scope?: Partial<ScopeInput>;
    requestId: string;
}) {
    const scope = buildScope(input.scope);

    const uploadedAssets = [];
    for (const file of input.files) {
        await assertUploadAllowed({
            scopeType: scope.scopeType,
            scopeId: scope.scopeId,
            mimeType: file.mimeType,
            fileSizeBytes: file.sizeBytes,
            requestId: input.requestId,
        });

        const uploaded = await uploadManagedImageBuffer({
            filename: `${Date.now()}-${sanitizeFileName(file.name)}`,
            buffer: file.buffer,
            contentType: file.mimeType,
        });

        const created = await createProcedureMediaAsset({
            procedureId: input.procedureId,
            mediaType: inferMediaTypeFromMime(file.mimeType),
            scopeType: scope.scopeType,
            scopeId: scope.scopeId,
            originalName: file.name,
            filename: sanitizeFileName(file.name),
            url: uploaded.publicUrl,
            cdnUrl: uploaded.publicUrl,
            storageKey: uploaded.objectKey,
            mimeType: file.mimeType,
            sizeBytes: file.sizeBytes,
            createdBy: input.actorId ?? null,
        });

        uploadedAssets.push(created);
    }

    await insertMediaAuditLog({
        eventType: 'media.asset.created',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            procedureId: input.procedureId,
            count: uploadedAssets.length,
            scopeType: scope.scopeType,
            scopeId: scope.scopeId,
        },
    });

    return uploadedAssets.filter(Boolean);
}

export async function initiateProcedureMediaUpload(input: {
    procedureId: number;
    mimeType: string;
    originalName: string;
    totalBytes: number;
    totalChunks: number;
    chunkSizeBytes?: number;
    actorId?: number | null;
    scope?: Partial<ScopeInput>;
    requestId: string;
}) {
    const scope = buildScope(input.scope);
    await assertUploadAllowed({
        scopeType: scope.scopeType,
        scopeId: scope.scopeId,
        mimeType: input.mimeType,
        fileSizeBytes: input.totalBytes,
        requestId: input.requestId,
    });

    const uploadId = randomUUID();
    const safeFileName = sanitizeFileName(input.originalName);
    const storageFilename = `${Date.now()}-${safeFileName}`;

    const storage = await startManagedMultipartUpload({
        filename: storageFilename,
        contentType: input.mimeType,
    });

    const session = await createProcedureMediaUploadSession({
        id: uploadId,
        procedureId: input.procedureId,
        scopeType: scope.scopeType,
        scopeId: scope.scopeId,
        uploadType: inferMediaTypeFromMime(input.mimeType),
        mimeType: input.mimeType,
        originalName: input.originalName,
        filename: safeFileName,
        totalBytes: input.totalBytes,
        chunkSizeBytes: input.chunkSizeBytes ?? DEFAULT_CHUNK_SIZE_BYTES,
        totalChunks: input.totalChunks,
        receivedChunks: [],
        storageUploadId: storage.storageUploadId,
        storageObjectKey: storage.objectKey,
        storageParts: [],
        createdBy: input.actorId ?? null,
        expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    });

    await insertMediaAuditLog({
        eventType: 'media.upload.initiated',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            uploadId,
            procedureId: input.procedureId,
            mimeType: input.mimeType,
            totalBytes: input.totalBytes,
            totalChunks: input.totalChunks,
            scopeType: scope.scopeType,
            scopeId: scope.scopeId,
            storageObjectKey: storage.objectKey,
        },
    });

    return {
        uploadId,
        chunkSizeBytes: session?.chunkSizeBytes ?? input.chunkSizeBytes ?? DEFAULT_CHUNK_SIZE_BYTES,
        expiresAt: session?.expiresAt ?? new Date(Date.now() + SESSION_TTL_MS),
    };
}

export async function storeProcedureMediaChunk(input: {
    uploadId: string;
    chunkIndex: number;
    chunkBuffer: Buffer;
    requestId: string;
}) {
    const session = await getProcedureMediaUploadSessionById(input.uploadId);
    if (!session) {
        throw new Error('Upload session not found');
    }

    if (session.status === 'aborted') {
        throw new Error('Upload session is aborted');
    }

    if (session.status === 'completed') {
        throw new Error('Upload session already completed');
    }

    if (new Date(session.expiresAt).getTime() < Date.now()) {
        throw new Error('Upload session expired');
    }

    if (input.chunkIndex < 0 || input.chunkIndex >= session.totalChunks) {
        throw new Error('Invalid chunk index');
    }

    if (!session.storageUploadId || !session.storageObjectKey) {
        throw new Error('Upload session is missing storage handles');
    }

    const uploaded = await uploadManagedMultipartPart({
        objectKey: session.storageObjectKey,
        storageUploadId: session.storageUploadId,
        partNumber: input.chunkIndex + 1,
        buffer: input.chunkBuffer,
    });

    const existingParts = parseStoredParts(session.storageParts);
    const nextParts: StoredMultipartPart[] = [
        ...existingParts.filter((part) => part.partNumber !== uploaded.partNumber),
        {
            partNumber: uploaded.partNumber,
            etag: uploaded.etag,
            sizeBytes: input.chunkBuffer.byteLength,
        },
    ].sort((a, b) => a.partNumber - b.partNumber);

    const received = dedupeSortedNumbers([
        ...((session.receivedChunks as number[] | null) ?? []),
        input.chunkIndex,
    ]);

    const updated = await updateProcedureMediaUploadSession(input.uploadId, {
        status: 'uploading',
        receivedChunks: received,
        storageParts: nextParts,
    });

    return {
        uploadId: input.uploadId,
        receivedChunks: received,
        uploadedChunkCount: received.length,
        totalChunks: session.totalChunks,
        complete: received.length >= session.totalChunks,
        status: updated?.status ?? 'uploading',
    };
}

export async function completeProcedureMediaUpload(input: {
    uploadId: string;
    actorId?: number | null;
    requestId: string;
}) {
    const session = await getProcedureMediaUploadSessionById(input.uploadId);
    if (!session) {
        throw new Error('Upload session not found');
    }

    if (!session.storageUploadId || !session.storageObjectKey) {
        throw new Error('Upload session is missing storage handles');
    }

    const received = dedupeSortedNumbers((session.receivedChunks as number[] | null) ?? []);
    if (received.length < session.totalChunks) {
        throw new Error('Upload is incomplete');
    }

    const parts = parseStoredParts(session.storageParts);
    if (parts.length < session.totalChunks) {
        throw new Error('Storage multipart parts are missing');
    }

    const completed = await completeManagedMultipartUpload({
        objectKey: session.storageObjectKey,
        storageUploadId: session.storageUploadId,
        parts,
    });

    const totalBytes = parts.reduce((sum, part) => sum + (part.sizeBytes || 0), 0);

    const mediaAsset = await createProcedureMediaAsset({
        procedureId: session.procedureId,
        mediaType: session.uploadType as MediaAssetType,
        scopeType: session.scopeType as MediaScopeType,
        scopeId: session.scopeId,
        originalName: session.originalName,
        filename: session.filename,
        url: completed.publicUrl,
        cdnUrl: completed.publicUrl,
        storageKey: completed.objectKey,
        mimeType: session.mimeType,
        sizeBytes: totalBytes > 0 ? totalBytes : session.totalBytes,
        createdBy: input.actorId ?? session.createdBy ?? null,
    });

    await updateProcedureMediaUploadSession(input.uploadId, {
        status: 'completed',
        assembledPath: completed.objectKey,
    });

    await insertMediaAuditLog({
        eventType: 'media.upload.completed',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            uploadId: input.uploadId,
            procedureId: session.procedureId,
            mediaId: mediaAsset?.id ?? null,
            mimeType: session.mimeType,
            sizeBytes: totalBytes,
            scopeType: session.scopeType,
            scopeId: session.scopeId,
            storageObjectKey: completed.objectKey,
        },
    });

    return mediaAsset;
}

export async function abortProcedureMediaUpload(input: { uploadId: string; requestId: string }) {
    const session = await getProcedureMediaUploadSessionById(input.uploadId);
    if (!session) {
        return { aborted: false };
    }

    if (session.storageUploadId && session.storageObjectKey) {
        try {
            await abortManagedMultipartUpload({
                objectKey: session.storageObjectKey,
                storageUploadId: session.storageUploadId,
            });
        } catch (error) {
            // R2 aborts are best-effort — any orphaned parts are reaped by the
            // bucket's multipart lifecycle. Record the failure but still mark
            // the session aborted locally so clients can retry cleanly.
            await insertMediaAuditLog({
                eventType: 'media.upload.abort.storage_error',
                requestId: input.requestId,
                status: 'failure',
                metadata: {
                    uploadId: input.uploadId,
                    procedureId: session.procedureId,
                    storageObjectKey: session.storageObjectKey,
                    error: error instanceof Error ? error.message : String(error),
                },
            });
        }
    }

    await updateProcedureMediaUploadSession(input.uploadId, {
        status: 'aborted',
    });

    await insertMediaAuditLog({
        eventType: 'media.upload.aborted',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            uploadId: input.uploadId,
            procedureId: session.procedureId,
            scopeType: session.scopeType,
            scopeId: session.scopeId,
        },
    });

    return { aborted: true };
}

export async function deleteProcedureMedia(input: { mediaId: number; requestId: string }) {
    const existing = await getProcedureMediaAssetById(input.mediaId);
    if (!existing) {
        throw new Error('Media not found');
    }

    const deleted = await softDeleteProcedureMediaAsset(input.mediaId);

    await insertMediaAuditLog({
        eventType: 'media.asset.deleted',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            mediaId: input.mediaId,
            procedureId: existing.procedureId,
            scopeType: existing.scopeType,
            scopeId: existing.scopeId,
        },
    });

    return deleted;
}

export async function replaceProcedureMedia(input: {
    mediaId: number;
    fileName: string;
    mimeType: string;
    fileBuffer: Buffer;
    requestId: string;
}) {
    const existing = await getProcedureMediaAssetById(input.mediaId);
    if (!existing) {
        throw new Error('Media not found');
    }

    await assertUploadAllowed({
        scopeType: existing.scopeType as MediaScopeType,
        scopeId: existing.scopeId,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileBuffer.byteLength,
        requestId: input.requestId,
    });

    const uploaded = await uploadManagedImageBuffer({
        filename: `${Date.now()}-${sanitizeFileName(input.fileName)}`,
        buffer: input.fileBuffer,
        contentType: input.mimeType,
    });

    const updated = await updateProcedureMediaAsset(input.mediaId, {
        filename: sanitizeFileName(input.fileName),
        originalName: input.fileName,
        mimeType: input.mimeType,
        sizeBytes: input.fileBuffer.byteLength,
        url: uploaded.publicUrl,
        cdnUrl: uploaded.publicUrl,
        storageKey: uploaded.objectKey,
    });

    await insertMediaAuditLog({
        eventType: 'media.asset.replaced',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            mediaId: input.mediaId,
            procedureId: existing.procedureId,
            previousUrl: existing.url,
            nextUrl: uploaded.publicUrl,
        },
    });

    return updated;
}

export async function listMediaQuotaPolicy(input: ScopeInput) {
    const policy = await getEffectiveMediaQuotaPolicy(input.scopeType, input.scopeId);
    const usage = await getMediaUsage(input.scopeType, input.scopeId);

    const allowedMimeTypes = Array.isArray(policy?.allowedMimeTypes)
        ? (policy?.allowedMimeTypes as string[])
        : DEFAULT_ALLOWED_MIME_TYPES;

    return {
        policy: {
            scopeType: input.scopeType,
            scopeId: input.scopeId,
            maxAssets: policy?.maxAssets ?? null,
            maxBytes: policy?.maxBytes ?? null,
            maxFileSizeBytes: policy?.maxFileSizeBytes ?? null,
            allowedMimeTypes,
            uploadsPerMinute: policy?.uploadsPerMinute ?? 30,
            isActive: policy?.isActive ?? 1,
        },
        usage,
    };
}

export async function updateMediaQuotaPolicy(input: {
    scopeType: MediaScopeType;
    scopeId: string;
    maxAssets: number | null;
    maxBytes: number | null;
    maxFileSizeBytes: number | null;
    allowedMimeTypes: string[];
    uploadsPerMinute: number;
    actorId?: number | null;
    requestId: string;
}) {
    const updated = await upsertMediaQuotaPolicy({
        scopeType: input.scopeType,
        scopeId: input.scopeId,
        maxAssets: input.maxAssets,
        maxBytes: input.maxBytes,
        maxFileSizeBytes: input.maxFileSizeBytes,
        allowedMimeTypes: input.allowedMimeTypes,
        uploadsPerMinute: input.uploadsPerMinute,
        updatedBy: input.actorId ?? null,
    });

    await insertMediaAuditLog({
        eventType: 'media.quota.updated',
        requestId: input.requestId,
        status: 'success',
        metadata: {
            scopeType: input.scopeType,
            scopeId: input.scopeId,
            maxAssets: input.maxAssets,
            maxBytes: input.maxBytes,
            maxFileSizeBytes: input.maxFileSizeBytes,
            uploadsPerMinute: input.uploadsPerMinute,
        },
    });

    return updated;
}

export async function validateExistingUploadChunk(input: { uploadId: string; chunkIndex: number }) {
    const session = await getProcedureMediaUploadSessionById(input.uploadId);
    if (!session) {
        return { exists: false, sizeBytes: 0 };
    }

    const part = parseStoredParts(session.storageParts).find(
        (entry) => entry.partNumber === input.chunkIndex + 1
    );

    if (!part) {
        return { exists: false, sizeBytes: 0 };
    }

    return { exists: true, sizeBytes: part.sizeBytes };
}

export async function listUploadChunks(uploadId: string): Promise<number[]> {
    const session = await getProcedureMediaUploadSessionById(uploadId);
    if (!session) {
        return [];
    }

    return parseStoredParts(session.storageParts)
        .map((part) => part.partNumber - 1)
        .sort((a, b) => a - b);
}
