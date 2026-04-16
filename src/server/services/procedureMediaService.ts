import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { checkTokenBucketRateLimit } from '@/server/utils/rateLimit';
import { uploadManagedImageBuffer } from '@/server/services/imageUploadProcessing';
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
const TMP_UPLOAD_ROOT = path.join(process.cwd(), '.tmp', 'procedure-media');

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

async function ensureUploadRoot() {
    await mkdir(TMP_UPLOAD_ROOT, { recursive: true });
}

function getSessionDir(uploadId: string) {
    return path.join(TMP_UPLOAD_ROOT, uploadId);
}

function getChunkPath(uploadId: string, chunkIndex: number) {
    return path.join(getSessionDir(uploadId), `${chunkIndex}.part`);
}

function getCombinedPath(uploadId: string, filename: string) {
    return path.join(getSessionDir(uploadId), `combined-${filename}`);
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
    await ensureUploadRoot();
    await mkdir(getSessionDir(uploadId), { recursive: true });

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

    await ensureUploadRoot();
    await mkdir(getSessionDir(input.uploadId), { recursive: true });
    await writeFile(getChunkPath(input.uploadId, input.chunkIndex), input.chunkBuffer);

    const received = dedupeSortedNumbers([
        ...((session.receivedChunks as number[] | null) ?? []),
        input.chunkIndex,
    ]);

    const updated = await updateProcedureMediaUploadSession(input.uploadId, {
        status: 'uploading',
        receivedChunks: received,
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

    const received = dedupeSortedNumbers((session.receivedChunks as number[] | null) ?? []);
    if (received.length < session.totalChunks) {
        throw new Error('Upload is incomplete');
    }

    const chunkBuffers: Buffer[] = [];
    for (let i = 0; i < session.totalChunks; i += 1) {
        const chunkPath = getChunkPath(input.uploadId, i);
        const chunk = await readFile(chunkPath);
        chunkBuffers.push(chunk);
    }

    const combined = Buffer.concat(chunkBuffers);
    if (combined.byteLength <= 0) {
        throw new Error('Combined media is empty');
    }

    const uploaded = await uploadManagedImageBuffer({
        filename: `${Date.now()}-${sanitizeFileName(session.filename)}`,
        buffer: combined,
        contentType: session.mimeType,
    });

    const mediaAsset = await createProcedureMediaAsset({
        procedureId: session.procedureId,
        mediaType: session.uploadType as MediaAssetType,
        scopeType: session.scopeType as MediaScopeType,
        scopeId: session.scopeId,
        originalName: session.originalName,
        filename: session.filename,
        url: uploaded.publicUrl,
        cdnUrl: uploaded.publicUrl,
        storageKey: uploaded.objectKey,
        mimeType: session.mimeType,
        sizeBytes: combined.byteLength,
        createdBy: input.actorId ?? session.createdBy ?? null,
    });

    await updateProcedureMediaUploadSession(input.uploadId, {
        status: 'completed',
        assembledPath: getCombinedPath(input.uploadId, session.filename),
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
            sizeBytes: combined.byteLength,
            scopeType: session.scopeType,
            scopeId: session.scopeId,
        },
    });

    await rm(getSessionDir(input.uploadId), { recursive: true, force: true });

    return mediaAsset;
}

export async function abortProcedureMediaUpload(input: { uploadId: string; requestId: string }) {
    const session = await getProcedureMediaUploadSessionById(input.uploadId);
    if (!session) {
        return { aborted: false };
    }

    await updateProcedureMediaUploadSession(input.uploadId, {
        status: 'aborted',
    });

    await rm(getSessionDir(input.uploadId), { recursive: true, force: true });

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
    const chunkPath = getChunkPath(input.uploadId, input.chunkIndex);

    try {
        const info = await stat(chunkPath);
        return {
            exists: true,
            sizeBytes: info.size,
        };
    } catch {
        return {
            exists: false,
            sizeBytes: 0,
        };
    }
}

export async function listUploadChunks(uploadId: string) {
    try {
        const entries = await readdir(getSessionDir(uploadId));
        return entries
            .filter((item) => item.endsWith('.part'))
            .map((item) => Number.parseInt(item.replace('.part', ''), 10))
            .filter((item) => Number.isInteger(item))
            .sort((a, b) => a - b);
    } catch {
        return [];
    }
}
