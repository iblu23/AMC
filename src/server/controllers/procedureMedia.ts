import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { verifyTokenFromRequest } from '@/server/services/authService';
import { getProcedureInService } from '@/server/services/proceduresService';
import {
    abortProcedureMediaUpload,
    completeProcedureMediaUpload,
    deleteProcedureMedia,
    initiateProcedureMediaUpload,
    listMediaQuotaPolicy,
    listProcedureMedia,
    replaceProcedureMedia,
    storeProcedureMediaChunk,
    updateMediaQuotaPolicy,
    uploadProcedureMediaFiles,
} from '@/server/services/procedureMediaService';
import type {
    MediaAssetType,
    MediaScopeType,
} from '@/server/repositories/procedureMedia.repository';

function getRequestId(request: NextRequest): string {
    return request.headers.get('x-request-id') ?? randomUUID();
}

function resolveScope(request: NextRequest): { scopeType: MediaScopeType; scopeId: string } {
    const typeCandidate =
        request.nextUrl.searchParams.get('scope_type') ??
        request.headers.get('x-media-scope-type') ??
        'organization';
    const scopeType: MediaScopeType =
        typeCandidate === 'user' || typeCandidate === 'global' ? typeCandidate : 'organization';

    const scopeId =
        request.nextUrl.searchParams.get('scope_id') ??
        request.headers.get('x-media-scope-id') ??
        request.headers.get('x-organization-id') ??
        'default';

    return { scopeType, scopeId };
}

function resolveActorId(request: NextRequest): number | null {
    const decoded = verifyTokenFromRequest(request);
    return decoded?.id ?? null;
}

function resolveMediaType(request: NextRequest): MediaAssetType | undefined {
    const raw = request.nextUrl.searchParams.get('type');
    if (raw === 'image' || raw === 'video') {
        return raw;
    }

    return undefined;
}

async function resolveProcedureId(slugOrId: string): Promise<number | null> {
    const id = Number.parseInt(slugOrId, 10);
    if (Number.isInteger(id) && id > 0) {
        return id;
    }

    const procedure = await getProcedureInService(slugOrId, 'pl');
    const procId = Number((procedure as { id?: unknown }).id);
    return Number.isInteger(procId) && procId > 0 ? procId : null;
}

function parseNullableInteger(value: string | null): number | null {
    if (!value) return null;
    const parsed = Number.parseInt(value, 10);
    return Number.isInteger(parsed) ? parsed : null;
}

function errorJson(error: unknown, fallbackMessage: string, status = 400) {
    const message = error instanceof Error ? error.message : fallbackMessage;
    return NextResponse.json({ success: false, error: message }, { status });
}

export async function listProcedureMediaController(request: NextRequest, slugOrId: string) {
    try {
        const procedureId = await resolveProcedureId(slugOrId);
        if (!procedureId) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure identifier' },
                { status: 400 }
            );
        }

        const status = request.nextUrl.searchParams.get('status') ?? undefined;
        const search = request.nextUrl.searchParams.get('search') ?? undefined;
        const mediaType = resolveMediaType(request);

        const data = await listProcedureMedia({
            procedureId,
            mediaType,
            status,
            search,
        });

        const res = NextResponse.json({ success: true, data });
        // Public media index: CDN may cache for 5 min, serve stale while revalidating.
        res.headers.set('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=60');
        return res;
    } catch (error) {
        return errorJson(error, 'Failed to list procedure media');
    }
}

export async function uploadProcedureMediaController(request: NextRequest, slugOrId: string) {
    try {
        const procedureId = await resolveProcedureId(slugOrId);
        if (!procedureId) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure identifier' },
                { status: 400 }
            );
        }

        const requestId = getRequestId(request);
        const actorId = resolveActorId(request);
        const scope = resolveScope(request);
        const formData = await request.formData();

        const files = formData
            .getAll('files')
            .filter((entry): entry is File => entry instanceof File)
            .filter((file) => file.size > 0);

        if (files.length === 0) {
            return NextResponse.json(
                { success: false, error: 'No files received' },
                { status: 400 }
            );
        }

        const payload = await Promise.all(
            files.map(async (file) => ({
                name: file.name,
                mimeType: file.type,
                sizeBytes: file.size,
                buffer: Buffer.from(await file.arrayBuffer()),
            }))
        );

        const uploaded = await uploadProcedureMediaFiles({
            procedureId,
            files: payload,
            actorId,
            scope,
            requestId,
        });

        return NextResponse.json({ success: true, data: uploaded }, { status: 201 });
    } catch (error) {
        return errorJson(error, 'Failed to upload media');
    }
}

export async function initiateProcedureMediaUploadController(
    request: NextRequest,
    slugOrId: string
) {
    try {
        const procedureId = await resolveProcedureId(slugOrId);
        if (!procedureId) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure identifier' },
                { status: 400 }
            );
        }

        const body = (await request.json()) as {
            mimeType?: string;
            originalName?: string;
            totalBytes?: number;
            totalChunks?: number;
            chunkSizeBytes?: number;
        };

        if (!body?.mimeType || !body?.originalName || !body?.totalBytes || !body?.totalChunks) {
            return NextResponse.json(
                { success: false, error: 'Missing upload initialization payload' },
                { status: 400 }
            );
        }

        const scope = resolveScope(request);
        const actorId = resolveActorId(request);
        const requestId = getRequestId(request);

        const data = await initiateProcedureMediaUpload({
            procedureId,
            mimeType: body.mimeType,
            originalName: body.originalName,
            totalBytes: body.totalBytes,
            totalChunks: body.totalChunks,
            chunkSizeBytes: body.chunkSizeBytes,
            actorId,
            scope,
            requestId,
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return errorJson(error, 'Failed to initialize upload');
    }
}

export async function uploadProcedureMediaChunkController(
    request: NextRequest,
    uploadId: string,
    chunkIndex: string
) {
    try {
        const parsedChunkIndex = Number.parseInt(chunkIndex, 10);
        if (!Number.isInteger(parsedChunkIndex) || parsedChunkIndex < 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid chunk index' },
                { status: 400 }
            );
        }

        const formData = await request.formData();
        const chunk = formData.get('chunk');

        if (!(chunk instanceof File) || chunk.size <= 0) {
            return NextResponse.json(
                { success: false, error: 'Chunk payload is missing' },
                { status: 400 }
            );
        }

        const result = await storeProcedureMediaChunk({
            uploadId,
            chunkIndex: parsedChunkIndex,
            chunkBuffer: Buffer.from(await chunk.arrayBuffer()),
            requestId: getRequestId(request),
        });

        return NextResponse.json({ success: true, data: result });
    } catch (error) {
        return errorJson(error, 'Failed to store chunk');
    }
}

export async function completeProcedureMediaUploadController(
    request: NextRequest,
    uploadId: string
) {
    try {
        const data = await completeProcedureMediaUpload({
            uploadId,
            actorId: resolveActorId(request),
            requestId: getRequestId(request),
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return errorJson(error, 'Failed to complete upload');
    }
}

export async function abortProcedureMediaUploadController(request: NextRequest, uploadId: string) {
    try {
        const data = await abortProcedureMediaUpload({
            uploadId,
            requestId: getRequestId(request),
        });

        return NextResponse.json({ success: true, data });
    } catch (error) {
        return errorJson(error, 'Failed to abort upload');
    }
}

export async function replaceProcedureMediaController(
    request: NextRequest,
    slugOrId: string,
    mediaId: string
) {
    try {
        const procedureId = await resolveProcedureId(slugOrId);
        if (!procedureId) {
            return NextResponse.json(
                { success: false, error: 'Invalid procedure identifier' },
                { status: 400 }
            );
        }

        const parsedMediaId = Number.parseInt(mediaId, 10);
        if (!Number.isInteger(parsedMediaId) || parsedMediaId <= 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid media identifier' },
                { status: 400 }
            );
        }

        const formData = await request.formData();
        const file = formData.get('file');
        if (!(file instanceof File) || file.size <= 0) {
            return NextResponse.json(
                { success: false, error: 'Replacement file is required' },
                { status: 400 }
            );
        }

        const updated = await replaceProcedureMedia({
            mediaId: parsedMediaId,
            fileName: file.name,
            mimeType: file.type,
            fileBuffer: Buffer.from(await file.arrayBuffer()),
            requestId: getRequestId(request),
        });

        return NextResponse.json({ success: true, data: updated });
    } catch (error) {
        return errorJson(error, 'Failed to replace media');
    }
}

export async function deleteProcedureMediaController(mediaId: string, request: NextRequest) {
    try {
        const parsedMediaId = Number.parseInt(mediaId, 10);
        if (!Number.isInteger(parsedMediaId) || parsedMediaId <= 0) {
            return NextResponse.json(
                { success: false, error: 'Invalid media identifier' },
                { status: 400 }
            );
        }

        const deleted = await deleteProcedureMedia({
            mediaId: parsedMediaId,
            requestId: getRequestId(request),
        });

        return NextResponse.json({ success: true, data: deleted });
    } catch (error) {
        return errorJson(error, 'Failed to delete media');
    }
}

export async function getMediaQuotaPolicyController(request: NextRequest) {
    try {
        const scope = resolveScope(request);
        const data = await listMediaQuotaPolicy(scope);
        return NextResponse.json({ success: true, data });
    } catch (error) {
        return errorJson(error, 'Failed to read quota policy');
    }
}

export async function updateMediaQuotaPolicyController(request: NextRequest) {
    try {
        const body = (await request.json()) as {
            scopeType?: MediaScopeType;
            scopeId?: string;
            maxAssets?: number | null;
            maxBytes?: number | null;
            maxFileSizeBytes?: number | null;
            allowedMimeTypes?: string[];
            uploadsPerMinute?: number;
        };

        const scopeType = body.scopeType ?? 'organization';
        const scopeId = body.scopeId ?? 'default';
        const uploadsPerMinute =
            typeof body.uploadsPerMinute === 'number' && body.uploadsPerMinute > 0
                ? Math.floor(body.uploadsPerMinute)
                : 30;

        const updated = await updateMediaQuotaPolicy({
            scopeType,
            scopeId,
            maxAssets: body.maxAssets ?? null,
            maxBytes: body.maxBytes ?? null,
            maxFileSizeBytes: body.maxFileSizeBytes ?? null,
            allowedMimeTypes:
                Array.isArray(body.allowedMimeTypes) && body.allowedMimeTypes.length > 0
                    ? body.allowedMimeTypes
                    : [
                          'image/jpeg',
                          'image/png',
                          'image/webp',
                          'image/avif',
                          'video/mp4',
                          'video/webm',
                          'video/quicktime',
                      ],
            uploadsPerMinute,
            actorId: resolveActorId(request),
            requestId: getRequestId(request),
        });

        return NextResponse.json({ success: true, data: updated });
    } catch (error) {
        return errorJson(error, 'Failed to update quota policy');
    }
}

export function parseUploadChunkIndex(request: NextRequest): number | null {
    return parseNullableInteger(request.nextUrl.searchParams.get('chunkIndex'));
}
